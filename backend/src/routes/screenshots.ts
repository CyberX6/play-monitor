import { Router } from 'express';
import { prisma } from '../db';

const router = Router();

// GET /api/screenshots
router.get('/', async (_req, res) => {
  try {
    const screenshots = await prisma.screenshot.findMany({
      orderBy: { takenAt: 'desc' },
      take: 200,
      include: { app: true },
    });
    res.json(screenshots);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch screenshots' });
  }
});

export default router;
