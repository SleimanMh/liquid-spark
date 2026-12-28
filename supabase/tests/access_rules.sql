-- Who can do what. Any broken rule stops the script with an error. Nothing is kept.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'operator@test.invalid'),
  ('00000000-0000-4000-8000-000000000002', 'boat@test.invalid'),
  ('00000000-0000-4000-8000-000000000003', 'stranger@test.invalid');
insert into public.devices (id, name, boat_user_id, operator_ids) values
  ('test-boat', 'Test', '00000000-0000-4000-8000-000000000002', '{00000000-0000-4000-8000-000000000001}');

create function pg_temp.act_as(who int) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-4000-8000-00000000000' || who, 'role', 'authenticated')::text, true)
$$;
create function pg_temp.check(rule text, ok boolean) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'BROKEN RULE: %', rule; end if;
  raise notice 'ok  %', rule;
end $$;
create function pg_temp.refused(statement text) returns boolean language plpgsql as $$
begin
  execute statement;
  return false;
exception when insufficient_privilege then return true;
end $$;

set local role authenticated;

select pg_temp.act_as(2);  -- the boat
insert into public.telemetry (device_id, recorded_at, lat, lng, mode) values ('test-boat', now(), 33.5, 35.7, 'SEARCH');
select pg_temp.check('the boat cannot send commands',
  pg_temp.refused($$insert into public.commands (device_id, type) values ('test-boat', 'start')$$));

select pg_temp.act_as(1);  -- an operator
select pg_temp.check('an operator reads the boat''s readings', count(*) = 1) from public.telemetry;
select pg_temp.check('an operator cannot fake readings',
  pg_temp.refused($$insert into public.telemetry (device_id, recorded_at, lat, lng, mode) values ('test-boat', now() + interval '1 s', 1, 1, 'X')$$));
select pg_temp.check('an operator cannot send a command that is already done',
  pg_temp.refused($$insert into public.commands (device_id, type, status) values ('test-boat', 'stop', 'done')$$));
insert into public.commands (device_id, type) values ('test-boat', 'stop'), ('test-boat', 'start');
select pg_temp.check('an operator cannot answer commands', count(*) = 0) from public.claim_commands('test-boat');

select pg_temp.act_as(3);  -- a stranger with an account
select pg_temp.check('a stranger sees nothing',
  (select count(*) from public.devices) + (select count(*) from public.telemetry) + (select count(*) from public.commands) = 0);
select pg_temp.check('a stranger cannot send commands',
  pg_temp.refused($$insert into public.commands (device_id, type) values ('test-boat', 'stop')$$));

set local role anon;
select pg_temp.check('visitors cannot read', pg_temp.refused('select 1 from public.telemetry'));
select pg_temp.check('visitors cannot call the boat functions',
  pg_temp.refused($$select public.claim_commands('test-boat')$$));

reset role;  -- pretend the boat was offline for a minute
update public.commands set expires_at = now() - interval '30 s';
set local role authenticated;
select pg_temp.act_as(2);
select pg_temp.check('an old Stop is still obeyed, an old Start is not', array_agg(type) = '{stop}')
  from public.claim_commands('test-boat');
select pg_temp.check('an unanswered command is handed out again', count(*) = 1) from public.claim_commands('test-boat');
select public.finish_command(id, true) from public.commands where status = 'received';
select pg_temp.check('the commands end as done and expired', array_agg(status order by id) = '{done,expired}')
  from public.commands;

rollback;
