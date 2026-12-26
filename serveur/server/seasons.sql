-- Run after community.sql
create table alya_access.wars(
 year int primary key check(year between 2000 and 2200), starts timestamptz not null, ends timestamptz not null check(ends>starts),
 goal int not null check(goal>0), baseline int check(baseline>=0), podium text check(length(podium)<=180)
);
create table alya_access.hunts(
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.profiles(id) on delete cascade,
 species int not null check(species between 1 and 649), method text not null check(length(method) between 1 and 42),
 encounters int not null check(encounters between 1 and 9999999), mins int not null check(mins between 0 and 999999),
 caught boolean not null, shared boolean not null, stamp timestamptz not null default now(), proof text,
 war int references alya_access.wars, points int check(points between 0 and 1000), tier text,
 check(proof is null or (length(proof)<380000 and proof ~ '^data:image/jpeg;base64,[a-zA-Z0-9+/=]+$')),
 check(war is null or (shared and caught and proof is not null))
);
create index hunt_by_owner on alya_access.hunts(owner,stamp);
create table alya_access.replies(
 id uuid primary key default gen_random_uuid(), hunt uuid references alya_access.hunts on delete cascade,
 author uuid references public.profiles(id) on delete cascade, body text not null check(length(trim(body)) between 1 and 220), stamp timestamptz default now()
);
create table alya_access.likes(hunt uuid references alya_access.hunts on delete cascade, member uuid references public.profiles(id) on delete cascade, primary key(hunt,member));
create table alya_access.rewards(member uuid references public.profiles(id) on delete cascade, week date, task text, xp int not null,primary key(member,week,task));
create table alya_access.locker(member uuid references public.profiles(id) on delete cascade,item text,price int not null,equipped boolean default false,primary key(member,item));
revoke all on all tables in schema alya_access from public,anon,authenticated;
create function alya_access.season(op text,p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); staff boolean; h uuid:=(p->>'id')::uuid; w int:=(p->>'war')::int;
 wk date:=date_trunc('week',now() at time zone 'Europe/Paris')::date;
 startwk timestamptz:=wk::timestamp at time zone 'Europe/Paris'; tasks jsonb; k text:=p->>'key'; cost int; balance int; xp int;
begin
 if not coalesce(alya_access.allowed(),false) then raise exception 'Accès refusé'; end if;
 staff:=exists(select from public.profiles where id=u and role in ('DEV','Gourou'));
 if op='war' and staff then
 insert into alya_access.wars values(w,(p->>'starts')::timestamptz,(p->>'ends')::timestamptz,(p->>'goal')::int,nullif(p->>'baseline','')::int,p->>'podium')
 on conflict(year) do update set goal=excluded.goal,baseline=excluded.baseline,podium=excluded.podium,starts=excluded.starts,ends=excluded.ends;
 elsif op='hunt' then
 if w is not null and not exists(select from alya_access.wars where year=w and now()>=starts and now()<ends) then raise exception 'Compétition hors période';end if;
 insert into alya_access.hunts(owner,species,method,encounters,mins,caught,shared,proof,war)
 values(u,(p->>'species')::int,p->>'method',(p->>'encounters')::int,(p->>'mins')::int,(p->>'caught')::boolean,(p->>'shared')::boolean,p->>'proof',w);
 elsif op='judge' and staff then
 update alya_access.hunts set points=(p->>'points')::int,tier=left(coalesce(p->>'tier',''),32) where id=h and war is not null and owner<>u;
 if not found then raise exception 'Validation par un autre responsable requise';end if;
 elsif op='erase' then delete from alya_access.hunts where id=h and (owner=u or (staff and shared));
 elsif op='moderate' then delete from alya_access.replies where id=h and (author=u or staff);
 elsif op in ('photo','like','reply') then
 if not exists(select from alya_access.hunts where id=h and (shared or owner=u)) then raise exception 'Capture inaccessible';end if;
 if op='photo' then return jsonb_build_object('photo',(select proof from alya_access.hunts where id=h));end if;
 if op='reply' then insert into alya_access.replies(hunt,author,body) values(h,u,p->>'body');
 else delete from alya_access.likes where hunt=h and member=u;
 if not found then insert into alya_access.likes values(h,u) on conflict do nothing;end if;
 end if;
 elsif op not in ('read','claim','buy','wear') then raise exception 'Action refusée';end if;
 if op in ('claim','buy','wear') then perform pg_advisory_xact_lock(hashtext(u::text));end if;
 tasks:=jsonb_build_object(
 'hunt',(select coalesce(sum(encounters),0) from alya_access.hunts where owner=u and stamp>=startwk),
 'poker',(select count(*) from alya_access.hands where member=u and champion and played>=startwk),
 'raid',(select count(*) from alya_access.signups s join alya_access.events e on e.id=s.event where s.member=u and e.kind='Raid' and e.starts between startwk and now()),
 'social',(select count(distinct t.owner) from alya_access.replies r join alya_access.hunts t on t.id=r.hunt where r.author=u and t.owner<>u and r.stamp>=startwk));
 if op='claim' then
 if (tasks->>k)::int >= (case k when 'hunt' then 10000 when 'social' then 3 else 1 end) then
 insert into alya_access.rewards values(u,wk,k,case k when 'hunt' then 300 when 'social' then 200 when 'poker' then 100 else 150 end) on conflict do nothing;
 else raise exception 'Mission incomplète';end if;
 end if;
 select coalesce(sum(r.xp),0) into xp from alya_access.rewards r where member=u and extract(isoyear from week)=extract(isoyear from wk);
 select coalesce(sum(r.xp),0)-(select coalesce(sum(price),0) from alya_access.locker where member=u) into balance from alya_access.rewards r where member=u;
 if op='buy' then
 cost:=case k when 'frame' then 100 when 'title' then 150 when 'back' then 200 when 'name' then 250 when 'sky' then 300 when 'badge' then 400 when 'felt' then 350 end;
 if cost is null or cost>balance then raise exception 'Article ou solde indisponible'; end if;
 insert into alya_access.locker(member,item,price,equipped) values(u,k,cost,true);
 balance:=balance-cost;
 elsif op='wear' then update alya_access.locker set equipped=not equipped where member=u and item=k;
 end if;
 return jsonb_build_object('tasks',tasks,'xp',xp,'balance',balance,'week',wk,'season',extract(isoyear from wk),
 'claimed',(select jsonb_agg(task) from alya_access.rewards where member=u and week=wk),
 'locker',(select jsonb_agg(item) from alya_access.locker where member=u),
 'wear',(select jsonb_agg(jsonb_build_array(member,item)) from alya_access.locker where equipped),
 'wars',(select jsonb_agg(a order by year desc) from alya_access.wars a),
 'hunts',(select jsonb_agg(jsonb_build_object('id',t.id,'owner',t.owner,'species',t.species,'method',t.method,'encounters',t.encounters,'mins',t.mins,'caught',t.caught,'shared',t.shared,'stamp',t.stamp,'photo',t.proof is not null,'war',t.war,'points',t.points,'tier',t.tier,
 'likes',(select jsonb_agg(member) from alya_access.likes where hunt=t.id),
 'comments',(select jsonb_agg(r order by r.stamp) from alya_access.replies r where r.hunt=t.id)) order by t.stamp desc) from alya_access.hunts t where t.owner=u or t.shared));
end $$;
create function public.alya_season(op text,p jsonb) returns jsonb language sql security invoker set search_path='' as $$select alya_access.season(op,p)$$;
revoke all on function public.alya_season(text,jsonb),alya_access.season(text,jsonb) from public,anon;
grant execute on function public.alya_season(text,jsonb),alya_access.season(text,jsonb) to authenticated;
