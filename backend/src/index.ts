import express from 'express';
import cors from 'cors';
import path from 'path';
import 'dotenv/config';
import { startScheduler } from './services/scheduler';
import appsRouter from './routes/apps';
import screenshotsRouter from './routes/screenshots';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors());
app.use(express.json());

app.use('/screenshots', express.static(path.join(__dirname, '..', 'screenshots')));
app.use('/api/apps', appsRouter);
app.use('/api/screenshots', screenshotsRouter);

startScheduler();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
