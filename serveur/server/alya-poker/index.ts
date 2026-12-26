import { transition } from "./transition.mjs";
const base = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) =>
  Response.json(body, { headers, status });
async function db(path: string, body?: unknown) {
  const r = await fetch(base + "/rest/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      apikey: service,
      Authorization: "Bearer " + service,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) {
    const msg = await r.text();
    throw Error(
      msg.includes("already_seated")
        ? "Tu es déjà à une table"
        : "Erreur de stockage",
    );
  }
  return r.json();
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply({ error: "POST requis" }, 405);
  try {
    const auth = req.headers.get("Authorization") || "";
    if (!auth.startsWith("Bearer "))
      return reply({ error: "Connexion requise" }, 401);
    const who = await fetch(base + "/auth/v1/user", {
      headers: { apikey: service, Authorization: auth },
    });
    if (!who.ok) return reply({ error: "Session expirée" }, 401);
    const { id, is_anonymous } = await who.json();
    if (!id || is_anonymous) return reply({ error: "Compte ALYA requis" }, 403);
    const access = await fetch(base + "/rest/v1/rpc/alya_my_access", {
      method:"POST", headers:{apikey:Deno.env.get("SUPABASE_ANON_KEY")!,Authorization:auth,"Content-Type":"application/json"},body:"{}"
    })
    if (!access.ok || (await access.json())?.status!=="active") return reply({error:"Accès ALYA refusé"},403)
    const input = await req.json();
    const { op, code } = input;
    if (
      op !== "create" &&
      (typeof code !== "string" || !/^[A-F0-9]{10}$/.test(code))
    )
      return reply({ error: "Code invalide" });
    const [profile] = await db(
      "profiles?select=username&id=eq." + encodeURIComponent(id),
    );
    if (!profile) return reply({ error: "Profil ALYA requis" });
    for (let attempt = 0; attempt < 3; attempt++) {
      const row =
        op === "create"
          ? null
          : (await db("alya_poker_games?code=eq." + code))[0];
      const { save, result } = transition(
        row,
        { id, username: profile.username },
        input,
      );
      if (!save || (await db("rpc/alya_poker_commit", save)))
        return reply(result);
    }
    return reply({ error: "Action simultanée, réessaie" });
  } catch (e) {
    return reply({
      error:
        e instanceof Error && e.constructor === Error
          ? e.message
          : "Requête invalide",
    });
  }
});

