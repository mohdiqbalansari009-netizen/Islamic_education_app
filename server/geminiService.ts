import { GenerateContentParameters, GenerateContentResponse, GoogleGenAI } from '@google/genai';

export const GEMINI_MODEL_NAME = 'gemini-4-hydrogen';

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

/**
 * Calls ai.models.generateContent with a single graceful backoff retry on transient
 * upstream 503/500 spikes to improve reliability without exceeding serverless timeouts.
 */
export async function generateWithRetry(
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
        'Gemini API key was rejected (401/403). Please verify GEMINI_API_KEY in your server or Vercel Environment Variables.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Gemini AI rate limit reached (429). Please wait a moment and try again, or check your Gemini API quota.',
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
