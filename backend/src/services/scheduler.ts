import { validate, schedule } from 'node-cron';
import { prisma } from '../db';
import { takeScreenshot } from './screenshot';

export function startScheduler(): void {
  const cronSchedule = process.env.CRON_SCHEDULE ?? '0 * * * *';

  if (!validate(cronSchedule)) {
    console.error(`[scheduler] Invalid cron expression: "${cronSchedule}". Scheduler not started.`);
    return;
  }

  console.log(`[scheduler] Started with schedule: "${cronSchedule}"`);

  schedule(cronSchedule, async () => {
    console.log('[scheduler] Running screenshot job...');
    const apps = await prisma.app.findMany();

    for (const app of apps) {
      try {
        const screenshot = await takeScreenshot(app.id, app.url);
        console.log(`[scheduler] ✓ ${app.name} → ${screenshot.fileName}`);
      } catch (err) {
        console.error(`[scheduler] ✗ ${app.name} (${app.url}):`, err);
      }
    }

    console.log(`[scheduler] Job complete. Processed ${apps.length} app(s).`);
  });
}
