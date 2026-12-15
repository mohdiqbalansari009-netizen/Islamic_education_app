import {
  type GenerateContentParameters,
  type GenerateContentResponse,
  GoogleGenAI,
} from '@google/genai';

// Verified live against the active GEMINI_API_KEY:
// - gemini-3.5-flash-lite: healthy live quota (~750ms)
// - gemini-3.1-flash-lite: healthy live quota (~980ms)
// - gemini-4-hydrogen: 20 RPD free-tier cap (kept in fallback chain with per-model 429 cooldown)
export const GEMINI_MODEL_NAME = 'gemini-3.5-flash-lite';
export const GEMINI_FALLBACK_MODEL_NAME = 'gemini-3.1-flash-lite';
export const GEMINI_TEXT_MODEL_CHAIN: readonly string[] = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
];

// Verified live against the active GEMINI_API_KEY:
// - gemini-3.8-flash-tts: healthy live quota (~2.1s)
// - gemini-3.8-flash-lite-tts: 10 RPD free-tier cap (fallback with per-model 429 cooldown)
export const GEMINI_TTS_MODEL_NAME = 'gemini-3.8-flash-tts';
export const GEMINI_TTS_FALLBACK_MODEL_NAME = 'gemini-3.8-flash-lite-tts';

// Per-model 429 quota cooldown cache so exhausted models are skipped cleanly
// without wasting latency on repeated 429 round-trips.
const modelQuotaCooldownUntil = new Map<string, number>();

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

export function isTransientGeminiError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('internal') ||
    msg.includes('500') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout')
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

function isModelNotFoundError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return msg.includes('not_found') || msg.includes('404') || msg.includes('is no longer available');
}

function parseRetryDelayMs(err: unknown): number | null {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const retrySecMatch = raw.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (retrySecMatch) {
    const secs = Number(retrySecMatch[1]);
    if (Number.isFinite(secs) && secs > 0) {
      return secs * 1000;
    }
  }
  const retryTextMatch = raw.match(/retry in\s+(\d+)h(\d+)m/i);
  if (retryTextMatch) {
    const hours = Number(retryTextMatch[1]);
    const mins = Number(retryTextMatch[2]);
    if (Number.isFinite(hours) && Number.isFinite(mins)) {
      return (hours * 3600 + mins * 60) * 1000;
    }
  }
  return null;
}

export function isModelInQuotaCooldown(model: string): boolean {
  const until = modelQuotaCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    modelQuotaCooldownUntil.delete(model);
    return false;
  }
  return true;
}

export function markModelQuotaExhausted(model: string, err?: unknown): void {
  const parsedMs = err ? parseRetryDelayMs(err) : null;
  // Clamp between 5 minutes and 60 minutes in-process so recovery stays responsive
  const cooldownMs = parsedMs
    ? Math.max(5 * 60 * 1000, Math.min(60 * 60 * 1000, parsedMs))
    : 15 * 60 * 1000;
  modelQuotaCooldownUntil.set(model, Date.now() + cooldownMs);
}

export function markModelTransientBackoff(model: string, durationMs = 2 * 60 * 1000): void {
  const existing = modelQuotaCooldownUntil.get(model) ?? 0;
  const until = Date.now() + durationMs;
  if (until > existing) {
    modelQuotaCooldownUntil.set(model, until);
  }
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
        await new Promise((resolve) => setTimeout(resolve, 750));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

/**
 * Calls ai.models.generateContent across verified available models with:
 * 1. Per-model 429 quota cooldown & short 503/500 transient backoff so overloaded or exhausted models are skipped cleanly.
 * 2. Transient 503/500 retry with backoff on the active model.
 * 3. Automatic cascade across GEMINI_TEXT_MODEL_CHAIN when a model hits 429, 503, or 404.
 * If all models fail, rethrows the real error so callers return an honest HTTP error.
 */
export async function generateWithRetry(
  ai: GoogleGenAI,
  params: GenerateContentParameters
): Promise<GenerateContentResponse> {
  const requestedModel = typeof params.model === 'string' && params.model ? params.model : GEMINI_MODEL_NAME;
  const fullOrder = Array.from(new Set([requestedModel, ...GEMINI_TEXT_MODEL_CHAIN]));

  const readyModels = fullOrder.filter((m) => !isModelInQuotaCooldown(m));
  const candidateModels =
    readyModels.length > 0
      ? readyModels
      : [...fullOrder].sort(
          (a, b) => (modelQuotaCooldownUntil.get(a) ?? 0) - (modelQuotaCooldownUntil.get(b) ?? 0)
        );

  let lastError: unknown;
  for (let idx = 0; idx < candidateModels.length; idx++) {
    const model = candidateModels[idx];
    try {
      return await generateWithSingleModelRetry(ai, {
        ...params,
        model,
      });
    } catch (err) {
      lastError = err;
      const quotaHit = isQuotaExceededError(err);
      const transientHit = isTransientGeminiError(err);
      const notFoundHit = isModelNotFoundError(err);

      if (quotaHit) {
        markModelQuotaExhausted(model, err);
      } else if (transientHit) {
        markModelTransientBackoff(model);
      }

      const hasNextModel = idx < candidateModels.length - 1;
      if (hasNextModel && (quotaHit || transientHit || notFoundHit)) {
        const nextModel = candidateModels[idx + 1];
        console.info(
          `Gemini model failover: ${model} (${quotaHit ? '429 quota' : transientHit ? '503/500 transient' : '404 unavailable'}) -> ${nextModel}`
        );
        continue;
      }

      throw err;
    }
  }

  throw lastError;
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

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('403') ||
    lower.includes('401')
  ) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected (HTTP 401/403). Please verify GEMINI_API_KEY in Settings > Secrets or your deployment Environment Variables.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    const retryMs = parseRetryDelayMs(err);
    const retryHint = retryMs
      ? retryMs >= 3600_000
        ? ` Estimated reset: ~${Math.round(retryMs / 3600_000)}h.`
        : ` Retry in ~${Math.max(1, Math.ceil(retryMs / 60_000))} min.`
      : '';
    return {
      status: 429,
      message: `Gemini API quota limit reached (HTTP 429 RESOURCE_EXHAUSTED).${retryHint} Please wait for quota reset or attach a billing-enabled GEMINI_API_KEY in Settings > Secrets.`,
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      message:
        'Gemini AI servers are temporarily overloaded (HTTP 503 UNAVAILABLE) across all available models. Please wait a few seconds and retry.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404') || lower.includes('is no longer available')) {
    return {
      status: 502,
      message:
        'Configured Gemini AI model was not found or is unavailable for this API key (HTTP 404/502).',
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Unexpected server error while generating AI content. Please try again.',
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
