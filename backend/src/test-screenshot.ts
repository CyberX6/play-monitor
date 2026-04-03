import 'dotenv/config';
import { prisma } from './db';
import { takeScreenshot } from './services/screenshot';

const TEST_URL = 'https://play.google.com/store/apps/details?id=com.spotify.music';

async function main() {
  const app = await prisma.app.upsert({
    where: { url: TEST_URL },
    update: {},
    create: { name: 'Spotify', url: TEST_URL },
  });
  console.log('App:', app);

  console.log(`Taking screenshot of: ${TEST_URL}`);
  const screenshot = await takeScreenshot(app.id, TEST_URL);
  console.log('Screenshot created:', screenshot);
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
