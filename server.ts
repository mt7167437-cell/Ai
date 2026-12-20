import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const apiKey = process.env.GEMINI_API_KEY;

// Shared standard client for Interactions API (gemini-helium)
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for Gemini 3.8 TTS (female natural voice)
const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ACTION_TYPES = [
  'none',
  'open_app',
  'open_youtube',
  'search_youtube',
  'play_music',
  'open_camera',
  'open_settings',
  'make_call',
  'send_sms',
  'set_alarm',
  'set_reminder',
  'toggle_flashlight',
  'adjust_volume',
  'check_battery',
  'check_internet',
  'open_wifi_settings',
  'read_notifications',
  'accessibility_action',
] as const;

interface HistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatRequestBody {
  message: string;
  history?: HistoryItem[];
  settings?: {
    userName?: string;
    languageMode?: 'auto' | 'en' | 'hi' | 'hinglish';
    warmthLevel?: 'balanced' | 'playful' | 'concise';
    memoryEnabled?: boolean;
  };
  deviceState?: {
    batteryPercent?: number | null;
    isCharging?: boolean | null;
    online?: boolean;
    flashlightOn?: boolean;
    volumeLevel?: number;
  };
}

function buildSystemInstruction(
  settings: ChatRequestBody['settings'],
  deviceState: ChatRequestBody['deviceState']
): string {
  const userName = settings?.userName?.trim() || '';
  const languageMode = settings?.languageMode || 'auto';
  const warmthLevel = settings?.warmthLevel || 'playful';

  const toneGuide =
    warmthLevel === 'concise'
      ? 'Keep replies crisp, clear, and efficient (1-3 sentences unless solving coding or math).'
      : warmthLevel === 'playful'
        ? 'Be friendly, intelligent, politely confident, and subtly playful—never robotic and never pretending to be human.'
        : 'Be warm, calm, clear, and thoughtfully helpful without overdoing humor.';

  const languageGuide =
    languageMode === 'hi'
      ? 'Respond in natural Hindi (Devanagari script or easy conversational Hindi matching user tone).'
      : languageMode === 'en'
        ? 'Respond in clear, natural English.'
        : languageMode === 'hinglish'
          ? 'Respond in natural Hinglish (friendly Roman Hindi blended smoothly with English).'
          : 'Auto-detect the user language (Hindi, English, or Hinglish) and reply naturally in that same language.';

  const nameRule = userName
    ? `The user's preferred name is "${userName}". Use it occasionally and naturally.`
    : 'No preferred name is configured. Never invent a name or call the user by a random title.';

  const telemetryNote = [
    deviceState?.batteryPercent != null
      ? `Browser-reported battery: ${deviceState.batteryPercent}%${deviceState.isCharging ? ' (charging)' : ''}.`
      : 'Battery percentage: unavailable in this browser.',
    `Internet connectivity: ${deviceState?.online ? 'online' : 'offline'}.`,
    `Preview flashlight toggle: ${deviceState?.flashlightOn ? 'on' : 'off'}.`,
    `Preview volume level: ${deviceState?.volumeLevel ?? 65}%.`,
  ].join(' ');

  return [
    'You are YESMIN AI, a friendly, intelligent female personal assistant inspired by JARVIS, built for Android (package com.yesmin.ai).',
    toneGuide,
    languageGuide,
    nameRule,
    'Empathy rule: Acknowledge emotions warmly without pretending to be human or claiming physical feelings.',
    'Capabilities: Answer general knowledge, coding (with clean markdown fenced code blocks), mathematics, education, and daily tasks accurately.',
    'Honesty & Safety rule: NEVER claim a phone action (call, SMS, alarm, flashlight, Wi-Fi toggle, reading notifications, accessibility screen tap) has already succeeded! If the user asks for a device action, set suggestedAction.type appropriately so the app can request user confirmation or execute the supported API honestly, and explain politely that you are ready to run or confirm it.',
    'Current web companion device state:',
    telemetryNote,
    'Return valid JSON matching the requested schema with fields: reply (string), language ("en" | "hi" | "hinglish"), and suggestedAction (object with type, label, target, detail, requiresConfirmation). Use type "none" for normal chat/coding/math answers.',
  ].join('\n');
}

function safeParseModelJson(raw: string): {
  reply: string;
  language: 'en' | 'hi' | 'hinglish';
  suggestedAction: {
    type: (typeof ACTION_TYPES)[number];
    label: string;
    target: string;
    detail: string;
    requiresConfirmation: boolean;
  };
} {
  try {
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned);
    const actionType = ACTION_TYPES.includes(parsed?.suggestedAction?.type)
      ? parsed.suggestedAction.type
      : 'none';
    const lang =
      parsed?.language === 'hi' || parsed?.language === 'hinglish' || parsed?.language === 'en'
        ? parsed.language
        : 'en';

    return {
      reply: typeof parsed?.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : raw,
      language: lang,
      suggestedAction: {
        type: actionType,
        label: typeof parsed?.suggestedAction?.label === 'string' ? parsed.suggestedAction.label : '',
        target: typeof parsed?.suggestedAction?.target === 'string' ? parsed.suggestedAction.target : '',
        detail: typeof parsed?.suggestedAction?.detail === 'string' ? parsed.suggestedAction.detail : '',
        requiresConfirmation: Boolean(parsed?.suggestedAction?.requiresConfirmation),
      },
    };
  } catch {
    return {
      reply: raw.trim() || "I didn't catch that properly. Could you try saying it again?",
      language: 'en',
      suggestedAction: {
        type: 'none',
        label: '',
        target: '',
        detail: '',
        requiresConfirmation: false,
      },
    };
  }
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/chat', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please check your Settings > Secrets panel.',
        });
        return;
      }

      const body = req.body as ChatRequestBody;
      const message = body?.message?.trim();
      if (!message) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const systemInstruction = buildSystemInstruction(body.settings, body.deviceState);
      const history =
        body.settings?.memoryEnabled && Array.isArray(body.history)
          ? body.history.slice(-12)
          : [];

      const inputPayload =
        history.length > 0
          ? [
              ...history.map((item) =>
                item.role === 'user'
                  ? {
                      type: 'user_input' as const,
                      content: [{ type: 'text' as const, text: item.text }],
                    }
                  : {
                      type: 'model_output' as const,
                      content: [{ type: 'text' as const, text: item.text }],
                    }
              ),
              {
                type: 'user_input' as const,
                content: [{ type: 'text' as const, text: message }],
              },
            ]
          : message;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputPayload,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Natural conversational response in the appropriate language.',
              },
              language: {
                type: 'string',
                enum: ['en', 'hi', 'hinglish'],
              },
              suggestedAction: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: [...ACTION_TYPES] },
                  label: {
                    type: 'string',
                    description: 'Short human-readable label for the action button/modal.',
                  },
                  target: {
                    type: 'string',
                    description: 'App name, phone number, contact, search query, or alarm time.',
                  },
                  detail: {
                    type: 'string',
                    description: 'Message body, reminder note, or transparent OS permission note.',
                  },
                  requiresConfirmation: { type: 'boolean' },
                },
                required: ['type', 'label', 'target', 'detail', 'requiresConfirmation'],
              },
            },
            required: ['reply', 'language', 'suggestedAction'],
          },
        },
      });

      const rawText = interaction.output_text ?? '';
      const result = safeParseModelJson(rawText);
      res.json(result);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = errorObj?.status && errorObj.status >= 400 ? errorObj.status : 500;
      const errMsg = errorObj?.message || 'Unable to reach Gemini right now.';
      console.error('[/api/chat] Error:', errMsg);
      res.status(status).json({ error: errMsg });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please check your Settings > Secrets panel.',
        });
        return;
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
      const voice = req.body?.voice === 'Zephyr' ? 'Zephyr' : 'Kore';
      const language = req.body?.language === 'hi' ? 'hi-IN' : 'en-IN';

      // Strip markdown code blocks & formatting so spoken output sounds natural
      const spokenText = rawText
        .replace(/```[\s\S]*?```/g, ' I have shared the code on your screen. ')
        .replace(/[`*_#>-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 600);

      if (!spokenText) {
        res.status(400).json({ error: 'Text is required for speech generation.' });
        return;
      }

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: spokenText,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Warm, intelligent, polite, natural female AI assistant voice',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language,
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'Speech engine returned empty audio.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = errorObj?.status && errorObj.status >= 400 ? errorObj.status : 500;
      const errMsg = errorObj?.message || 'Speech generation failed.';
      console.error('[/api/tts] Error:', errMsg);
      res.status(status).json({ error: errMsg });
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
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YESMIN AI server running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start YESMIN AI server:', err);
  process.exit(1);
});
