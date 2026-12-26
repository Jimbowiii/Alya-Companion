-- After seasons.sql
create table alya_access.movements(seq bigint generated always as identity primary key,member uuid, nickname text, action text, recorded timestamptz default now());
create function alya_access.record_movement() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then insert into alya_access.movements(member,nickname,action) values(old.id,old.username,'Profil retiré');return old;end if;
 if new.status='active' or (tg_op='UPDATE' and old.status='active') then
 insert into alya_access.movements(member,nickname,action) select new.id,username,case when new.status='active' then 'Accès ouvert' else 'Accès fermé' end from public.profiles where id=new.id;
 end if;
 return new;
end $$;
create trigger alya_membership after update of status on alya_access.accounts for each row when(old.status is distinct from new.status) execute function alya_access.record_movement();
create trigger alya_departure before delete on public.profiles for each row execute function alya_access.record_movement();
create table alya_access.visitors(
 member uuid primary key references public.profiles(id) on delete cascade, touched timestamptz not null, activity text not null,
 region text, place text, x int, y int, color int, pet int, available boolean, room boolean, discord boolean
);
create table alya_access.guild(
 id uuid primary key default gen_random_uuid(), author uuid not null references public.profiles(id) on delete cascade,
 kind text not null, title text not null check(length(trim(title)) between 1 and 120),
 body text not null check(length(body)<=4000), subject uuid references public.profiles(id) on delete cascade,
 status text not null default 'live', goal int check(goal between 1 and 10000000), deadline timestamptz, created timestamptz default now(), winner uuid, result text
);
create index guild_kind on alya_access.guild(kind,created desc);
create table alya_access.scores(entry uuid references alya_access.guild on delete cascade, member uuid references public.profiles(id) on delete cascade, amount int not null check(amount between 0 and 1000000000), primary key(entry,member));
create table alya_access.ratings(member uuid primary key references public.profiles(id) on delete cascade, rating int not null default 1000);
create table alya_access.permits(member uuid primary key references public.profiles(id) on delete cascade, wiki boolean not null, contracts boolean not null);
create table alya_access.discord_links(member uuid primary key references public.profiles(id) on delete cascade, snowflake text unique check(snowflake ~ '^[0-9]{16,21}$'), synced text);
revoke all on all tables in schema alya_access from public,anon,authenticated;
create function alya_access.guild_op(op text,p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); boss boolean; priv alya_access.permits%rowtype; tid uuid:=(p->>'id')::uuid; dest uuid:=(p->>'member')::uuid;
 g alya_access.guild%rowtype; a int; b int; delta int; t text:=trim(p->>'title'); msg text:=coalesce(p->>'body',''); k text:=p->>'kind';
begin
 if not coalesce(alya_access.allowed(),false) then raise exception 'Accès refusé';end if;
 boss:=exists(select from public.profiles where id=u and role in ('DEV','Gourou'));
 select * into priv from alya_access.permits where member=u;
 if op='presence' then
 if coalesce((p->>'visible')::boolean,false) then
 insert into alya_access.visitors values(u,now(),left(p->>'activity',40),left(p->>'region',20),left(p->>'place',70),
 greatest(0,least(19,(p->>'x')::int)),greatest(0,least(11,(p->>'y')::int)),greatest(0,least(5,(p->>'color')::int)),greatest(0,least(3,(p->>'pet')::int)),(p->>'available')::boolean,(p->>'room')::boolean,(p->>'discord')::boolean)
 on conflict(member) do update set touched=now(),activity=excluded.activity,region=excluded.region,place=excluded.place,x=excluded.x,y=excluded.y,color=excluded.color,pet=excluded.pet,available=excluded.available,room=excluded.room,discord=excluded.discord;
 else delete from alya_access.visitors where member=u; end if;
 return '{}'::jsonb;
 elsif op='permit' and boss then
 insert into alya_access.permits values(dest,(p->>'wiki')::boolean,(p->>'contracts')::boolean) on conflict(member) do update set wiki=excluded.wiki,contracts=excluded.contracts;
 elsif op='link' and boss then
 if msg='' then delete from alya_access.discord_links where member=dest;
 else insert into alya_access.discord_links(member,snowflake) values(dest,msg) on conflict(member) do update set snowflake=excluded.snowflake,synced=null;end if;
 elsif op='new' then
 if k in ('motd','note') and boss then
 if k='motd' then delete from alya_access.guild where kind='motd';end if;
 insert into alya_access.guild(author,kind,title,body,subject) values(u,k,t,msg,dest);
 elsif k='contract' and (boss or priv.contracts) and (p->>'deadline')::timestamptz>now() and p->>'goal' is not null then
 insert into alya_access.guild(author,kind,title,body,goal,deadline) values(u,k,t,msg,(p->>'goal')::int,(p->>'deadline')::timestamptz);
 elsif k='duel' and dest<>u and (p->>'deadline')::timestamptz>now() and exists(select from alya_access.accounts where id=dest and status='active') then
 insert into alya_access.guild(author,kind,title,body,subject,status,deadline) values(u,k,t,msg,dest,'invited',(p->>'deadline')::timestamptz);
 elsif k in ('wiki','raid','roster','spot','chat') then
 if k='chat' then
 if exists(select from alya_access.guild where author=u and kind='chat' and created>now()-interval '1 second') then raise exception 'Patiente une seconde';end if;
 if length(msg)>320 or trim(msg)='' then raise exception 'Message invalide';end if;
 delete from alya_access.guild where kind='chat' and created<now()-interval '1 day';
 end if;
 insert into alya_access.guild(author,kind,title,body,status) values(u,k,t,msg,case when k='wiki' then 'pending' else 'live' end);
 else raise exception 'Création refusée';end if;
 elsif op in ('delete','review','join','decline','score','credit','settle','paid') then
 select * into g from alya_access.guild where id=tid for update;
 if not found then raise exception 'Objet absent';end if;
 if op='delete' and (boss or (g.author=u and g.kind not in ('duel','contract','note','motd'))) and g.kind<>'duel' then delete from alya_access.guild where id=tid;
 elsif op='review' and g.kind='wiki' and (boss or priv.wiki) and g.author<>u then update alya_access.guild set status=case when (p->>'ok')::boolean then 'live' else 'rejected' end where id=tid;
 elsif op in ('join','decline') and g.kind='duel' and g.subject=u and g.status='invited' and g.deadline>now() then update alya_access.guild set status=case when op='join' then 'live' else 'declined' end where id=tid;
 elsif op='score' and g.kind='duel' and u in (g.author,g.subject) and g.status='live' and g.deadline>now() then
 insert into alya_access.scores values(tid,u,(p->>'amount')::int) on conflict(entry,member) do update set amount=excluded.amount;
 elsif op='credit' and g.kind='contract' and (boss or priv.contracts) and g.status='live' and g.deadline>now() then
 insert into alya_access.scores values(tid,dest,(p->>'amount')::int) on conflict(entry,member) do update set amount=excluded.amount;
 if (select sum(amount) from alya_access.scores where entry=tid)>=g.goal then update alya_access.guild set status='won' where id=tid;end if;
 elsif op='paid' and g.kind='contract' and g.status='won' and (boss or priv.contracts) then update alya_access.guild set status='paid' where id=tid;
 elsif op='settle' and g.kind='duel' and boss and g.status='live' and dest in (g.author,g.subject) and u not in (g.author,g.subject) then
 perform pg_advisory_xact_lock(9326341);
 insert into alya_access.ratings(member) values(g.author),(g.subject) on conflict do nothing;
 select rating into a from alya_access.ratings where member=g.author;
 select rating into b from alya_access.ratings where member=g.subject;
 delta:=round(32*((case when dest=g.author then 1 else 0 end)-1/(1+power(10.0,(b-a)/400.0))));
 update alya_access.ratings set rating=rating+case when member=g.author then delta else -delta end where member in (g.author,g.subject);
 update alya_access.guild set status='done',winner=dest,result=left(msg,200) where id=tid;
 else raise exception 'Action non autorisée ou délai dépassé';end if;
 elsif op not in ('read','world') then raise exception 'Opération inconnue'; end if;
 return jsonb_build_object(
 'people',(select jsonb_agg(v) from alya_access.visitors v join alya_access.accounts ac on ac.id=v.member and ac.status='active' where v.touched>now()-interval '65 seconds'),
 'items',(select jsonb_agg(to_jsonb(rowdata)||jsonb_build_object('scores',(select jsonb_agg(s) from alya_access.scores s where s.entry=rowdata.id)) order by created desc) from
 (select * from alya_access.guild where (kind<>'note' or boss) and (kind<>'wiki' or status='live' or author=u or boss or priv.wiki)
 and (kind<>'chat' or id in(select id from alya_access.guild where kind='chat' and created>now()-interval '1 day' order by created desc limit 50)) and (op<>'world' or kind='chat') order by created desc limit 800) rowdata),
 'rights',(select jsonb_agg(r) from alya_access.permits r where boss or member=u),
 'ratings',(select jsonb_agg(r) from alya_access.ratings r),
 'links',case when boss then (select jsonb_agg(l) from alya_access.discord_links l) end,
 'movements',case when boss and op<>'world' then (select jsonb_agg(m) from (select nickname,action,recorded from alya_access.movements order by seq desc limit 200) m) end,
 'stats',case when boss and op<>'world' then (select jsonb_agg(jsonb_build_object('member',ac.id,'since',ac.since,'status',ac.status,'last',v.touched,'events',(select count(*) from alya_access.signups where member=ac.id))) from alya_access.accounts ac left join alya_access.visitors v on v.member=ac.id) end,
 'latest',(select jsonb_agg(q) from (select owner,species,stamp from alya_access.hunts where shared and caught order by stamp desc limit 5) q));
end $$;
create function public.alya_guild(op text,p jsonb) returns jsonb language sql security invoker set search_path='' as $$select alya_access.guild_op(op,p)$$;
revoke all on function public.alya_guild(text,jsonb),alya_access.guild_op(text,jsonb) from public,anon;
grant execute on function public.alya_guild(text,jsonb),alya_access.guild_op(text,jsonb) to authenticated;
