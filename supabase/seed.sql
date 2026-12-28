-- The first boat. Its accounts are linked by link-accounts.sql.
insert into public.devices (id, name) values ('boat-01', 'Boat 01') on conflict (id) do nothing;
