import { useEffect, useRef } from "react";
import { supabase } from "./auth";
export default function PokerPage({ id }: { id: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const db = supabase;
    let alive = true,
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
        room = "";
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
      room = s.code;
      revision = s.rev;
      send({ ...s, now: Date.now() - offset });
    }
    async function action(input: any) {
      const { data, error } = await db!.functions.invoke("alya-poker", {
        body: input,
        signal: AbortSignal.timeout(12000),
      });
      if (error)
        send({
          error:
            "Connexion au poker impossible. Vérifie la session ALYA et le déploiement.",
        });
      else apply(data, true);
    }
    async function refresh(initial = false) {
      const { data, error } = await db!
        .from("alya_poker_views")
        .select("snapshot")
        .eq("player", id)
        .maybeSingle();
      if (!alive || error) {
        if (initial) send({ error: "Module Supabase indisponible" });
        return;
      }
      const s = data?.snapshot;
      if (s && (initial || s.code !== room))
        await action({ op: "state", code: s.code });
      else if (s && s.rev > revision) apply(s);
      else if (!s && initial) send({ left: true });
    }
    async function receive(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow || !e.data?.action) return;
      const input = e.data.action;
      if (input.op === "init") return refresh(true);
      if (input.op === "list") {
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
    const poll = setInterval(() => void refresh(), 8000);
    return () => {
      alive = false;
      window.removeEventListener("message", receive);
      clearInterval(poll);
      void db.removeChannel(channel);
    };
  }, [id]);
  return (
    <iframe
      ref={frame}
      title="ALYA Poker"
      src="/poker/index.html"
      style={{
        width: "100%",
        height: "calc(100vh - 105px)",
        minHeight: 560,
        border: 0,
        borderRadius: 18,
      }}
    />
  );
}
