-- Creates boat-01 and links it to its two accounts.
-- First create both users in Supabase: Authentication > Users > Add user.
-- Then change the two emails below and run this. It is safe to run again.

do $$
declare
  operator_email text := 'you@example.com';       -- <<< the email you log in with on your iPhone
  boat_email     text := 'boat-01@example.com';   -- <<< the email the boat logs in with
  operator_id uuid;
  boat_id     uuid;
begin
  select id into operator_id from auth.users where email = lower(operator_email);
  select id into boat_id     from auth.users where email = lower(boat_email);

  if operator_id is null then raise exception 'No user found with the email %', operator_email; end if;
  if boat_id     is null then raise exception 'No user found with the email %', boat_email; end if;
  if operator_id = boat_id then raise exception 'You and the boat need two different accounts'; end if;

  insert into public.devices (id, name, boat_user_id, operator_ids)
  values ('boat-01', 'Boat 01', boat_id, array[operator_id])
  on conflict (id) do update
    set boat_user_id = excluded.boat_user_id,
        operator_ids = case when operator_id = any (public.devices.operator_ids)
                            then public.devices.operator_ids
                            else public.devices.operator_ids || operator_id end;
end $$;

select id, name, cardinality(operator_ids) as operators from public.devices;
