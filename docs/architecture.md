# How it works

## The parts

- **Boat** (`boat/`): `BoatService` runs the main loop. It talks to the boat only through the `Vehicle` interface, so the
  simulator can be replaced by the Pixhawk without touching the loop or the cloud code.
- **Supabase**: holds the data, the logins and the access rules, and pushes changes to the app.
- **App** (`web/`): Next.js loads the first page on the server. After that, the browser talks to Supabase directly.
  `lib/boat.ts` holds the decisions as plain functions with tests, and `hooks/use-boat.ts` holds the live connection.

There is no server of our own between the boat and the app. That means less to run and pay for, and the access rules live in
one place: the database.

## A reading

1. Every 5 seconds the boat adds a row to `telemetry`.
2. Supabase pushes the row to every open app.
3. Without internet, the boat keeps up to 20,000 readings (about a day) in memory and sends them later. They are lost if the
   boat restarts while offline.

The app also reloads the recent path once a minute, and whenever the phone wakes up, because iPhone cuts live connections in
the background.

## A command

1. The app adds a row to `commands` with the status `pending`.
2. The boat asks for commands every second. `claim_commands` marks them `received` and returns them.
3. The boat acts, then `finish_command` marks them `done` or `failed`. The app shows "confirmed" only then.

Rules that keep this safe:

- **Stop never expires. Start expires after 30 seconds**, so a boat that reconnects never drives off because of an old tap.
- If the boat's answer is lost, it gets the same command again. Stopping twice changes nothing.
- The app gives up sending after 8 seconds and says it could not confirm, rather than sending a command late.
- The app offers Start only when the boat itself reports that it has stopped.

## Who can do what

| | Read | Add readings | Send commands | Answer commands |
|---|---|---|---|---|
| Operator (a linked person) | yes | no | yes | no |
| Boat (its own login) | yes | yes | no | yes |
| Anyone else | no | no | no | no |

The database enforces this, not the app. That is why the URL and publishable key in the app can be public.
`supabase/tests/access_rules.sql` checks every row of this table.

## Changing the database

1. Add a new file to `supabase/migrations/`. Never edit one that has already run.
2. Apply it to Supabase, then regenerate the app's types:
   `npx supabase gen types typescript --project-id PROJECT_ID > web/lib/supabase/database.types.ts`

## Known limits

- The boat does not return home by itself when it loses the connection. That comes with the ArduPilot simulator.
- `detections` is ready for the AI model, but nothing fills it yet.
- Free Supabase projects pause after a week with little activity.
