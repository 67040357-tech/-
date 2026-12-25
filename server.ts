import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface WordClue {
  word: string;
  partOfSpeech: string;
  phonetic: string;
  definitionEn: string;
  definitionTh: string;
  exampleBlank: string;
  exampleFull: string;
}

interface VectorShape {
  type: 'circle' | 'ellipse' | 'rect' | 'line' | 'polygon' | 'polyline';
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  rotate?: number;
  cx?: number;
  cy?: number;
  r?: number;
  rx?: number;
  ry?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: string;
  strokeLinecap?: 'round' | 'butt' | 'square';
  strokeLinejoin?: 'round' | 'miter' | 'bevel';
}

interface VectorIllustration {
  word: string;
  background: string;
  palette: string[];
  caption: string;
  shapes: VectorShape[];
}

const clueCache = new Map<string, WordClue>();
const illustrationCache = new Map<string, VectorIllustration>();

function isValidHex(color: unknown): color is string {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim());
}

function clampNum(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(min, Math.min(max, Math.round(val * 10) / 10));
}

function sanitizePoints(pts: unknown): string | undefined {
  if (typeof pts !== 'string') return undefined;
  const pairs = pts
    .trim()
    .split(/[\s]+/)
    .map((pair) => pair.split(',').map(Number))
    .filter((nums) => nums.length === 2 && Number.isFinite(nums[0]) && Number.isFinite(nums[1]));
  if (pairs.length < 2 || pairs.length > 24) return undefined;
  return pairs
    .map(([x, y]) => `${Math.max(-20, Math.min(420, x))},${Math.max(-20, Math.min(320, y))}`)
    .join(' ');
}

function sanitizeColor(val: unknown): string | undefined {
  if (val === 'none') return 'none';
  if (isValidHex(val)) return val.trim();
  return undefined;
}

function sanitizeShapes(raw: unknown): VectorShape[] {
  if (!Array.isArray(raw)) return [];
  const allowedTypes = new Set(['circle', 'ellipse', 'rect', 'line', 'polygon', 'polyline']);
  const allowedCap = new Set(['round', 'butt', 'square']);
  const allowedJoin = new Set(['round', 'miter', 'bevel']);
  const out: VectorShape[] = [];

  for (const item of raw.slice(0, 28)) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    if (typeof s.type !== 'string' || !allowedTypes.has(s.type)) continue;

    const shape: VectorShape = {
      type: s.type as VectorShape['type'],
      fill: sanitizeColor(s.fill) ?? (s.type === 'line' || s.type === 'polyline' ? 'none' : '#14532D'),
      stroke: sanitizeColor(s.stroke),
      strokeWidth: clampNum(s.strokeWidth, 0, 24),
      opacity: clampNum(s.opacity, 0.08, 1),
      rotate: clampNum(s.rotate, -180, 180),
      strokeLinecap: typeof s.strokeLinecap === 'string' && allowedCap.has(s.strokeLinecap)
        ? (s.strokeLinecap as VectorShape['strokeLinecap'])
        : undefined,
      strokeLinejoin: typeof s.strokeLinejoin === 'string' && allowedJoin.has(s.strokeLinejoin)
        ? (s.strokeLinejoin as VectorShape['strokeLinejoin'])
        : undefined,
    };

    if (shape.type === 'circle') {
      const cx = clampNum(s.cx, -40, 440);
      const cy = clampNum(s.cy, -40, 340);
      const r = clampNum(s.r, 2, 220);
      if (cx === undefined || cy === undefined || r === undefined) continue;
      shape.cx = cx;
      shape.cy = cy;
      shape.r = r;
    } else if (shape.type === 'ellipse') {
      const cx = clampNum(s.cx, -40, 440);
      const cy = clampNum(s.cy, -40, 340);
      const rx = clampNum(s.rx, 2, 220);
      const ry = clampNum(s.ry, 2, 220);
      if (cx === undefined || cy === undefined || rx === undefined || ry === undefined) continue;
      shape.cx = cx;
      shape.cy = cy;
      shape.rx = rx;
      shape.ry = ry;
    } else if (shape.type === 'rect') {
      const x = clampNum(s.x, -40, 420);
      const y = clampNum(s.y, -40, 320);
      const width = clampNum(s.width, 2, 440);
      const height = clampNum(s.height, 2, 340);
      if (x === undefined || y === undefined || width === undefined || height === undefined) continue;
      shape.x = x;
      shape.y = y;
      shape.width = width;
      shape.height = height;
      const rx = clampNum(s.rx, 0, 100);
      if (rx !== undefined) shape.rx = rx;
    } else if (shape.type === 'line') {
      const x1 = clampNum(s.x1, -40, 440);
      const y1 = clampNum(s.y1, -40, 340);
      const x2 = clampNum(s.x2, -40, 440);
      const y2 = clampNum(s.y2, -40, 340);
      if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) continue;
      shape.x1 = x1;
      shape.y1 = y1;
      shape.x2 = x2;
      shape.y2 = y2;
      shape.fill = 'none';
      if (!shape.stroke || shape.stroke === 'none') shape.stroke = '#181A1B';
      if (!shape.strokeWidth) shape.strokeWidth = 3;
    } else if (shape.type === 'polygon' || shape.type === 'polyline') {
      const points = sanitizePoints(s.points);
      if (!points) continue;
      shape.points = points;
      if (shape.type === 'polyline') {
        shape.fill = 'none';
        if (!shape.stroke || shape.stroke === 'none') shape.stroke = '#181A1B';
        if (!shape.strokeWidth) shape.strokeWidth = 3;
      }
    }

    out.push(shape);
  }

  return out;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function scrubTargetWord(text: string, word: string): string {
  const re = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'gi');
  return text.replace(re, '_____');
}

function parseErrorResponse(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string };
  const msg = err?.message ?? 'Unexpected error while calling Gemini API.';
  if (err?.status === 401 || err?.status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }
  if (err?.status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'API rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: err?.status && err.status >= 400 && err.status < 600 ? err.status : 500,
    message: msg,
  };
}

app.post('/api/gemini/word-clues', async (req: Request, res: Response) => {
  try {
    const rawWord = typeof req.body?.word === 'string' ? req.body.word.trim() : '';
    const rawThai = typeof req.body?.thai === 'string' ? req.body.thai.trim() : '';
    if (!rawWord || rawWord.length > 40) {
      res.status(400).json({ error: 'Invalid vocabulary word.' });
      return;
    }

    const cacheKey = rawWord.toLowerCase();
    const cached = clueCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const prompt = [
      `Target English word: "${rawWord}"`,
      rawThai ? `Official Thai translation (DO NOT copy this directly into definitionTh!): "${rawThai}"` : '',
      '',
      'Generate clear, educational, learner-friendly clues for a fill-in-the-blank vocabulary game.',
      'Strict rules:',
      '1. definitionEn: Clear English definition of the word. NEVER include the exact target word inside definitionEn.',
      '2. definitionTh: A helpful Thai conceptual explanation describing the meaning, context, or how it is used (คำอธิบายความหมายภาษาไทย ไม่ใช่คำแปลตรงตัว). Do NOT simply repeat the exact short Thai translation word-for-word.',
      '3. partOfSpeech: Single concise label such as Verb, Noun, Adjective, Adverb, Preposition, Conjunction, or Pronoun.',
      '4. phonetic: Standard IPA transcription wrapped in slashes, e.g. /ˈæn.sər/.',
      '5. exampleFull: One natural, vivid everyday English sentence (8-14 words) using the exact target word.',
      '6. exampleBlank: The exact same sentence with the target word replaced by "_____".',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a careful bilingual English-Thai lexicographer creating fair, spoiler-free vocabulary clues for learners.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            partOfSpeech: { type: 'string' },
            phonetic: { type: 'string' },
            definitionEn: { type: 'string' },
            definitionTh: { type: 'string' },
            exampleBlank: { type: 'string' },
            exampleFull: { type: 'string' },
          },
          required: [
            'partOfSpeech',
            'phonetic',
            'definitionEn',
            'definitionTh',
            'exampleBlank',
            'exampleFull',
          ],
        },
      },
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      throw new Error('Empty response received from Gemini.');
    }

    const parsed = JSON.parse(text) as Partial<WordClue>;
    const clue: WordClue = {
      word: rawWord,
      partOfSpeech: String(parsed.partOfSpeech ?? 'Word').slice(0, 32),
      phonetic: String(parsed.phonetic ?? '').slice(0, 48),
      definitionEn: scrubTargetWord(String(parsed.definitionEn ?? ''), rawWord).trim(),
      definitionTh: String(parsed.definitionTh ?? '').trim(),
      exampleBlank: scrubTargetWord(String(parsed.exampleBlank ?? ''), rawWord).trim(),
      exampleFull: String(parsed.exampleFull ?? '').trim(),
    };

    if (!clue.definitionEn || !clue.definitionTh) {
      throw new Error('Incomplete clue data generated by Gemini.');
    }

    clueCache.set(cacheKey, clue);
    res.json(clue);
  } catch (error) {
    const { status, message } = parseErrorResponse(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/gemini/word-illustration', async (req: Request, res: Response) => {
  try {
    const rawWord = typeof req.body?.word === 'string' ? req.body.word.trim() : '';
    const rawThai = typeof req.body?.thai === 'string' ? req.body.thai.trim() : '';
    const rawDef = typeof req.body?.definitionEn === 'string' ? req.body.definitionEn.trim() : '';

    if (!rawWord || rawWord.length > 40) {
      res.status(400).json({ error: 'Invalid vocabulary word.' });
      return;
    }

    const cacheKey = rawWord.toLowerCase();
    const cached = illustrationCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const prompt = [
      `Design a tasteful, immediately recognizable mid-century minimalist editorial vector illustration for the English word: "${rawWord}"`,
      rawThai ? `Thai meaning: "${rawThai}"` : '',
      rawDef ? `Meaning: "${rawDef}"` : '',
      '',
      'Canvas dimensions: width 400, height 300 (viewBox="0 0 400 300").',
      'Compose a layered, iconic flat geometric poster illustration (like Penguin Books / New Yorker spot art / Bauhaus poster) with 12 to 24 clean geometric shapes.',
      'Color style: muted archival paper background (e.g. #EDF0EB, #E8EEF0, #F2EDE4, #E7ECE8, or #1D2624 for night/space concepts) plus 3-4 refined harmonious editorial colors (deep forest green #14532D, slate #334155, warm ochre #C88A2B, muted terracotta #A64B3C, soft sage #7A9A84, pale sky #6B94A8, charcoal #181A1B, ivory #FAF9F5).',
      'Rules:',
      '- Every hex color MUST be 6-digit "#RRGGBB" format (or "none" for stroke-only).',
      '- Only use shape types: "circle", "ellipse", "rect", "line", "polygon", "polyline".',
      '- Center the main subject nicely inside x: 60..340, y: 40..260 with breathing room.',
      '- Do NOT draw text or letters.',
      '- Provide a poetic 2-4 word visual caption describing the artwork scene.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are an editorial book illustrator crafting recognizable, charming minimalist vector compositions out of clean geometric primitives on a 400x300 canvas.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            background: { type: 'string', description: '6-digit hex color like #EDF0EB' },
            palette: { type: 'array', items: { type: 'string' } },
            caption: { type: 'string' },
            shapes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    enum: ['circle', 'ellipse', 'rect', 'line', 'polygon', 'polyline'],
                  },
                  fill: { type: 'string' },
                  stroke: { type: 'string' },
                  strokeWidth: { type: 'number' },
                  opacity: { type: 'number' },
                  rotate: { type: 'number' },
                  cx: { type: 'number' },
                  cy: { type: 'number' },
                  r: { type: 'number' },
                  rx: { type: 'number' },
                  ry: { type: 'number' },
                  x: { type: 'number' },
                  y: { type: 'number' },
                  width: { type: 'number' },
                  height: { type: 'number' },
                  x1: { type: 'number' },
                  y1: { type: 'number' },
                  x2: { type: 'number' },
                  y2: { type: 'number' },
                  points: { type: 'string', description: 'Space-separated x,y pairs like "100,200 150,120 200,200"' },
                  strokeLinecap: { type: 'string', enum: ['round', 'butt', 'square'] },
                  strokeLinejoin: { type: 'string', enum: ['round', 'miter', 'bevel'] },
                },
                required: ['type'],
              },
            },
          },
          required: ['background', 'palette', 'caption', 'shapes'],
        },
      },
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      throw new Error('Empty illustration response received from Gemini.');
    }

    const parsed = JSON.parse(text) as Record<string, unknown>;
    const shapes = sanitizeShapes(parsed.shapes);
    if (shapes.length === 0) {
      throw new Error('No valid illustration geometry returned.');
    }

    const background = isValidHex(parsed.background) ? parsed.background.trim() : '#ECEFE9';
    const palette = Array.isArray(parsed.palette)
      ? parsed.palette.filter(isValidHex).slice(0, 5)
      : ['#14532D', '#334155', '#C88A2B'];
    const caption =
      typeof parsed.caption === 'string' && parsed.caption.trim().length > 0
        ? parsed.caption.trim().slice(0, 64)
        : rawWord;

    const illustration: VectorIllustration = {
      word: rawWord,
      background,
      palette,
      caption,
      shapes,
    };

    illustrationCache.set(cacheKey, illustration);
    res.json(illustration);
  } catch (error) {
    const { status, message } = parseErrorResponse(error);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`The Gemini Word Challenge server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
