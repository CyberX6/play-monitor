# Play Store Monitor

A self-hosted tool that periodically takes screenshots of Google Play Store app pages and displays them in a timeline, so you can visually track how an app's store listing changes over time.

## Prerequisites

- Node.js 20+
- pnpm (`npm install -g pnpm`)

## Setup

```bash
# 1. Clone and install root deps
git clone <repo-url>
cd play-monitor
pnpm install

# 2. Install backend deps
cd backend
pnpm install

# 3. Configure environment
cp .env.example .env
# Edit .env if needed (defaults work out of the box)

# 4. Set up the database
pnpm prisma db push

# 5. Install frontend deps
cd ../frontend
pnpm install

# 6. Start both servers
cd ..
pnpm dev
```

The backend runs on http://localhost:3001 and the frontend on http://localhost:5173.

### Environment variables (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `file:./dev.db` | SQLite database path |
| `PORT` | `3001` | Backend port |
| `CRON_SCHEDULE` | `0 * * * *` | How often to auto-screenshot (cron syntax) |

## Architecture decisions

### SQLite over Postgres
This is a single-user monitoring tool with modest write throughput (one screenshot batch per hour). SQLite removes the need for a separate database server, making local setup a single `prisma db push`. Prisma 7's driver-adapter model makes swapping to Postgres a one-line change when needed.

### Puppeteer
Puppeteer controls a real Chromium instance, which handles JavaScript-rendered pages. Play Store pages are fully client-side rendered — a simple HTTP fetch would return an empty shell. Puppeteer also lets us set a realistic User-Agent and `Accept-Language` header to get the correct locale version of the page.

### node-cron over BullMQ / other job queues
The workload is a simple hourly scan with no retry logic, priorities, or distributed workers needed. node-cron runs in-process with zero external dependencies. BullMQ would require Redis and is better suited for high-volume, distributed, or mission-critical job pipelines.

## Known limitations

| Limitation | Production fix |
|---|---|
| Screenshots saved to local disk | Upload to S3 / R2, store URL in DB |
| SQLite — single writer, file-based | Swap to Postgres via `prisma.config.ts` |
| In-process cron — lost on restart | Use BullMQ + Redis for durable scheduling |
| No auth | Add session-based auth or an API key middleware |
| Sequential screenshots | Fan out with `Promise.allSettled` or a worker pool |
| Puppeteer may be blocked | Use a residential proxy or Playwright stealth plugin |
