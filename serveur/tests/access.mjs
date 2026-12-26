import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const ids = Array.from({ length: 7 }, () => crypto.randomUUID()),
  sessions = ids.map(() => crypto.randomUUID());
const sql = async (q, args = []) => (await db.query(q, args)).rows;
const exec = (q) => db.exec(q);
await exec(`create role authenticated;create role anon;create schema auth;create schema storage;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz,not_after timestamptz);
create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('app.sid'))$$;
grant usage on schema auth to authenticated;
create table public.profiles(id uuid primary key,username text,role text);
create function public.set_alya_user_role(target_user_id uuid,new_role text) returns void language sql as $$select null::void$$;
`);
for (const table of [
  "profiles",
  "alya_badges",
  "profile_badges",
  "shiny_war_documents",
  "alya_dashboard_events",
  "alya_cross_device_state",
  "alya_shiny_war_reviews",
  "alya_shiny_war_extra",
  "alya_poker_views",
  "alya_poker_results",
  "alya_poker_lobby",
  "storage.objects",
]) {
  if (table !== "profiles") await exec("create table " + table + "(n int)");
  await exec(
    "alter table " +
      table +
      " enable row level security; grant select on " +
      table +
      " to authenticated; create policy fixture on " +
      table +
      " for select to authenticated using(true)",
  );
}
async function add(i, role) {
  await exec(
    `reset role;insert into auth.users values('${ids[i]}',now()); insert into public.profiles values('${ids[i]}','M${i}','${role}');insert into auth.sessions values('${sessions[i]}','${ids[i]}',now(),null)`,
  );
}
for (const [i, r] of ["DEV", "Gourou", "Gourou", "Admin", "user"].entries())
  await add(i, r);
await exec(
  readFileSync(new URL("../server/access.sql", import.meta.url), "utf8"),
);
await add(5, "user");
await add(6, "user");
const as = (i) =>
  exec(
    `reset role;set role authenticated;set app.uid='${ids[i]}';set app.sid='${sessions[i]}'`,
  );
const state = async () =>
  (await sql("select public.alya_my_access() as a"))[0].a;
const decide = (i, op, rev = 0) =>
  sql("select public.alya_decide_access($1,$2,$3,$4)", [
    ids[i],
    op,
    "Essai",
    rev,
  ]);
const roster = async () =>
  (await sql("select public.alya_access_roster() as a"))[0].a;
await as(5);
assert.equal((await state()).status, "pending");
assert.equal((await sql("select * from public.profiles")).length, 0);
await assert.rejects(roster());
await as(3);
await assert.rejects(decide(4, "ban"));
await as(1);
assert.equal((await state()).pending, 2);
for (const i of [0, 1, 2]) await assert.rejects(decide(i, "ban"));
await decide(5, "approve");
await assert.rejects(decide(5, "ban", 0));
await decide(6, "reject");
await as(5);
assert.equal((await state()).status, "active");
await sql(
  "insert into public.alya_targets(user_id,entries) values($1,'[{}]')",
  [ids[5]],
);
await as(4);
assert.equal((await sql("select * from public.alya_targets")).length, 0);
await assert.rejects(
  sql("insert into public.alya_targets(user_id) values($1)", [ids[3]]),
);
await as(1);
assert.equal((await sql("select * from public.alya_targets")).length, 1);
await decide(5, "ban", 1);
await as(5);
assert.equal((await state()).status, "banned");
assert.equal((await sql("select * from public.alya_targets")).length, 0);
await as(0);
await decide(5, "unban", 2);
await decide(1, "ban");
assert.equal((await roster()).history.length, 5);
await as(1);
await assert.rejects(roster());
await as(5);
assert.equal((await state()).status, "expired");
sessions[5] = crypto.randomUUID();
await exec(
  `reset role;insert into auth.sessions values('${sessions[5]}','${ids[5]}',clock_timestamp(),null)`,
);
await as(5);
assert.equal((await state()).status, "active");
assert.equal((await sql("select * from public.alya_targets")).length, 1);
console.log("Access, roles, pending, ban, revoke, history and target RLS OK");
await exec(`reset role;
alter table public.profiles add column created_at timestamptz default now(),add column avatar_url text;
alter table public.profile_badges add column user_id uuid, add column badge_id uuid;
alter table public.alya_badges add column id uuid,add column name text;
create table public.alya_poker_games(code text primary key, game jsonb);
`);
await exec(
  readFileSync(new URL("../server/community.sql", import.meta.url), "utf8"),
);
await exec(
  readFileSync(new URL("../server/seasons.sql", import.meta.url), "utf8"),
);
const club = async (op = "read", payload = {}) =>
  (await sql("select alya_club($1,$2) v", [op, JSON.stringify(payload)]))[0].v;
await as(6);
await assert.rejects(club());
await as(4);
await assert.rejects(club("event", { kind: "Annonce", title: "A" }));
assert.equal((await club()).targets, null);
const p = (await club("post", { item: "Ditto", offer: true, qty: 12 }))
  .posts[0];
await assert.rejects(club("post", { item: "Ditto", offer: true, qty: -1 }));
await as(0);
assert.equal((await club("remove", { id: p.id })).posts.length, 1);
assert.ok((await club()).targets.length);
const ev = (
  await club("event", {
    kind: "Raid",
    title: "Test",
    starts: new Date(Date.now() + 3600000),
  })
).events[0];
await as(4);
for (let i = 0; i < 2; i++)
  assert.equal((await club("join", { id: ev.id })).events[0].people.length, 1);
assert.equal((await club("leave", { id: ev.id })).events[0].people, null);
assert.equal(
  (
    await club("profile", { bio: "Test", shinies: "A", ready: true })
  ).members.find((m) => m.id === ids[4]).bio,
  "Test",
);
await assert.rejects(club("invite", { code: "ABCDEABCDE", id: ids[0] }));
const g = {
  round: 1,
  hand: 1,
  phase: "Salon",
  board: [],
  log: ["Test"],
  ps: [0, 4].map((i) => ({
    id: ids[i],
    chips: i ? 0 : 1000,
    win: i ? 0 : 1000,
    total: 500,
    cards: i ? ["Kh", "Ks"] : ["Ah", "As"],
  })),
};
await exec("reset role");
await sql("insert into public.alya_poker_games values ('ABCDEABCDE',$1)", [
  JSON.stringify(g),
]);
await as(4);
await club("invite", { code: "ABCDEABCDE", id: ids[0] });
await as(0);
assert.equal((await club()).invites.length, 1);
await exec("reset role");
g.phase = "Victoire";
for (let i = 0; i < 2; i++)
  await sql("update public.alya_poker_games set game=$1", [JSON.stringify(g)]);
await as(4);
const r = await club();
assert.equal(r.history.length, 1);
assert.deepEqual(r.history[0].cards, ["Kh", "Ks"]);
assert.equal(r.scores.find((s) => s.member === ids[0]).week, 1);
assert.equal(r.scores.find((s) => s.member === ids[4]).wins, 0);
assert.equal(r.invites, null);
console.log(
  "Club permissions, invitations, events, profiles, scores and private hands OK",
);
await exec("reset role");

const play = async (op = "read", p = {}) =>
  (await sql("select alya_season($1,$2) v", [op, JSON.stringify(p)]))[0].v;
await as(6);
await assert.rejects(play());
await as(4);
const war = {
  war: 2027,
  starts: new Date(Date.now() - 60000),
  ends: new Date(Date.now() + 60000),
  goal: 300,
};
await assert.rejects(play("war", war));
await assert.rejects(play("claim", { key: "hunt" }));
await as(0);
await play("war", war);
await as(4);
const h = {
  species: 349,
  encounters: 10000,
  mins: 55,
  method: "Pêche",
  shared: false,
  caught: true,
  proof: "data:image/jpeg;base64,AAAA",
};
const secret = (await play("hunt", h)).hunts[0].id;
await as(0);
assert.equal((await play()).hunts, null);
await assert.rejects(play("photo", { id: secret }));
await as(4);
const entry = (await play("hunt", { ...h, shared: true, war: 2027 })).hunts[0];
await assert.rejects(play("judge", { id: entry.id, points: 10 }));
for (let i = 0; i < 2; i++)
  assert.equal((await play("claim", { key: "hunt" })).balance, 300);
assert.equal((await play("buy", { key: "back" })).balance, 100);
await assert.rejects(play("buy", { key: "sky" }));
await as(0);
assert.equal(
  (await play("judge", { id: entry.id, points: 25, tier: "A" })).hunts[0]
    .points,
  25,
);
assert.equal((await play("like", { id: entry.id })).hunts[0].likes.length, 1);
assert.equal(
  (await play("reply", { id: entry.id, body: "GG" })).hunts[0].comments.length,
  1,
);
console.log("Pass, cosmetics, private hunts, wall and adjudication OK");
await exec('reset role')
await exec(readFileSync(new URL('../server/guild.sql',import.meta.url),'utf8'))
const guild=async(op='read',p={})=>(await sql('select alya_guild($1,$2) v',[op,JSON.stringify(p)]))[0].v
const deadline=new Date(Date.now()+3600000)
await as(0)
await guild('new',{kind:'note',title:'Private',member:ids[4]})
const ct=(await guild('new',{kind:'contract',title:'3 shinys',goal:3,deadline})).items[0]
await as(4)
assert(!((await guild()).items||[]).some(x=>x.kind==='note'))
await assert.rejects(guild('credit',{id:ct.id,member:ids[4],amount:3}))
const duel=(await guild('new',{kind:'duel',member:ids[3],title:'Défi',deadline})).items[0]
await assert.rejects(guild('join',{id:duel.id}))
await as(3);await guild('join',{id:duel.id})
await guild('score',{id:duel.id,amount:42})
const wi=(await guild('new',{kind:'wiki',title:'guide'})).items[0]
await as(4);assert(!(await guild()).items.some(x=>x.kind==='wiki'))
await as(0);await guild('review',{id:wi.id,ok:true})
assert.equal((await guild('settle',{id:duel.id,member:ids[3]})).ratings.find(x=>x.member===ids[3]).rating,1016)
await assert.rejects(guild('settle',{id:duel.id,member:ids[3]}))
assert.equal((await guild('credit',{id:ct.id,member:ids[4],amount:3})).items.find(x=>x.id===ct.id).status,'won')
await guild('presence',{activity:'Raid',visible:true,room:true})
assert.equal((await guild('world')).people.length,1)
await as(6);await assert.rejects(guild())
console.log('Guild RLS boundaries, contracts, moderation, duel Elo, presence OK')
await exec("reset role;alter table public.alya_poker_results add column room text,add column round_no int,add column nickname text,add column players int")
await exec(readFileSync(new URL('../discord/optional.sql',import.meta.url),'utf8'))
await exec("insert into public.alya_poker_results(room,round_no,nickname,players) values('AB',1,'Test',4);update alya_access.hunts set points=10 where war is not null;set role alya_relay")
assert.equal((await sql("select * from alya_access.outbox")).length,2)
await assert.rejects(sql("select * from alya_access.guild"))
console.log("Discord queue and isolated role OK")
await exec("reset role")
await sql("update alya_access.accounts set status='banned' where id=$1",[ids[4]])
await as(0);assert.equal((await guild()).movements[0].action,'Accès fermé')
await as(3);assert.equal((await guild()).movements,null)
console.log("Journal restricted to direction OK")
await db.close()
