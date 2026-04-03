import { Router } from 'express';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
import { prisma } from '../db';
import { takeScreenshot } from '../services/screenshot';

const router = Router();

// GET /api/apps
router.get('/', async (_req, res) => {
  try {
    const apps = await prisma.app.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { screenshots: true } } },
    });
    res.json(apps);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch apps' });
  }
});

// POST /api/apps
router.post('/', async (req, res) => {
  try {
    const { url, name } = req.body as { url?: string; name?: string };
    if (!url || !name) {
      res.status(400).json({ error: 'url and name are required' });
      return;
    }
    const app = await prisma.app.create({ data: { url, name } });
    res.status(201).json(app);
  } catch (err) {
    if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
      res.status(409).json({ error: 'An app with that URL already exists' });
      return;
    }
    res.status(500).json({ error: 'Failed to create app' });
  }
});

// PUT /api/apps/:id
router.put('/:id', async (req, res) => {
  try {
    const { url, name } = req.body as { url?: string; name?: string };
    const app = await prisma.app.update({
      where: { id: req.params.id },
      data: { url, name },
    });
    res.json(app);
  } catch (err) {
    if (err instanceof PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'App not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to update app' });
  }
});

// DELETE /api/apps/:id
router.delete('/:id', async (req, res) => {
  try {
    await prisma.app.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    if (err instanceof PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'App not found' });
      return;
    }
    res.status(500).json({ error: 'Failed to delete app' });
  }
});

// POST /api/apps/:id/screenshot
router.post('/:id/screenshot', async (req, res) => {
  try {
    const app = await prisma.app.findUnique({ where: { id: req.params.id } });
    if (!app) {
      res.status(404).json({ error: 'App not found' });
      return;
    }
    const screenshot = await takeScreenshot(app.id, app.url);
    res.status(201).json(screenshot);
  } catch (err) {
    res.status(500).json({ error: 'Failed to take screenshot' });
  }
});

// GET /api/apps/:id/screenshots
router.get('/:id/screenshots', async (req, res) => {
  try {
    const app = await prisma.app.findUnique({ where: { id: req.params.id } });
    if (!app) {
      res.status(404).json({ error: 'App not found' });
      return;
    }
    const screenshots = await prisma.screenshot.findMany({
      where: { appId: req.params.id },
      orderBy: { takenAt: 'desc' },
    });
    res.json(screenshots);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch screenshots' });
  }
});

export default router;
