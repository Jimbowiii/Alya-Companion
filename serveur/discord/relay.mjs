import pg from "pg"
import {readFileSync} from "node:fs"
const env=process.env, token=env.DISCORD_TOKEN, channel=env.DISCORD_CHANNEL, guild=env.DISCORD_GUILD
const valid=id=>/^\d{16,21}$/.test(id)
if(!token||!env.DATABASE_URL||!valid(channel)||!valid(guild)||env.ALLOW_SEND!=="yes")throw Error("Relais inactif. Vérifier la configuration serveur.")
const roles=JSON.parse(env.ROLE_MAP||"{}")
if(!Object.values(roles).every(valid))throw Error("ID de rôle incorrect")
const db=new pg.Client({connectionString:env.DATABASE_URL,ssl:{rejectUnauthorized:true,...(env.CA_PATH?{ca:readFileSync(env.CA_PATH)}:{})}})
await db.connect()
const sql=async(q,a=[])=>(await db.query(q,a)).rows
const pause=ms=>new Promise(r=>setTimeout(r,ms))
async function api(path,method="GET",body){
 const res=await fetch("https://discord.com/api/v10/"+path,{method,headers:{Authorization:"Bot "+token,"Content-Type":"application/json"},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(12000)})
 if(!res.ok){if(res.status===429)await pause(1000*Number(res.headers.get("Retry-After")||10));throw Error("Discord HTTP "+res.status)}
 return res.status===204?null:res.json()
}
const send=content=>api("channels/"+channel+"/messages","POST",{content,allowed_mentions:{parse:[]}})
if((await api("channels/"+channel)).guild_id!==guild)throw Error("Salon hors du serveur configuré")
if(!(await sql("select pg_try_advisory_lock(9326343) ok"))[0].ok)throw Error("Relais déjà lancé")
let count=0
while(true){
 try{
 for(const r of await sql("select * from alya_access.outbox where sent is null and created>now()-interval '1 day' order by created limit 10")){
 await send(r.body);await sql("update alya_access.outbox set sent=now() where k=$1",[r.k])}
 for(const r of await sql("select * from alya_access.relay_events where id not in(select event from alya_access.reminded)")){
 await send(r.kind+" · "+r.title+" <t:"+Math.floor(+new Date(r.starts)/1000)+":R>")
 await sql("insert into alya_access.reminded values($1) on conflict do nothing",[r.id])}
 if(count++%10===0&&Object.keys(roles).length){
 const available=await api("guilds/"+guild+"/roles")
 for(const rid of Object.values(roles)){
 const role=available.find(r=>r.id===rid)
 if(!role||role.managed||role.id===guild||BigInt(role.permissions)!==0n)throw Error("Seuls les rôles décoratifs sans permissions sont admis")
 }
 for(const r of await sql("select * from alya_access.relay_roles")){
 const path="guilds/"+guild+"/members/"+r.snowflake
 try{const m=await api(path)
 for(const rid of new Set(Object.values(roles))){
 const want=roles[r.role]===rid
 if(m.roles.includes(rid)!==want)await api(path+"/roles/"+rid,want?"PUT":"DELETE")
 }}catch(e){console.error("Association à contrôler",e.message)}
 await pause(500)
 }}
 }catch(e){console.error("Relais",e.message)}
 await pause(30000)
}
