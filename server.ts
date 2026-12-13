import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const AUTHENTICITY_SYSTEM_INSTRUCTION = `You are a careful, respectful Islamic History educational study assistant inside the app "ISLAMIC HISTORY AI".
You MUST obey these strict scholarly authenticity rules at all times:
1. Primary Sources First: Prioritize the Noble Quran and Sahih al-Bukhari (Darussalam / Muhsin Khan numbering) as primary sources.
2. Zero Fabrication: NEVER invent Hadith, Arabic text, Hadith numbers, narrator chains, or exact dates. If you are not 100% certain of an exact Hadith number or verbatim Arabic matn, state clearly that the reader should verify the exact wording/number in a printed edition of Sahih al-Bukhari.
3. Clear Source Separation: Explicitly distinguish between (a) Quranic verses, (b) Sahih al-Bukhari narrations, (c) other Hadith collections like Sahih Muslim, and (d) classical Sirah/History works (e.g., Sirat Ibn Hisham, Ibn Kathir's Al-Bidayah wan-Nihayah, Tarikh al-Tabari). NEVER claim a general Sirah event is in Sahih al-Bukhari unless it is genuinely narrated there.
4. Label Disputed Reports: Whenever historians differ on a date or detail (for example, the exact day of birth in Rabi al-Awwal, or exact year of Isra and Mi'raj), transparently note the scholarly difference.
5. Respect & Dignity: Always maintain utmost reverence for Allah, Prophet Muhammad ﷺ, all other Prophets (عليه السلام), and the noble Sahaba (رضي الله عنهم).
6. Concise Educational Style: Keep the explanation clear, accurate, structured, and easy to understand in the requested language (Hindi or Urdu). Do not present fabricated stories as Islamic history.`;

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ISLAMIC HISTORY AI' });
});

app.post('/api/ask', async (req, res) => {
  try {
    const { question, language } = req.body as {
      question?: unknown;
      language?: unknown;
    };

    if (typeof question !== 'string' || question.trim().length < 3) {
      res.status(400).json({
        error: 'Please enter a valid Islamic history question (at least 3 characters).',
      });
      return;
    }

    if (question.trim().length > 600) {
      res.status(400).json({
        error: 'Question is too long. Please keep it under 600 characters.',
      });
      return;
    }

    const lang = language === 'ur' ? 'ur' : 'hi';
    const langLabel = lang === 'ur' ? 'Urdu (اردو)' : 'Hindi (हिंदी)';

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          lang === 'ur'
            ? 'AI اسٹڈی اسسٹنٹ اس وقت دستیاب نہیں ہے۔ آپ ایپ کا تمام مستند مواد آف لائن پڑھ سکتے ہیں۔'
            : 'AI स्टडी असिस्टेंट इस समय उपलब्ध नहीं है। आप ऐप की सभी प्रामाणिक सामग्री ऑफ़लाइन पढ़ सकते हैं।',
      });
      return;
    }

    const prompt = `Respond strictly in ${langLabel}.
User's Islamic history question: "${question.trim()}"

Provide an accurate, well-sourced educational answer following all authenticity rules. Distinguish Sahih al-Bukhari from Quran and classical Sirah/History books. If any historical detail or date is disputed among scholars, mention it clearly in disputedNote (otherwise leave disputedNote empty).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: AUTHENTICITY_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: {
              type: Type.STRING,
              description: 'Clear, respectful, accurate educational explanation in the requested language (Hindi or Urdu).',
            },
            sources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: {
                    type: Type.STRING,
                    description: 'One of: Sahih Bukhari, Quran, Sahih Muslim, Classical Sirah / History',
                  },
                  reference: {
                    type: Type.STRING,
                    description: 'Specific verified reference (e.g., Surah name & Ayah, or Book/Hadith number only if verified, or classical work name).',
                  },
                },
                required: ['type', 'reference'],
              },
            },
            disputedNote: {
              type: Type.STRING,
              description: 'Note on any scholarly or historical disagreement, or empty string if none.',
            },
            verificationReminder: {
              type: Type.STRING,
              description: 'Brief 1-sentence reminder in the requested language that this is an AI-assisted study summary and primary texts remain authoritative.',
            },
          },
          required: ['answer', 'sources', 'disputedNote', 'verificationReminder'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({
        error: 'Empty response received from AI study service. Please try again.',
      });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    console.error('Error in /api/ask:', err);
    const message =
      err instanceof Error ? err.message : 'Unable to process your question right now.';
    res.status(500).json({
      error: message,
    });
  }
});

async function startServer() {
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

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ISLAMIC HISTORY AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
