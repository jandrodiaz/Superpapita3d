import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_VOICES = new Set(['Puck', 'Kore', 'Zephyr', 'Aoede', 'Charon', 'Fenrir']);
const MAX_CACHE_ITEMS = 40;
const ttsCache = new Map<string, Buffer>();
const inflight = new Map<string, Promise<Buffer>>();

const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

async function synthesizeSpanishSpeech(text: string, voice: string): Promise<Buffer> {
  if (!audioAi) {
    throw new Error('MISSING_API_KEY');
  }
  const key = `${voice}:${text}`;
  const cached = ttsCache.get(key);
  if (cached) {
    return cached;
  }
  const existing = inflight.get(key);
  if (existing) {
    return existing;
  }

  const job = (async () => {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style:
                'Narrador humano cálido, expresivo y divertido de videojuegos de aventuras en español de España, voz natural y cercana, nada robótica',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'es-ES',
            voice,
          },
        ],
      },
      store: false,
    });

    const data = interaction.output_audio?.data;
    if (!data) {
      throw new Error('EMPTY_AUDIO_RESPONSE');
    }
    const wavBuffer = Buffer.from(data, 'base64');
    if (ttsCache.size >= MAX_CACHE_ITEMS) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(key, wavBuffer);
    return wavBuffer;
  })();

  inflight.set(key, job);
  try {
    return await job;
  } finally {
    inflight.delete(key);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/tts', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText || rawText.length > 400) {
      res.status(400).json({ error: 'Invalid text parameter' });
      return;
    }
    const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice.trim() : 'Aoede';
    const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Aoede';

    if (!audioAi) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured' });
      return;
    }

    try {
      const wavBuffer = await synthesizeSpanishSpeech(rawText, voice);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).send(wavBuffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TTS generation failed';
      console.error('[TTS]', message);
      res.status(502).json({ error: 'No se pudo generar la voz de narración.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
