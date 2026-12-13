import { UILanguage } from '../types';

export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

export interface ApiFailure {
  ok: false;
  status: number;
  error: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

/**
 * Safely calls a backend JSON API endpoint.
 * Never attempts to blindly parse HTML or plain-text error pages as JSON.
 */
export async function postApiJson<T>(
  endpoint: string,
  payload: Record<string, unknown>,
  uiLang: UILanguage = 'en'
): Promise<ApiResponse<T>> {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    const rawText = await res.text();

    let parsed: unknown = null;
    const looksLikeJson =
      contentType.toLowerCase().includes('application/json') ||
      rawText.trim().startsWith('{') ||
      rawText.trim().startsWith('[');

    if (looksLikeJson && rawText.trim().length > 0) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      const serverError =
        parsed &&
        typeof parsed === 'object' &&
        'error' in parsed &&
        typeof (parsed as { error?: unknown }).error === 'string'
          ? (parsed as { error: string }).error
          : null;

      if (serverError) {
        return { ok: false, status: res.status, error: serverError };
      }

      if (res.status === 404) {
        return {
          ok: false,
          status: 404,
          error:
            uiLang === 'hi'
              ? `API एंडपॉइंट (${endpoint}) नहीं मिला (404)। कृपया Vercel प्रोजेक्ट को पुनः डिप्लॉय करें।`
              : `API endpoint (${endpoint}) was not found (404). Please redeploy the project so the /api serverless functions are active.`,
        };
      }

      if (res.status === 429) {
        return {
          ok: false,
          status: 429,
          error:
            uiLang === 'hi'
              ? 'अनुरोध सीमा पूरी हो गई (429)। कृपया कुछ सेकंड बाद पुनः प्रयास करें।'
              : 'API rate limit reached (429). Please wait a few seconds and try again.',
        };
      }

      if (res.status >= 500) {
        return {
          ok: false,
          status: res.status,
          error:
            uiLang === 'hi'
              ? `सर्वर त्रुटि (${res.status})। कृपया थोड़ी देर बाद पुनः प्रयास करें।`
              : `Server error (${res.status}). Please try again in a moment.`,
        };
      }

      return {
        ok: false,
        status: res.status,
        error:
          uiLang === 'hi'
            ? `अनुरोध विफल रहा (HTTP ${res.status})।`
            : `Request failed with HTTP ${res.status}.`,
      };
    }

    if (!parsed || typeof parsed !== 'object') {
      return {
        ok: false,
        status: res.status,
        error:
          uiLang === 'hi'
            ? 'सर्वर से मान्य JSON उत्तर प्राप्त नहीं हुआ। कृपया पुनः प्रयास करें।'
            : 'The server returned a non-JSON response instead of JSON. Please verify your API deployment and try again.',
      };
    }

    return { ok: true, data: parsed as T };
  } catch {
    return {
      ok: false,
      status: 0,
      error:
        uiLang === 'hi'
          ? 'नेटवर्क त्रुटि। कृपया अपना इंटरनेट कनेक्शन जाँचें और पुनः प्रयास करें।'
          : 'Network error. Please check your internet connection and try again.',
    };
  }
}
