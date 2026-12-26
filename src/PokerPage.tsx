import { useEffect, useRef } from "react";
import { supabase } from "./auth";
export default function PokerPage({ id }: { id: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const db = supabase;
    let alive = true,
      generation = 0,
      watching = false,
      retry = false,
      room = "",
      revision = -1,
      offset = 0;
    const send = (data: unknown) => {
      if (alive)
        frame.current?.contentWindow?.postMessage({ poker: data }, "*");
    };
    if (!db) return;
    function apply(s: any, direct = false) {
      if (!s || !alive) return;
      if (s.left) {
        watching = false;
        window.dispatchEvent(new CustomEvent("alya.table", { detail: null }));
        room = "";
        generation++;
        retry = false;
        revision = -1;
        send(s);
        return;
      }
      if (s.error) {
        send(s);
        return;
      }
      if (s.code === room && s.rev < revision) return;
      if (direct) offset = Date.now() - s.now;
      watching = !!s.spectating;
      retry = false;
      window.dispatchEvent(
        new CustomEvent("alya.table", {
          detail: {
            code: s.code,
            lobby: s.phase === "Salon" && !watching,
            turn: s.me >= 0 && s.turn === s.me,
            end: s.end + offset,
          },
        }),
      );
      room = s.code;
      revision = s.rev;
      send({ ...s, now: Date.now() - offset });
    }
    async function action(input: any) {
      if (watching && input.op === "leave") {
        apply({ left: true });
        return;
      }
      if (watching && input.op === "state") input = { op: "watch", code: room };
      const gen = generation;
      const { data, error } = await db!.functions.invoke("alya-poker", {
        body: input,
        signal: AbortSignal.timeout(12000),
      });
      if (gen !== generation || !alive) return;
      if (error) retry = true;
      if (error)
        send({
          error:
            "Connexion au poker impossible. Vérifie la session ALYA et le déploiement.",
        });
      else if (data?.error && watching) apply({ left: true });
      else apply(data, true);
    }
    async function refresh(initial = false) {
      const gen = generation;
      if (watching) return action({ op: "watch", code: room });
      initial = initial || retry;
      const { data, error } = await db!
        .from("alya_poker_views")
        .select("snapshot")
        .eq("player", id)
        .maybeSingle();
      if (gen !== generation || watching) return;
      if (!alive || error) {
        retry = true;
        if (initial) send({ error: "Module Supabase indisponible" });
        return;
      }
      const s = data?.snapshot;
      if (s && (initial || s.code !== room))
        await action({ op: "state", code: s.code });
      else if (s && s.rev > revision) apply(s);
      else if (!s && (initial || room)) apply({ left: true });
    }
    async function receive(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow || !e.data?.action) return;
      const input = e.data.action;
      if (input.op === "init") return refresh(true);
      if (input.op === "list") {
        if (
          document.querySelector(".poker-frame")?.getClientRects().length === 0
        )
          return;
        const [rooms, scores] = await Promise.all([
          db!
            .from("alya_poker_lobby")
            .select("code,host,seats")
            .order("touched", { ascending: false })
            .limit(20),
          db!
            .from("alya_poker_results")
            .select("nickname,winner")
            .order("finished", { ascending: false })
            .limit(100),
        ]);
        send({ rooms: rooms.data || [], scores: scores.data || [] });
        return;
      }
      await action(input);
    }
    window.addEventListener("message", receive);
    const channel = db
      .channel("poker-" + id)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "alya_poker_views",
          filter: "player=eq." + id,
        },
        (e) => {
          const s = (e.new as any)?.snapshot;
          if (s && s.code === room && s.rev > revision) apply(s);
          else if (s && s.code !== room) void refresh();
        },
      )
      .subscribe();
    const observer = new ResizeObserver(() => {
      if (!room && frame.current?.getClientRects().length)
        frame.current.contentWindow?.postMessage({ listRooms: true }, "*");
    });
    if (frame.current) observer.observe(frame.current);
    const online = () => void refresh(true);
    const resume = () => { if (!document.hidden) online(); };
    document.addEventListener("visibilitychange", resume);
    const join = (e: Event) => {
      if (!room) void action({ op: "join", code: (e as CustomEvent).detail });
    };
    window.addEventListener("online", online);
    window.addEventListener("alya.join", join);
    let last = 0;
    const poll = setInterval(() => {
      if (Date.now() - last >= (watching ? 2000 : 8000)) {
        last = Date.now();
        void refresh();
      }
    }, 2000);
    return () => {
      alive = false;
      observer.disconnect();
      window.removeEventListener("message", receive);
      clearInterval(poll);
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("alya.join", join);
      void db.removeChannel(channel);
    };
  }, [id]);
  return (
    <iframe
      ref={frame}
      title="ALYA Poker"
      src="/poker/index.html"
      className="poker-frame"
    />
  );
}
