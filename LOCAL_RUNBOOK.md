# Local Runbook

This guide explains how to install, configure, run, monitor, back up, and uninstall the Puget Corridor Job Discovery application locally.

---

## 1. Prerequisites & Installation

- **Node.js**: `v22.23.5` (or any Node.js v22.x release with built-in `node:sqlite`)
- **npm**: `v10+`

Install dependencies and prepare local environment configuration:

```bash
npm install
cp .env.example .env
```

Default `.env` values keep all data local (`data/job_discovery.sqlite`), logs redacted, and the server bound to loopback (`127.0.0.1:3000`).

---

## 2. Database Initialization & GTFS Sync

Initialize SQLite migrations and seed the 82 target titles, 382 configured sources, and 39 Sound Transit Link stations:

```bash
npx tsx src/cli.ts migrate
```

Refresh station coordinates and statuses from the official Sound Transit rail GTFS feed (`https://www.soundtransit.org/GTFS-rail/40_gtfs.zip`):

```bash
npx tsx src/cli.ts sync-gtfs
```

---

## 3. Running the Application

### Web Dashboard & API Server
Start the local inspection UI and Express backend (available at `http://127.0.0.1:3000`):

```bash
npm run dev
```

For production builds:

```bash
npm run build
NODE_ENV=production npm start
```

### One-Time Discovery & Dry Runs
- **Dry run** (evaluates sources and dedup logic without emitting live notifications):
  ```bash
  npm run dry-run
  ```
- **Live single run**:
  ```bash
  npm run run-once
  ```
- **Validate pending source URLs** (bounded batch):
  ```bash
  npx tsx src/cli.ts validate-sources 25
  ```

---

## 4. Recurring 4-Hour Schedule (`America/Los_Angeles`)

The scheduler runs on fixed local wall-clock slots in `America/Los_Angeles`:
`00:00`, `04:00`, `08:00`, `12:00`, `16:00`, and `20:00` PT (handling PST/PDT DST transitions automatically).

### Option A: Built-in Scheduler Daemon
```bash
npm run schedule
```

To enable background scheduling inside the Express server process, set `ENABLE_BACKGROUND_SCHEDULER=true` in `.env` before running `npm start`.

### Option B: System Cron / Timer (Optional)
If running under Linux/macOS `cron`, execute `schedule-tick` every 15 minutes (`scheduler_locks` prevents overlapping runs and ensures each 4-hour PT slot executes once):

```cron
*/15 * * * * cd /path/to/applet && npx tsx src/cli.ts schedule-tick >> data/scheduler.log 2>&1
```

---

## 5. Checking Status & Stopping

Check current job, source, station, and latest run counts:

```bash
npx tsx src/cli.ts status
```

Stop the running web server or scheduler daemon cleanly with `Ctrl+C` (`SIGINT` or `SIGTERM`). Both processes close the HTTP listener/timer and release active SQLite lease locks before exiting.

---

## 6. Backup & Safe Uninstall / Data Deletion

### Backup
Because SQLite runs in WAL mode, create a consistent backup using SQLite's `.backup` or copy while the server is stopped:

```bash
cp data/job_discovery.sqlite data/job_discovery.backup.sqlite
```

### Complete Local Data Removal
All discovered jobs, run logs, evidence payloads, and browser artifacts live in three local directories:

```bash
rm -rf data/ evidence/ .playwright-cli/ .env
```

Running `npm run clean` removes the compiled `dist/` directory.
