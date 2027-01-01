import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import chatHandler from './api/chat.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'drjibo',
    aiMode: process.env.GEMINI_API_KEY ? 'gemini-live' : 'built-in-guidance',
  });
});

app.post('/api/chat', (req, res) => chatHandler(req, res));

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));

// Express 5 SPA fallback (avoid bare '*')
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Dr. Jibo server running at http://localhost:${PORT}`);
});
