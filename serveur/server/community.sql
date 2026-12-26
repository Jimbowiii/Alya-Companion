-- Apply after access.sql, in the same transaction
create table alya_access.cards (
 member uuid primary key references public.profiles(id) on delete cascade,
 bio text not null check(length(bio)<=180), shinies text not null check(length(shinies)<=1500),
 ready boolean not null
);
create table alya_access.events (
 id uuid primary key default gen_random_uuid(), creator uuid not null,
 kind text not null check(kind in ('Raid','Chasse','Tournoi','Réunion','Annonce')),
 title text not null check(length(trim(title)) between 1 and 200),
 starts timestamptz not null, created timestamptz default now()
);
create table alya_access.signups (
 event uuid references alya_access.events(id) on delete cascade,
 member uuid references public.profiles(id) on delete cascade, primary key(event,member)
);
create table alya_access.posts (
 id uuid primary key default gen_random_uuid(), member uuid references public.profiles(id) on delete cascade,
 offer boolean not null, item text not null check(length(trim(item)) between 1 and 64),
 qty int not null check(qty between 1 and 9999999), created timestamptz default now()
);
create table alya_access.invites(
 member uuid references public.profiles(id) on delete cascade, sender uuid not null,
 code text not null, created timestamptz default now(),primary key(member,code)
);
create table alya_access.hands(
 room text, series int, hand int, member uuid, played timestamptz default now(),
 board jsonb, cards jsonb, result text, net int, champion boolean,
 primary key(room,series,hand,member)
);
create index hands_member on alya_access.hands(member,played desc);
revoke all on all tables in schema alya_access from public,anon,authenticated;
create function alya_access.record_hand() returns trigger language plpgsql security definer set search_path='' as $$
declare g jsonb:=new.game; p jsonb;
begin
 if g->>'phase' in ('Victoire','Résultat') then
 for p in select value from jsonb_array_elements(g->'ps') loop
 if jsonb_array_length(p->'cards')=2 then
 insert into alya_access.hands(room,series,hand,member,board,cards,result,net,champion)
 values(new.code,(g->>'round')::int,(g->>'hand')::int,(p->>'id')::uuid,g->'board',p->'cards',g->'log'->>0,
 (p->>'win')::int-(p->>'total')::int,case when g->>'phase'='Victoire' then (p->>'chips')::int>0 end)
 on conflict do nothing;
 end if;
 end loop;
 -- Count previously eliminated players once as well
 if g->>'phase'='Victoire' then
 update alya_access.hands h set champion=false where h.room=new.code and h.series=(g->>'round')::int and h.champion is null
 and h.hand=(select max(h2.hand) from alya_access.hands h2 where h2.room=h.room and h2.series=h.series and h2.member=h.member);
 end if;
 end if;
 return new;
end $$;
create trigger alya_record after insert or update of game on public.alya_poker_games for each row execute function alya_access.record_hand();

create function public.alya_club(op text default 'read', payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); staff boolean; dest uuid:=(payload->>'id')::uuid; roomcode text:=payload->>'code';
begin
 if not coalesce(alya_access.allowed(),false) then raise exception 'Accès refusé';end if;
 staff:=exists(select from public.profiles where id=me and role::text in ('DEV','Gourou'));
 if op='profile' then
 insert into alya_access.cards values(me,trim(payload->>'bio'),trim(payload->>'shinies'),(payload->>'ready')::boolean)
 on conflict(member) do update set bio=excluded.bio,shinies=excluded.shinies,ready=excluded.ready;
 elsif op='post' then
 insert into alya_access.posts(member,offer,item,qty) values(me,(payload->>'offer')::boolean,trim(payload->>'item'),(payload->>'qty')::int);
 elsif op='remove' then delete from alya_access.posts where member=me and id=dest;
 elsif op='event' and staff then
 insert into alya_access.events(creator,kind,title,starts) values(me,payload->>'kind',trim(payload->>'title'),case when payload->>'kind'='Annonce' then now() else (payload->>'starts')::timestamptz end);
 elsif op='cancel' and staff then delete from alya_access.events where id=dest;
 elsif op='join' then
 insert into alya_access.signups select id,me from alya_access.events where id=dest and starts>now() and kind<>'Annonce' on conflict do nothing;
 elsif op='leave' then delete from alya_access.signups where event=dest and member=me;
 elsif op='invite' and dest<>me and exists(select from public.alya_poker_games t,jsonb_array_elements(t.game->'ps') p where t.code=roomcode and t.game->>'phase'='Salon' and p->>'id'=me::text) then
 insert into alya_access.invites values(dest,me,roomcode,now()) on conflict(member,code) do update set created=now(),sender=me;
 elsif op<>'read' then raise exception 'Action impossible';end if;
 return jsonb_build_object(
 'wear',(select jsonb_agg(jsonb_build_array(member,item)) from alya_access.locker where equipped),
 'members',(select jsonb_agg(jsonb_build_object('id',p.id,'name',p.username,'avatar',p.avatar_url,'since',p.created_at,'role',p.role,
 'bio',c.bio,'shinies',c.shinies,'ready',c.ready,
 'badges',(select jsonb_agg(b.name) from public.profile_badges l join public.alya_badges b on b.id=l.badge_id where l.user_id=p.id)) order by p.username)
 from public.profiles p join alya_access.accounts a on a.id=p.id and a.status='active' left join alya_access.cards c on c.member=p.id),
 'events',(select jsonb_agg(to_jsonb(e)||jsonb_build_object('people',(select jsonb_agg(s.member) from alya_access.signups s join alya_access.accounts a on a.id=s.member and a.status='active' where s.event=e.id)) order by starts) from alya_access.events e where starts>now()-interval '7 days'),
 'posts',(select jsonb_agg(to_jsonb(p) order by created desc) from alya_access.posts p join alya_access.accounts a on a.id=p.member and a.status='active'),
 'invites',(select jsonb_agg(i) from alya_access.invites i join public.alya_poker_games g on g.code=i.code and g.game->>'phase'='Salon' where i.member=me and i.created>now()-interval '30 minutes'),
 'history',(select jsonb_agg(h) from (select hand,played,board,cards,result,net from alya_access.hands where member=me order by played desc limit 60) h),
 'scores',(select jsonb_agg(s) from (select member,count(*) hands,count(champion) games,count(*) filter(where champion) wins,
 count(*) filter(where champion and played>=date_trunc('week',now(),'Europe/Paris')) as "week",
 count(*) filter(where champion and played>=date_trunc('month',now(),'Europe/Paris')) as "month"
 from alya_access.hands group by member) s),
 'targets',case when staff then (select jsonb_agg(jsonb_build_object('id',user_id,'rows',entries)) from public.alya_targets) end);
end $$;
revoke all on function public.alya_club(text,jsonb) from public,anon;
grant execute on function public.alya_club(text,jsonb) to authenticated;
