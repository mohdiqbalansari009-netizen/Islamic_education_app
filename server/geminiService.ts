import {
  type GenerateContentParameters,
  type GenerateContentResponse,
  GoogleGenAI,
} from '@google/genai';

export const GEMINI_MODEL_NAME = 'gemini-4-hydrogen';
export const GEMINI_FALLBACK_MODEL_NAME = 'gemini-3.5-flash-lite';
export const GEMINI_TTS_MODEL_NAME = 'gemini-3.8-flash-lite-tts';
export const GEMINI_TTS_FALLBACK_MODEL_NAME = 'gemini-3.8-flash-tts';

// Brief cooldown when primary model hits a daily 429 quota limit so follow-up
// requests go straight to the free-tier fallback model without extra latency.
let primaryQuotaExhaustedUntil = 0;

// Module-scope TTS client using v1beta (required for speechMetadata & speechConfig in @google/genai >= 3.0)
let cachedTtsAi: GoogleGenAI | null = null;
let cachedTtsApiKey = '';

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

export function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function getGeminiTtsClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) {
    return null;
  }
  const key = process.env.GEMINI_API_KEY!.trim();
  if (!cachedTtsAi || cachedTtsApiKey !== key) {
    cachedTtsApiKey = key;
    cachedTtsAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}


function isTransientGeminiError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('internal') ||
    msg.includes('500') ||
    msg.includes('econnreset')
  );
}

export function isQuotaExceededError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    msg.includes('resource_exhausted') ||
    msg.includes('429') ||
    msg.includes('quota')
  );
}

async function generateWithSingleModelRetry(
  ai: GoogleGenAI,
  params: GenerateContentParameters
): Promise<GenerateContentResponse> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientGeminiError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

/**
 * Calls ai.models.generateContent with:
 * 1. A graceful backoff retry on transient upstream 503/500 spikes.
 * 2. Automatic fallback from gemini-4-hydrogen to gemini-3.5-flash-lite if the
 *    primary model hits a 429 RESOURCE_EXHAUSTED quota limit.
 */
export async function generateWithRetry(
  ai: GoogleGenAI,
  params: GenerateContentParameters
): Promise<GenerateContentResponse> {
  const isPrimaryModel = params.model === GEMINI_MODEL_NAME;

  if (isPrimaryModel && Date.now() < primaryQuotaExhaustedUntil) {
    return generateWithSingleModelRetry(ai, {
      ...params,
      model: GEMINI_FALLBACK_MODEL_NAME,
    });
  }

  try {
    return await generateWithSingleModelRetry(ai, params);
  } catch (err) {
    if (isPrimaryModel && (isQuotaExceededError(err) || isTransientGeminiError(err))) {
      if (isQuotaExceededError(err)) {
        primaryQuotaExhaustedUntil = Date.now() + 10 * 60 * 1000;
      }
      console.warn(
        `Gemini primary model (${GEMINI_MODEL_NAME}) returned temporary error; retrying with ${GEMINI_FALLBACK_MODEL_NAME}.`
      );
      return generateWithSingleModelRetry(ai, {
        ...params,
        model: GEMINI_FALLBACK_MODEL_NAME,
      });
    }
    throw err;
  }
}

/**
 * Safely parses JSON returned by Gemini, stripping accidental markdown code fences
 * and throwing a clean, descriptive error if parsing fails.
 */
export function parseModelJson<T>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('AI returned an empty response. Please try again.');
  }

  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt to extract first top-level JSON object if surrounded by extra text
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        // fall through
      }
    }
    throw new Error('AI returned an invalid JSON structure. Please try again.');
  }
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('401')) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected (401/403). Please verify GEMINI_API_KEY in Settings > Secrets or your Vercel Environment Variables.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Gemini API free-tier quota limit reached (429). Please retry shortly, or select a billing-enabled API key in Settings > Secrets for higher limits.',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      message:
        'Gemini AI is temporarily experiencing high demand (503). Please retry in a few seconds.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'Configured Gemini AI model is temporarily unavailable. Please try again shortly.',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Unexpected error while generating AI content. Please try again.',
  };
}

export function logGeminiHandlerError(handlerName: string, err: unknown): void {
  const formatted = formatGeminiError(err);
  if (formatted.status === 429 || formatted.status === 503 || formatted.status === 403) {
    console.warn(`${handlerName} upstream status ${formatted.status}: ${formatted.message}`);
    return;
  }
  console.error(`Error in ${handlerName}:`, err);
}
