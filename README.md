# Liquid Spark

[![CI](https://github.com/SleimanMh/liquid-spark/actions/workflows/ci.yml/badge.svg)](https://github.com/SleimanMh/liquid-spark/actions/workflows/ci.yml)

An autonomous boat that finds and collects floating debris, with a live app to follow and control it.
Built by a team of high school students.

**Today:** a simulated boat reports to the cloud, and the app shows it live and can stop and start it.
**Next:** the ArduPilot simulator, then the AI debris detection, then the real boat.

```
boat (Python)  <-->  Supabase (database, login, live updates)  <-->  app (Next.js, on your phone)
```

| Folder | What it is |
|---|---|
| [`web/`](web) | The app: Next.js, TypeScript, installable on iPhone |
| [`boat/`](boat) | The software on the boat: Python, simulated for now |
| [`supabase/`](supabase) | Database tables, access rules and their tests |
| [`docs/architecture.md`](docs/architecture.md) | How it works and why |

## Run the app

Needs Node.js 22 or newer.

```bash
cd web
cp .env.example .env.local     # then fill in the two Supabase values
npm install
npm run dev                    # http://localhost:3000
```

## Run the simulated boat

Needs Python 3.11 or newer.

```bash
cd boat
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -e '.[dev]'
cp .env.example .env           # then fill in the Supabase values and the boat's password
python -m liquid_spark
```

The boat drives a search pattern on Lake Qaraoun. Change `START_LAT` and `START_LNG` for another lake.

## Set up a new Supabase project

1. Run the files in `supabase/migrations/` in order, then `supabase/seed.sql`, in the SQL Editor.
2. In **Authentication > Users**, add one user for yourself and one for the boat.
3. Put both emails in `supabase/link-accounts.sql` and run it.
4. In the Authentication settings, turn off new sign-ups.

To let a student in, add their user, then run:

```sql
update public.devices
set operator_ids = operator_ids || (select id from auth.users where email = 'student@example.com')
where id = 'boat-01';
```

They can then see the boat **and** press Stop and Start.

## Put it online

The app runs on Vercel. Import this repository there, set **Root Directory** to `web`, and add the two
variables from `web/.env.example`. Every push to `main` then goes live by itself.

## Checks

GitHub runs all of these on every push:

```bash
cd web  && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
cd boat && ruff format --check . && ruff check . && mypy && pytest
supabase/tests/run.sh          # on an empty Postgres database
```

## Safety

The app's Stop needs internet on the phone and on the boat. On the water, the **RC remote is the emergency stop**.
