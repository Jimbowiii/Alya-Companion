-- Optional after guild.sql. The deployment operator grants this role only to the dedicated worker.
create role alya_relay nologin;
grant usage on schema alya_access to alya_relay;
create table alya_access.outbox(k text primary key, created timestamptz default now(), body text not null, sent timestamptz);
revoke all on alya_access.outbox from public,anon,authenticated;
grant select,update(sent) on alya_access.outbox to alya_relay;
create function alya_access.enqueue() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='hunts' then
 if new.shared and new.points>0 then
 insert into alya_access.outbox(k,body) select 'hunt'||new.id,'★ Capture validée · '||username||' · n°'||new.species||' · '||new.points||' pts' from public.profiles where id=new.owner on conflict do nothing;
 else delete from alya_access.outbox where k='hunt'||new.id and sent is null;end if;
 elsif tg_table_name='alya_poker_results' then
 insert into alya_access.outbox(k,body) values('poker'||new.room||'-'||new.round_no,'♠ ALYA Poker · Victoire de '||new.nickname||' à une table de '||new.players||' joueurs') on conflict do nothing;
 elsif tg_table_name='guild' and new.status='done' and new.kind='duel' then
 insert into alya_access.outbox(k,body) select 'duel'||new.id,'🏆 '||new.title||' · Victoire de '||username from public.profiles where id=new.winner on conflict do nothing;
 end if;
 return new;
end $$;
create trigger alya_share_shiny after update of points on alya_access.hunts for each row execute function alya_access.enqueue();
create trigger alya_share_poker after insert on public.alya_poker_results for each row execute function alya_access.enqueue();
create trigger alya_share_duel after update of status on alya_access.guild for each row execute function alya_access.enqueue();
create view alya_access.relay_events as select id,title,kind,starts from alya_access.events where kind<>'Annonce' and starts>now() and starts<=now()+interval '15 minutes';
create table alya_access.reminded(event uuid primary key);
create view alya_access.relay_roles as select l.snowflake,case when a.status='active' then p.role else null end as role
 from alya_access.discord_links l join public.profiles p on p.id=l.member join alya_access.accounts a on a.id=l.member;
revoke all on alya_access.relay_roles,alya_access.relay_events,alya_access.reminded from public,anon,authenticated;
grant select on alya_access.relay_roles,alya_access.relay_events,alya_access.reminded to alya_relay;
grant insert on alya_access.reminded to alya_relay;
