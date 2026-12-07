import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import analysisRoutes from './routes/analysisRoutes.js';
import storyboardRoutes from './routes/storyboardRoutes.js';
import imageGenerationRoutes from './routes/imageGenerationRoutes.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  }),
);

app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'panelforge-backend' });
});

app.use('/api/analysis', analysisRoutes);
app.use('/api/storyboard', storyboardRoutes);
app.use('/api/images', imageGenerationRoutes);

app.use((err, req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({
      error: 'Invalid JSON request body.',
      code: 'INVALID_JSON',
    });
    return;
  }

  res.status(500).json({
    error: 'Internal server error.',
    code: 'INTERNAL_ERROR',
  });
});

const server = app.listen(PORT, () => {
  console.log(`PanelForge backend listening on http://localhost:${PORT}`);
});

server.on('error', (error) => {
  if (error?.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Another PanelForge backend instance may already be running.`,
    );
    process.exit(1);
  }
  throw error;
});

export default app;
