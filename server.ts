import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_VOICES = new Set(['Puck', 'Kore', 'Zephyr', 'Aoede', 'Charon', 'Fenrir']);
const MAX_CACHE_ITEMS = 60;
const ttsCache = new Map<string, Buffer>();
const inflight = new Map<string, Promise<Buffer>>();
const TTS_CACHE_DIR = path.join(__dirname, '.tts-cache');
let tts38CooldownUntil = 0;

try {
  fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
} catch {
  // Ignore if read-only; in-memory cache still works
}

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

const fallbackTtsAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        retryOptions: { attempts: 1 },
      },
    })
  : null;

function pcm16ToWav(pcm: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function cachePathFor(key: string): string {
  const hash = crypto.createHash('sha256').update(key).digest('hex');
  return path.join(TTS_CACHE_DIR, `${hash}.wav`);
}

async function synthesizeWithGemini38(text: string, voice: string): Promise<Buffer> {
  if (!audioAi) throw new Error('MISSING_API_KEY');
  const interaction = await audioAi.interactions.create(
    {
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
    },
    {
      retries: { strategy: 'none' },
      timeout_ms: 8000,
    },
  );

  const data = interaction.output_audio?.data;
  if (!data) {
    throw new Error('EMPTY_AUDIO_RESPONSE');
  }
  return Buffer.from(data, 'base64');
}

async function synthesizeWithGemini25(text: string, voice: string): Promise<Buffer> {
  if (!fallbackTtsAi) throw new Error('MISSING_API_KEY');
  const response = await fallbackTtsAi.models.generateContent({
    model: 'gemini-2.5-flash-preview-tts',
    contents: [
      {
        parts: [
          {
            text: `Lee en español de España con tono humano, cálido, animado y natural de narrador de videojuegos de aventuras (sin sonar robótico): ${text}`,
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: voice,
          },
        },
      },
    },
  });

  const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inlineData?.data) {
    throw new Error('EMPTY_25_AUDIO_RESPONSE');
  }
  const raw = Buffer.from(inlineData.data, 'base64');
  if (raw.length >= 4 && raw.subarray(0, 4).toString('ascii') === 'RIFF') {
    return raw;
  }
  const rateMatch = /rate=(\d+)/i.exec(inlineData.mimeType || '');
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  return pcm16ToWav(raw, sampleRate, 1);
}

async function synthesizeSpanishSpeech(text: string, voice: string): Promise<Buffer> {
  if (!audioAi && !fallbackTtsAi) {
    throw new Error('MISSING_API_KEY');
  }
  const key = `${voice}:${text}`;
  const cached = ttsCache.get(key);
  if (cached) {
    return cached;
  }
  const diskFile = cachePathFor(key);
  try {
    if (fs.existsSync(diskFile)) {
      const diskBuf = fs.readFileSync(diskFile);
      if (diskBuf.length > 44) {
        ttsCache.set(key, diskBuf);
        return diskBuf;
      }
    }
  } catch {
    // Ignore disk read error and regenerate
  }

  const existing = inflight.get(key);
  if (existing) {
    return existing;
  }

  const job = (async () => {
    let wavBuffer: Buffer | null = null;
    if (Date.now() >= tts38CooldownUntil) {
      try {
        wavBuffer = await synthesizeWithGemini38(text, voice);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/429|rate limit|too_many_requests/i.test(msg)) {
          tts38CooldownUntil = Date.now() + 15 * 60 * 1000;
        }
        console.warn('[TTS 3.8 fallback]', msg);
      }
    }

    if (!wavBuffer) {
      wavBuffer = await synthesizeWithGemini25(text, voice);
    }

    if (ttsCache.size >= MAX_CACHE_ITEMS) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(key, wavBuffer);
    try {
      fs.writeFileSync(diskFile, wavBuffer);
    } catch {
      // Ignore disk write failure
    }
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

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
