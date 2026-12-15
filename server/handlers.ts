import { Type } from '@google/genai';
import {
  formatGeminiError,
  GEMINI_MODEL_NAME,
  GEMINI_TEXT_MODEL_CHAIN,
  GEMINI_TTS_FALLBACK_MODEL_NAME,
  GEMINI_TTS_MODEL_NAME,
  generateWithRetry,
  getGeminiClient,
  isGeminiConfigured,
  logGeminiHandlerError,
  parseModelJson,
} from './geminiService.ts';
import {
  fetchOfficialPublicYouTubeData,
  isYouTubeApiConfigured,
  parseYouTubeUrl,
} from './youtubeService.ts';
import {
  buildDemoContentResponse,
  buildDemoGrowthResponse,
  buildDemoIslamicResponse,
  buildDemoSeoResponse,
} from './demoMode.ts';
import {
  BILINGUAL_LANG_PACK_SCHEMA,
  detectIslamicTopicProfile,
  normalizeBilingualPack,
  normalizeShortsOptimization,
  SHORTS_OPTIMIZATION_SCHEMA,
} from './videoSeoHandler.ts';

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

function resolveOutputLangLabel(code: unknown): string {
  switch (code) {
    case 'hi':
      return 'Hindi (Devanagari script — हिंदी)';
    case 'ur':
      return 'Urdu (Nastaliq/Arabic script — اردو)';
    case 'hinglish':
      return 'Hinglish (Natural conversational Hindi written in Latin/English script, popular on Indian YouTube)';
    default:
      return 'English';
  }
}

export function handleHealth(): HandlerResult {
  return {
    status: 200,
    body: {
      status: 'ok',
      service: 'SUPER YOUTUBE STUDIO',
      geminiConfigured: isGeminiConfigured(),
      youtubeApiConfigured: isYouTubeApiConfigured(),
      mode: isGeminiConfigured() ? 'live_ai' : 'demo_mode',
      textModels: GEMINI_TEXT_MODEL_CHAIN,
      ttsModels: [GEMINI_TTS_MODEL_NAME, GEMINI_TTS_FALLBACK_MODEL_NAME],
      endpoints: [
        '/api/health',
        '/api/seo',
        '/api/content',
        '/api/growth',
        '/api/islamic',
        '/api/shorts-story',
        '/api/video-seo',
        '/api/voiceover',
      ],
    },
  };
}

// PAGE 2: YOUTUBE SEO STUDIO (Uses ONLY GEMINI_API_KEY, never YOUTUBE_API_KEY)
export async function handleSeo(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const { topic, format, outputLang, niche } = body;

    if (typeof topic !== 'string' || topic.trim().length < 3) {
      return {
        status: 400,
        body: { error: 'Please enter a video topic (at least 3 characters).' },
      };
    }

    if (topic.trim().length > 1000) {
      return {
        status: 400,
        body: { error: 'Topic is too long. Please keep it under 1,000 characters.' },
      };
    }

    const normalizedFormat: 'shorts' | 'long' = format === 'shorts' ? 'shorts' : 'long';
    const normalizedLang =
      outputLang === 'hi' || outputLang === 'ur' || outputLang === 'hinglish' ? outputLang : 'en';
    const nicheStr =
      typeof niche === 'string' && niche.trim() ? niche.trim().slice(0, 120) : 'General YouTube';

    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 200,
        body: buildDemoSeoResponse({
          topic: topic.trim(),
          format: normalizedFormat,
          outputLang: normalizedLang,
          niche: nicheStr,
        }),
      };
    }

    const isShorts = normalizedFormat === 'shorts';
    const detectedProfile = detectIslamicTopicProfile({
      topic: topic.trim(),
      title: topic.trim(),
    });

    const prompt = `Generate an authentic, high-discoverability BILINGUAL (Hindi + Urdu) YouTube SEO pack for the channel "Deen with Iqbal".
Video Format: ${isShorts ? 'YouTube Shorts (9:16 vertical, crisp 2-second hook, Shorts Feed discoverability)' : 'YouTube Long-Form Video (16:9 widescreen, searchable evergreen + structured description)'}
Channel Niche: ${nicheStr}
Detected Subject Category: ${detectedProfile.categoryLabel}
Topic: "${topic.trim()}"

MANDATORY OUTPUTS (ALWAYS GENERATE BOTH HINDI SEO AND URDU SEO):
1. "hindi" (strictly Devanagari Hindi — हिंदी):
   - "primaryTitle": Short, catchy, honest YouTube Title (${isShorts ? '40-68 chars' : '50-85 chars'}).
   - "alternativeTitles": EXACTLY 3 alternative Hindi titles (with short Hindi angle labels).
   - "twoSecondHook": Powerful 2-second opening hook in Hindi.
   - "description": Topic-grounded SEO description in Hindi. The FIRST 2 LINES must be impactful and immediately explain the video's true value. Mention "Deen with Iqbal".
   - "hashtags": STRICTLY 3 to 5 relevant hashtags ONLY (${isShorts ? 'MUST include #Shorts and #DeenWithIqbal + 1-3 strictly topic-matched hashtags' : 'MUST include #DeenWithIqbal + 2-4 topic-matched hashtags'}). NO irrelevant or misleading hashtags.
   - "searchKeywords": 6 to 8 relevant Hindi & bilingual search keywords.
   - "tags": 10 to 14 clean, topic-specific YouTube tags (no #, under 450 total chars, no keyword stuffing).

2. "urdu" (strictly Urdu script — اردو, ZERO Devanagari):
   - "primaryTitle": Beautiful, compelling YouTube Title in Urdu (${isShorts ? '40-68 chars' : '50-85 chars'}).
   - "alternativeTitles": EXACTLY 3 alternative Urdu titles (with short Urdu angle labels).
   - "twoSecondHook": Compelling 2-second opening hook in Urdu.
   - "description": Complete SEO description in Urdu with impactful first 2 lines. Mention "Deen with Iqbal".
   - "hashtags": STRICTLY 3 to 5 relevant hashtags ONLY (${isShorts ? 'include #Shorts + #DeenWithIqbal + topic-matched hashtags' : 'include #DeenWithIqbal + topic-matched hashtags'}).
   - "searchKeywords": 6 to 8 relevant Urdu & Islamic search keywords.
   - "tags": 10 to 14 clean, relevant YouTube tags for Urdu viewers.

3. "shortsOptimization":
   - "openingHookHi": Crisp 2-second Hindi hook.
   - "openingHookUr": Crisp 2-second Urdu hook.
   - "detectedCategory": Exact topic category (e.g., Islamic History, Quran, Sahih Hadith, Islamic Quotes, Naseehat, Seerat-un-Nabi ﷺ, Makkah & Madinah, or exact niche).
   - "audienceFocus": 1 clear sentence describing the target viewers.
   - "matchedTrendingKeywords": 3 to 5 trending keywords ONLY if they genuinely match this video's topic.
   - "discoverabilityTips": 3 honest, practical tips for Search discoverability and Shorts Feed retention.

STRICT RULES:
- Base SEO strictly on the real video topic.
- Use topic-specific keywords (different keywords for Islamic History, Quran, Hadith, Quotes/Naseehat, Seerat-un-Nabi ﷺ, Makkah/Madinah).
- NEVER include false religious claims, fake Hadith, fabricated Quran citations, keyword stuffing, misleading hashtags, algorithm tricks, or "guaranteed viral" promises.`;

    try {
      const response = await generateWithRetry(ai, {
        model: GEMINI_MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an expert bilingual Hindi & Urdu YouTube SEO strategist for "Deen with Iqbal". Produce honest, topic-accurate, non-spammy YouTube SEO metadata optimized for Search discoverability and Shorts Feed retention.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hindi: BILINGUAL_LANG_PACK_SCHEMA,
              urdu: BILINGUAL_LANG_PACK_SCHEMA,
              shortsOptimization: SHORTS_OPTIMIZATION_SCHEMA,
            },
            required: ['hindi', 'urdu', 'shortsOptimization'],
          },
        },
      });

      const parsed = parseModelJson<Record<string, unknown>>(response.text);
      const demoFallback = buildDemoSeoResponse({
        topic: topic.trim(),
        format: normalizedFormat,
        outputLang: normalizedLang,
        niche: nicheStr,
      });

      const hindi = normalizeBilingualPack(
        parsed.hindi,
        'hi',
        normalizedFormat,
        demoFallback.hindi
      );
      const urdu = normalizeBilingualPack(
        parsed.urdu,
        'ur',
        normalizedFormat,
        demoFallback.urdu
      );
      const shortsOptimization = normalizeShortsOptimization(
        parsed.shortsOptimization,
        hindi,
        urdu,
        demoFallback.shortsOptimization
      );

      const primaryPack = normalizedLang === 'ur' ? urdu : hindi;
      return {
        status: 200,
        body: {
          demoMode: false,
          titles: [
            {
              title: primaryPack.primaryTitle,
              angle: normalizedLang === 'ur' ? 'اہم ٹائٹل' : 'मुख्य टाइटल',
            },
            ...primaryPack.alternativeTitles,
            {
              title: (normalizedLang === 'ur' ? hindi : urdu).primaryTitle,
              angle: normalizedLang === 'ur' ? 'मुख्य हिंदी टाइटल' : 'اہم اردو ٹائٹل',
            },
          ],
          description: primaryPack.description,
          hashtags: primaryPack.hashtags,
          tags: primaryPack.tags,
          seoTips: shortsOptimization.discoverabilityTips,
          hindi,
          urdu,
          shortsOptimization,
        },
      };
    } catch (geminiErr) {
      logGeminiHandlerError('handleSeo', geminiErr);
      const formatted = formatGeminiError(geminiErr);
      return { status: formatted.status, body: { error: formatted.message } };
    }
  } catch (err) {
    logGeminiHandlerError('handleSeo', err);
    const formatted = formatGeminiError(err);
    return { status: formatted.status, body: { error: formatted.message } };
  }
}

// PAGE 3: AI CONTENT STUDIO (Uses ONLY GEMINI_API_KEY, never YOUTUBE_API_KEY)
export async function handleContent(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const { mode, topic, format, outputLang, tone } = body;

    if (typeof topic !== 'string' || topic.trim().length < 3) {
      return {
        status: 400,
        body: { error: 'Please enter a topic or story idea (at least 3 characters).' },
      };
    }

    if (topic.trim().length > 1500) {
      return {
        status: 400,
        body: { error: 'Topic is too long. Please keep it under 1,500 characters.' },
      };
    }

    const validModes = [
      'script',
      'islamic_story',
      'islamic_ideas',
      'scene_prompts',
      'thumbnail_kit',
    ];
    const selectedMode =
      typeof mode === 'string' && validModes.includes(mode) ? mode : 'script';
    const normalizedFormat: 'shorts' | 'long' = format === 'shorts' ? 'shorts' : 'long';
    const normalizedLang =
      outputLang === 'hi' || outputLang === 'ur' || outputLang === 'hinglish' ? outputLang : 'en';
    const toneStr =
      typeof tone === 'string' && tone.trim()
        ? tone.trim().slice(0, 120)
        : 'Engaging & Documentary';

    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 200,
        body: buildDemoContentResponse({
          mode: selectedMode,
          topic: topic.trim(),
          format: normalizedFormat,
          outputLang: normalizedLang,
        }),
      };
    }

    const isShorts = normalizedFormat === 'shorts';
    const langLabel = resolveOutputLangLabel(normalizedLang);

    const islamicRule =
      selectedMode === 'islamic_story' || selectedMode === 'islamic_ideas'
        ? `CRITICAL AUTHENTICITY RULES FOR ISLAMIC CONTENT:
- Ground stories and ideas in the Noble Quran, Sahih al-Bukhari, and respected classical Islamic history (e.g., Ibn Kathir, Ibn Hisham), clearly distinguishing verified primary sources from classical Sirah books.
- NEVER invent Quran verses, Hadith, Arabic text, Hadith numbers, or fabricated miracles.
- Maintain utmost respect for all Prophets (ﷺ / عليه السلام) and Sahaba (رضي الله عنهم).
- NEVER suggest visuals depicting Prophets or human faces of Prophets—always suggest respectful architectural, desert landscape, calligraphy, lantern, or atmospheric visuals.`
        : '';

    const modeDirectives: Record<string, string> = {
      script: `Write a complete, production-ready ${isShorts ? '45-60 second YouTube Shorts' : '6-10 minute Long-Form YouTube'} video script with [HOOK 0:00-0:05], [BODY / STORY BEATS], [RETENTION PATTERN INTERRUPTS], and [OUTRO CTA]. Also provide 4 scene prompts, 5 thumbnail text ideas, a thumbnail concept, and 5 practical video editing tips.`,
      islamic_story: `Write a respectful, emotionally resonant, historically grounded Islamic story script for ${isShorts ? 'YouTube Shorts (60s)' : 'a Long Documentary Video'} with clear source attribution in sourceNote. Provide 5 respectful non-figurative scene prompts (architecture, desert horizons, antique manuscripts, lanterns), 5 thumbnail text suggestions, a thumbnail concept, and 5 documentary editing tips.`,
      islamic_ideas: `Generate 8 high-retention, authentic Islamic history video ideas (clearly noting title, hook, Shorts/Long angle, and classical/Bukhari/Quranic reference area in mainContent), plus 4 sample scene prompts for the top idea, 5 thumbnail text suggestions, a thumbnail concept, and 5 editing tips.`,
      scene_prompts: `Create a detailed shot-by-shot visual storyboard (6-8 scenes with exact timestamps, vivid visual scene prompts for B-roll/AI video/stock footage, camera movement cues, and SFX/audio cues) for ${isShorts ? 'a fast-paced YouTube Short' : 'a cinematic Long YouTube video'}, plus voiceover guide in mainContent, 5 thumbnail text suggestions, a thumbnail concept, and 5 editing tips.`,
      thumbnail_kit: `Design a high-CTR YouTube thumbnail strategy and visual kit for this topic: 5 punchy 2-4 word thumbnail text hooks, a primary + secondary + top badge text combination for the HD thumbnail canvas, a detailed visual composition & lighting prompt in mainContent, 3 visual scene prompts, and 5 high-retention editing & visual packaging tips.`,
    };

    const prompt = `Output strictly in ${langLabel}.
Mode: ${selectedMode}
Format: ${isShorts ? 'YouTube Shorts (9:16)' : 'Long Video (16:9)'}
Tone: ${toneStr}
Topic: "${topic.trim()}"

${modeDirectives[selectedMode]}
${islamicRule}`;

    const response = await generateWithRetry(ai, {
      model: GEMINI_MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an award-winning YouTube scriptwriter, documentary storyteller, and visual packaging director. Deliver structured, practical, creator-ready output.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            hook: { type: Type.STRING },
            mainContent: { type: Type.STRING },
            scenePrompts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  cameraCue: { type: Type.STRING },
                  audioCue: { type: Type.STRING },
                },
                required: ['timestamp', 'visualPrompt', 'cameraCue', 'audioCue'],
              },
            },
            thumbnailTexts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            thumbnailConcept: {
              type: Type.OBJECT,
              properties: {
                primaryText: { type: Type.STRING },
                secondaryText: { type: Type.STRING },
                badgeText: { type: Type.STRING },
                suggestedPalette: { type: Type.STRING },
                artDirection: { type: Type.STRING },
              },
              required: [
                'primaryText',
                'secondaryText',
                'badgeText',
                'suggestedPalette',
                'artDirection',
              ],
            },
            editingTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            sourceNote: { type: Type.STRING },
          },
          required: [
            'headline',
            'hook',
            'mainContent',
            'scenePrompts',
            'thumbnailTexts',
            'thumbnailConcept',
            'editingTips',
            'sourceNote',
          ],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text);
    return { status: 200, body: { ...parsed, demoMode: false } };
  } catch (err) {
    logGeminiHandlerError('handleContent', err);
    const formatted = formatGeminiError(err);
    return { status: formatted.status, body: { error: formatted.message } };
  }
}

// PAGE 4: CHANNEL GROWTH STUDIO (Isolated Official YouTube Data API v3 + Gemini Strategy)
export async function handleGrowth(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const { channelUrl, niche, uploadFrequency, uiLang } = body;

    if (typeof channelUrl !== 'string' || !channelUrl.trim()) {
      return {
        status: 400,
        body: { error: 'Please enter a valid YouTube channel URL or @handle.' },
      };
    }

    const parsed = parseYouTubeUrl(channelUrl);
    if (!parsed.valid) {
      return {
        status: 400,
        body: {
          error:
            'Invalid YouTube URL. Please enter a link like https://youtube.com/@channelname, /channel/UC..., or a YouTube video link.',
        },
      };
    }

    const realData = await fetchOfficialPublicYouTubeData(parsed);
    const nicheStr =
      typeof niche === 'string' && niche.trim()
        ? niche.trim().slice(0, 160)
        : 'Creator / Educational YouTube Channel';
    const freqStr =
      typeof uploadFrequency === 'string' && uploadFrequency.trim()
        ? uploadFrequency.trim().slice(0, 100)
        : '3 videos per week';

    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 200,
        body: buildDemoGrowthResponse({
          channelData: realData,
          parsedUrl: parsed.normalizedUrl,
          niche: nicheStr,
          uploadFrequency: freqStr,
          uiLang: uiLang === 'hi' ? 'hi' : 'en',
        }),
      };
    }

    const responseLang =
      uiLang === 'hi'
        ? 'Hindi (Devanagari script — हिंदी, clear modern creator language)'
        : 'English';

    const verifiedContext =
      realData.dataSource === 'youtube_data_api_v3'
        ? `VERIFIED OFFICIAL YOUTUBE DATA API v3 METRICS:
Channel Title: ${realData.channelTitle}
Handle: ${realData.channelHandle}
Subscribers: ${realData.subscriberCount ?? 'Hidden'}
Total Views: ${realData.viewCount ?? 'Unknown'}
Total Videos: ${realData.videoCount ?? 'Unknown'}
Description: ${(realData.description || '').slice(0, 400)}
Recent Public Videos: ${JSON.stringify(realData.recentVideos)}`
        : realData.dataSource === 'public_oembed'
          ? `VERIFIED PUBLIC YOUTUBE OEMBED DATA:
Channel Name: ${realData.channelTitle}
Sample Video Title: ${realData.oEmbedVideoTitle}
Note: Live subscriber/view counts were not fetched because YOUTUBE_API_KEY is not configured.`
          : `NO LIVE API METRICS AVAILABLE (YOUTUBE_API_KEY not configured).
Channel URL: ${parsed.normalizedUrl}
Parsed Handle/ID: ${realData.channelHandle}
Do NOT invent or guess subscriber numbers, view counts, CTR percentages, or private YouTube Studio metrics.`;

    const prompt = `Respond strictly in ${responseLang}.
You are a senior YouTube Growth Strategist analyzing a creator's channel.
${verifiedContext}
Creator Niche: ${nicheStr}
Current Upload Schedule: ${freqStr}

STRICT INTEGRITY RULE:
- NEVER fabricate fake subscriber counts, fake view averages, fake CTR %, or pretend you accessed private YouTube Studio analytics.
- When real public videos are listed above, analyze their actual titles & public view/like ratios in performanceReview.
- When no live metrics are present, give an honest, practical diagnostic checklist of what to inspect in YouTube Studio + strategic positioning in performanceReview.

Provide:
1. channelSummary: sharp positioning assessment.
2. performanceReview: honest review based ONLY on verified public data (or YouTube Studio self-audit guide if no live API metrics).
3. newVideoIdeas: 6 concrete next video ideas (mix of Shorts and Long) tailored to this channel & niche.
4. competitorAnalysis: 4 specific ways to stand out against top channels in this niche.
5. growthRecommendations: 5 high-impact, step-by-step growth actions.
6. uploadPlan: 7-day weekly content calendar (Monday through Sunday) balancing Shorts, Long-Form, and Community posts.`;

    const response = await generateWithRetry(ai, {
      model: GEMINI_MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an ethical, data-honest YouTube growth advisor. Never hallucinate channel stats or private analytics.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            channelSummary: { type: Type.STRING },
            performanceReview: { type: Type.STRING },
            newVideoIdeas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  format: { type: Type.STRING },
                  hook: { type: Type.STRING },
                  whyItWorks: { type: Type.STRING },
                },
                required: ['title', 'format', 'hook', 'whyItWorks'],
              },
            },
            competitorAnalysis: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            growthRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            uploadPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  format: { type: Type.STRING },
                  topicAngle: { type: Type.STRING },
                  focus: { type: Type.STRING },
                },
                required: ['day', 'format', 'topicAngle', 'focus'],
              },
            },
          },
          required: [
            'channelSummary',
            'performanceReview',
            'newVideoIdeas',
            'competitorAnalysis',
            'growthRecommendations',
            'uploadPlan',
          ],
        },
      },
    });

    const strategy = parseModelJson<Record<string, unknown>>(response.text);
    return {
      status: 200,
      body: {
        demoMode: false,
        channelData: realData,
        parsedUrl: parsed.normalizedUrl,
        strategy,
      },
    };
  } catch (err) {
    logGeminiHandlerError('handleGrowth', err);
    const formatted = formatGeminiError(err);
    return { status: formatted.status, body: { error: formatted.message } };
  }
}

// ISLAMIC CREATOR MODE: 10 Authentic Tools (Uses ONLY GEMINI_API_KEY, NEVER YOUTUBE_API_KEY)
export async function handleIslamic(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const {
      toolId,
      input,
      format,
      outputLang,
      subOption,
      conversionDirection,
    } = body;

    const validTools = [
      'quran_seo',
      'sahih_hadith',
      'islamic_history',
      'seerat_studio',
      'naat_seo',
      'jummah_special',
      'islamic_shorts',
      'islamic_thumbnail',
      'hi_ur_converter',
      'islamic_titles',
    ] as const;

    if (
      typeof toolId !== 'string' ||
      !(validTools as readonly string[]).includes(toolId)
    ) {
      return {
        status: 400,
        body: { error: 'Invalid Islamic Creator tool selected.' },
      };
    }

    if (typeof input !== 'string' || input.trim().length < 2) {
      return {
        status: 400,
        body: {
          error: 'Please enter a topic, Surah/Hadith subject, or text to continue.',
        },
      };
    }

    const maxLen = toolId === 'hi_ur_converter' ? 8000 : 1500;
    if (input.trim().length > maxLen) {
      return {
        status: 400,
        body: {
          error: `Input is too long. Please keep it under ${maxLen} characters.`,
        },
      };
    }

    const normalizedFormat: 'shorts' | 'long' = format === 'shorts' ? 'shorts' : 'long';
    const normalizedLang =
      outputLang === 'hi' || outputLang === 'ur' || outputLang === 'hinglish' ? outputLang : 'en';
    const direction: 'hi_to_ur' | 'ur_to_hi' =
      conversionDirection === 'ur_to_hi' ? 'ur_to_hi' : 'hi_to_ur';
    const subOptionStr =
      typeof subOption === 'string' && subOption.trim()
        ? subOption.trim().slice(0, 120)
        : '';

    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 200,
        body: buildDemoIslamicResponse({
          toolId,
          input: input.trim(),
          format: normalizedFormat,
          outputLang: normalizedLang,
          conversionDirection: direction,
          subOption: subOptionStr,
        }),
      };
    }

    const shortsPageCount = subOptionStr.startsWith('3 Pages') ? 3 : 4;

    const isShorts = normalizedFormat === 'shorts';
    const langLabel = resolveOutputLangLabel(normalizedLang);

    const authenticityCharter = `NON-NEGOTIABLE ISLAMIC AUTHENTICITY RULES:
1. NEVER invent Quran verses, Arabic Ayah text, or fake Surah/verse numbers. Cite exact Surah name and Ayah number ONLY when 100% certain; if a creator requests a general topic, cite authentic well-known Surah/Ayah references and remind them in arabicNote to cross-check exact diacritics (Tashkeel) against a verified printed Mushaf.
2. NEVER invent Hadith, narrators, or Hadith reference numbers. Every Hadith cited MUST have a real, verifiable reference (Collection name, Book/Chapter, and standard numbering such as Sahih al-Bukhari or Sahih Muslim). If you are not 100% sure of an exact Hadith number, state "Verify exact number in printed edition" rather than guessing.
3. ALWAYS clearly distinguish **Sahih al-Bukhari** from other Hadith collections (Sahih Muslim, Sunan Abu Dawud, Jami at-Tirmidhi, Sunan Ibn Majah, Musnad Ahmad) in the references array using the exact sourceType label.
4. NEVER invent historical Islamic events, battles, or Hijri dates. Clearly distinguish primary Quran/Sahih Bukhari narrations from classical Seerah/History works (Ibn Hisham, Ibn Kathir, Al-Tabari, Ar-Raheeq Al-Makhtum).
5. EXPLICITLY label any disputed, weak (Da'if), or unverified historical reports inside unverifiedWarning. If all cited content is well-established, clearly state what requires Mushaf/scholarly verification.
6. NEVER depict Prophets (ﷺ / عليه السلام) or Sahaba visually. Every visual scene prompt and thumbnail concept MUST strictly use non-figurative Islamic aesthetics (mosque arches, calligraphy, glowing lanterns, desert horizons, antique parchment, starry skies, Islamic geometric illumination).
7. Always preserve full respect and honorifics: Prophet Muhammad ﷺ, other Prophets عليه السلام, Companions رضي الله عنه / عنها.`;

    const toolInstructions: Record<string, string> = {
      quran_seo: `TOOL 1: QURAN VIDEO SEO GENERATOR.
Topic/Surah: "${input.trim()}"
Style Focus: ${subOptionStr || 'Recitation & Tafsir Reflection'}
Video Format: ${isShorts ? 'YouTube Shorts (9:16, <60s)' : 'Long Video (16:9)'}
Output Language: ${langLabel}
Generate:
- headline: Clear Surah/Theme SEO summary title.
- primaryContent: Respectful video intro script & Tafsir guidance grounded in authentic Quranic context (NO invented verses).
- arabicNote: Exact verified Surah name(s) and Ayah range(s) to check in Mushaf (never fabricate Arabic).
- titles: 6 respectful, high-search YouTube titles.
- description: Complete ready-to-paste YouTube description with Surah reflection, listening etiquette, and timestamps outline.
- hashtags: 10 relevant Islamic & Quran hashtags (include #Shorts if Shorts mode).
- tags: 16 searchable YouTube tags under 480 total characters.
- references: Verified Quran Surah/Ayah references (sourceType: "Quran") and any relevant Sahih al-Bukhari virtue Hadith ONLY if authentically verified.
- sourceClassification: Clear note explaining Quranic & Tafsir sources.
- unverifiedWarning: Caution against weak virtue reports if any exist for this Surah, or verification reminder.
- scenePrompts: 3 respectful non-figurative visual cues (mosque light, Mushaf stand, nature sky).
- thumbnailTexts: 4 dignified 2-4 word thumbnail headlines.
- thumbnailConcept: Respectful emerald/gold non-figurative thumbnail design.
- practicalTips: 4 audio, Tajweed-verification, and SEO tips.
- whatsappShareText: Short respectful WhatsApp share message.`,

      sahih_hadith: `TOOL 2: SAHIH HADITH VIDEO SCRIPT GENERATOR.
Topic/Hadith Subject: "${input.trim()}"
Preferred Collection Focus: ${subOptionStr || 'Sahih al-Bukhari Primary'}
Video Format: ${isShorts ? 'YouTube Shorts (45-60s)' : 'Long Educational Video (5-8 min)'}
Output Language: ${langLabel}
Generate:
- headline: Authentic Hadith episode title.
- primaryContent: Complete video script ([0:00 HOOK], [HADITH NARRATION & REFERENCE], [MEANING & PRACTICAL LESSON], [OUTRO DUA & CTA]).
- arabicNote: Verified short well-known Arabic Hadith text if 100% certain, otherwise clear instruction of the exact Bab/Book in Sahih al-Bukhari or Sahih Muslim to copy verified Arabic from.
- titles: 5 respectful high-retention titles.
- description: Ready-to-paste YouTube description including exact Hadith reference citation.
- hashtags: 10 relevant hashtags.
- tags: 14 searchable tags.
- references: Exact Hadith citations strictly separating "Sahih al-Bukhari" from "Sahih Muslim" or "Other Hadith Collection" with Book/Chapter and authenticity grade.
- sourceClassification: Explicit statement distinguishing whether the primary narration is from Sahih al-Bukhari or another collection.
- unverifiedWarning: Clear authenticity check note (flag any popular weak narrations on this topic so the creator avoids them).
- scenePrompts: 4 non-figurative documentary B-roll visual prompts.
- thumbnailTexts: 4 crisp thumbnail headlines.
- thumbnailConcept: Emerald & gold calligraphy-inspired thumbnail concept.
- practicalTips: 4 respectful voiceover, pacing, and on-screen reference citation tips.
- whatsappShareText: Short shareable Hadith reminder with exact reference.`,

      islamic_history: `TOOL 3: ISLAMIC HISTORY DOCUMENTARY GENERATOR.
Historical Topic / Era: "${input.trim()}"
Documentary Style: ${subOptionStr || 'Cinematic Historical Documentary'}
Video Format: ${isShorts ? 'YouTube Shorts Mini-Doc (60s)' : 'Long Documentary (8-12 min)'}
Output Language: ${langLabel}
Generate:
- headline: Documentary title.
- primaryContent: Full structured documentary script with Chapter markers ([PROLOGUE / HOOK], [HISTORICAL CONTEXT], [KEY TURNING POINT], [VERIFIED CHRONOLOGY], [LEGACY & CONCLUSION]).
- arabicNote: Key historical Arabic terms/place names with brief meanings.
- titles: 5 compelling documentary YouTube titles.
- description: Ready-to-paste documentary description with chapters and source bibliography.
- hashtags: 10 historical hashtags.
- tags: 14 searchable tags.
- references: Clear list separating "Quran" / "Sahih al-Bukhari" from "Classical Seerah / History" (e.g., Ibn Kathir Al-Bidayah wan-Nihayah, Ibn Hisham, Al-Tabari).
- sourceClassification: Transparent breakdown of what comes from Sahih Hadith vs. classical historiography.
- unverifiedWarning: Explicitly label any disputed dates, debated details, or popular unverified stories around this historical topic.
- scenePrompts: 6 cinematic non-figurative documentary scenes (maps, desert horizons, historic citadels, antique ink manuscripts, lanterns — zero Prophet depictions).
- thumbnailTexts: 4 documentary thumbnail text hooks.
- thumbnailConcept: Emerald/gold documentary thumbnail concept.
- practicalTips: 4 pacing, map animation, and sound-design tips.
- whatsappShareText: Short documentary promo message.`,

      seerat_studio: `TOOL 4: SEERAT-UN-NABI ﷺ CONTENT STUDIO.
Seerah Event / Theme: "${input.trim()}"
Content Angle: ${subOptionStr || 'Reverent Storytelling & Lessons'}
Video Format: ${isShorts ? 'YouTube Shorts (60s)' : 'Long Seerah Episode (7-10 min)'}
Output Language: ${langLabel}
Generate:
- headline: Reverent Seerah episode title (always include ﷺ appropriately).
- primaryContent: Deeply respectful Seerah script/outline covering authentic context, noble character lessons from Prophet Muhammad ﷺ, and modern practical application.
- arabicNote: Authentic Salawat / key Seerah term note.
- titles: 5 dignified, high-engagement Seerah titles.
- description: Ready-to-paste YouTube description with Seerah source notes.
- hashtags: 10 Seerah hashtags.
- tags: 14 searchable Seerah tags.
- references: Strictly separate "Sahih al-Bukhari" narrations from "Classical Seerah / History" (Ibn Hisham, Ar-Raheeq Al-Makhtum, Ibn Sa'd).
- sourceClassification: Clear explanation distinguishing Sahih Bukhari reports from Seerah biographies.
- unverifiedWarning: Explicitly label any widely circulated yet weak or unverified Seerah reports on this event so creators avoid spreading them.
- scenePrompts: 5 reverent, strictly non-figurative scenes (Makkah/Madinah dawn skyline silhouettes, Hijaz desert valleys, olive groves, glowing lanterns, geometric light — NEVER depict Prophet Muhammad ﷺ or human figures).
- thumbnailTexts: 4 dignified Seerah thumbnail lines.
- thumbnailConcept: Emerald and gold respectful calligraphy-focused thumbnail concept.
- practicalTips: 4 narration tone, reverence, and visual etiquette tips.
- whatsappShareText: Short respectful Seerah reflection.`,

      naat_seo: `TOOL 5: NAAT AND NASHEED SEO GENERATOR.
Naat / Nasheed Title or Theme: "${input.trim()}"
Vocal Style: ${subOptionStr || 'Acapella / Vocals Only'}
Video Format: ${isShorts ? 'YouTube Shorts Clip (9:16)' : 'Full Audio/Lyric Video (16:9)'}
Output Language: ${langLabel}
Generate:
- headline: Naat/Nasheed SEO campaign summary.
- primaryContent: Respectful video presentation guide, pinned comment template, and lyric-card visual pacing guide (do NOT fabricate copyrighted full lyrics).
- arabicNote: Respectful Durood / Hamd opening line suggestion for the intro card.
- titles: 6 searchable, dignified Naat/Nasheed YouTube titles.
- description: Complete ready-to-paste YouTube description with Poet/Kalaam, Reciter/Naat Khwan, and Audio Credit placeholders.
- hashtags: 12 Naat & Nasheed hashtags (include #Shorts if Shorts mode).
- tags: 18 high-search Naat/Nasheed tags under 480 characters.
- references: If referencing classical praise themes, keep honest (sourceType: "Verification Required" if poet attribution needs confirmation).
- sourceClassification: Reminder to verify original poet (Shayar) credit and ensure lyrics align with sound Islamic creed (Aqeedah).
- unverifiedWarning: Note advising creators to double-check poet attribution and meaning of Urdu/Arabic couplets before publishing.
- scenePrompts: 4 serene non-figurative lyric-video backdrops.
- thumbnailTexts: 4 clean Naat thumbnail headlines.
- thumbnailConcept: Emerald & antique gold thumbnail concept.
- practicalTips: 4 audio EQ, vocal clarity, and YouTube Shorts looping tips.
- whatsappShareText: Respectful share caption for WhatsApp status.`,

      jummah_special: `TOOL 6: JUMMAH SPECIAL CONTENT GENERATOR.
Jummah Topic / Focus: "${input.trim()}"
Content Type: ${subOptionStr || 'Jummah Reminder & Sunnah Guide'}
Video Format: ${isShorts ? 'Jummah Shorts / Status (30-60s)' : 'Jummah Long Reminder (5-7 min)'}
Output Language: ${langLabel}
Generate:
- headline: Jummah Special episode title.
- primaryContent: Complete Jummah video script including verified Friday Sunnahs tailored to the user's focus.
- arabicNote: Verified concise Durood Shareef / Jummah Sunnah reminder note.
- titles: 6 Jummah Special YouTube titles.
- description: Complete Jummah YouTube description with Sunnah checklist.
- hashtags: 12 Jummah Mubarak & Friday reminder hashtags.
- tags: 16 searchable Jummah tags.
- references: Verified Hadith references for Friday virtues, clearly separating "Sahih al-Bukhari" from "Sahih Muslim" and "Other Hadith Collection".
- sourceClassification: Clear distinction of Bukhari vs. Muslim/Sunan narrations for Jummah Sunnahs.
- unverifiedWarning: Reminder to avoid unverified "forward to 10 people" Jummah chains or unauthenticated Friday rituals.
- scenePrompts: 4 peaceful Friday mosque atmosphere scenes.
- thumbnailTexts: 4 crisp Jummah thumbnail hooks.
- thumbnailConcept: Emerald & gold Jummah Special thumbnail concept.
- practicalTips: 4 Thursday-evening / Friday-morning optimal upload timing and engagement tips.
- whatsappShareText: Clean, authentic Jummah reminder ready to share on WhatsApp.`,

      islamic_shorts: `TOOL 7: ISLAMIC HISTORY SHORTS CREATOR (COMPLETE ${shortsPageCount}-PAGE 9:16 WORKFLOW).
Shorts Topic / Historical Event: "${input.trim()}"
Workflow Selection: ${subOptionStr || '4 Pages (Complete 55s Story)'}
Video Format: YouTube Shorts (strictly 9:16 vertical aspect ratio, ${shortsPageCount === 3 ? '35-45 seconds across 3 pages' : '45-60 seconds across 4 pages'})
Output Language: ${langLabel}
Generate:
- headline: Punchy, respectful Islamic History Short title in ${langLabel}.
- primaryContent: Complete combined vertical voiceover script in ${langLabel} clearly marked by Page 1 through Page ${shortsPageCount}.
- shortsPages: REQUIRED array of EXACTLY ${shortsPageCount} distinct pages (${shortsPageCount === 3 ? 'Page 1: Opening Hook [0:00-0:12], Page 2: Verified Historical Core [0:12-0:28], Page 3: Lesson & Reflection CTA [0:28-0:42]' : 'Page 1: Opening Hook [0:00-0:10], Page 2: Authentic Historical Context [0:10-0:24], Page 3: Turning Point & Verified Lesson [0:24-0:40], Page 4: Reflection, Dua & CTA [0:40-0:55]'}).
  For EVERY page in shortsPages:
  * pageNumber: 1, 2, 3${shortsPageCount === 4 ? ', 4' : ''}
  * pageTitle: Clear heading in ${langLabel}
  * duration: Exact time range
  * aspectRatio: "9:16"
  * narration: Respectful spoken narration strictly in ${langLabel} (~22-32 words per page)
  * onScreenText: Short high-impact vertical caption text (4-8 words) in ${langLabel}
  * imagePrompt: A SEPARATE, UNIQUE, vivid 9:16 vertical image generation prompt written specifically for that page (always state "9:16 vertical portrait composition", lighting, Islamic architecture / historic landscapes / antique manuscripts / calligraphy / lanterns; NEVER depict Prophets or Sahaba visually). Every page MUST have a different visual scene.
- arabicNote: Short authentic phrase or verification note if citing Quran/Hadith (never fabricate Arabic).
- titles: 5 high-retention Shorts titles in ${langLabel} (under 60 chars).
- description: Compact Shorts description + pinned comment question in ${langLabel}.
- hashtags: 10 Shorts hashtags (always include #Shorts #IslamicShorts #IslamicHistory).
- tags: 12 concise Shorts tags.
- references: Exact Quran, Sahih al-Bukhari, Sahih Muslim, or Classical Seerah/History references used (strictly separating Sahih al-Bukhari from other collections; zero fabricated citations).
- sourceClassification: Brief verification summary distinguishing primary Hadith from classical history.
- unverifiedWarning: Explicit warning if any historical detail or report needs verification before publishing.
- scenePrompts: ${shortsPageCount} matching vertical 9:16 camera/audio cues aligned with Pages 1-${shortsPageCount}.
- thumbnailTexts: 4 bold 2-3 word Shorts cover text hooks in ${langLabel}.
- thumbnailConcept: Vertical 9:16 emerald/gold cover design.
- practicalTips: 4 Shorts 9:16 pacing, subtitle safe-zone, and audio tips.
- whatsappShareText: Short WhatsApp status caption in ${langLabel}.`,

      islamic_thumbnail: `TOOL 8: ISLAMIC THUMBNAIL GENERATOR (TEXT, CALLIGRAPHY DIRECTION & CANVAS PRESET).
Video Topic / Title: "${input.trim()}"
Visual Style: ${subOptionStr || 'Emerald & Gold Documentary'}
Video Format: ${isShorts ? 'YouTube Shorts Cover (9:16)' : 'YouTube HD Thumbnail (16:9)'}
Output Language: ${langLabel}
Generate:
- headline: Thumbnail creative brief title.
- primaryContent: Detailed respectful visual composition guide. STRICTLY NO depictions of Prophets or human figures of Prophets/Sahaba.
- arabicNote: Optional short dignified Arabic calligraphy word/motif suggestion to pair visually.
- titles: 3 companion video titles.
- description: Short visual A/B testing note.
- hashtags: 6 relevant hashtags.
- tags: 6 topic keywords.
- references: Visual etiquette note if relevant.
- sourceClassification: Strictly non-figurative Islamic visual design guidelines followed.
- unverifiedWarning: Reminder never to use AI-generated faces for Prophets or Companions in thumbnails.
- scenePrompts: 3 non-figurative background photography/art prompts.
- thumbnailTexts: 6 high-CTR 2-4 word thumbnail headline variations strictly in ${langLabel}.
- thumbnailConcept: primaryText, secondaryText, badgeText in ${langLabel}, suggestedPalette ("islamic"), and detailed artDirection.
- practicalTips: 5 mobile-feed readability, contrast, and respectful Islamic branding tips.
- whatsappShareText: Brief creative summary.`,

      hi_ur_converter: `TOOL 9: HINDI TO URDU & URDU TO HINDI CONTENT CONVERSION.
Conversion Direction: ${
        direction === 'hi_to_ur'
          ? 'HINDI (Devanagari — हिंदी) → URDU (Nastaliq/Arabic script — اردو)'
          : 'URDU (Nastaliq/Arabic script — اردو) → HINDI (Devanagari — हिंदी)'
      }
Content Type: ${subOptionStr || 'YouTube Script / Narration'}
Source Text:
"""
${input.trim()}
"""
Requirements:
- Convert the entire text faithfully, naturally, and accurately into ${
        direction === 'hi_to_ur' ? 'authentic Urdu script (اردو)' : 'clear Devanagari Hindi (हिंदी)'
      }.
- Preserve ALL Islamic honorifics (ﷺ, عليه السلام, رضي الله عنه / عنها), Quran/Hadith citations, and exact religious meaning without altering or inventing any verse or Hadith!
- Put the full converted text cleanly in primaryContent.
- Put a helpful Roman/Hinglish pronunciation & difficult-word glossary in transliterationGuide.
- Put a concise headline describing the conversion.
- Put 3 converted YouTube title options based on the text in titles.
- Put a short converted YouTube description in description.
- Put 6 relevant hashtags in the target language in hashtags, and 6 tags in tags.
- Put any Islamic reference preservation notes in references (or empty array if none in source text).
- Put sourceClassification: "Faithful script & vocabulary conversion preserving original Islamic terminology."
- Put unverifiedWarning: "This tool converts your provided text faithfully; please independently verify any Quranic or Hadith quotes present in your original draft."
- scenePrompts: [] (empty array).
- thumbnailTexts: 3 short target-language thumbnail text lines derived from the converted text.
- thumbnailConcept: primaryText, secondaryText, badgeText in target script, suggestedPalette: "islamic", artDirection: "Clean emerald and gold typography card."
- practicalTips: 3 voiceover pronunciation (Talaffuz / उच्चारण) tips.
- whatsappShareText: The converted text ready to share.`,

      islamic_titles: `TOOL 10: ISLAMIC VIDEO TITLE AND HASHTAG GENERATOR.
Video Topic: "${input.trim()}"
Content Category: ${subOptionStr || 'General Islamic Reminder / Education'}
Video Format: ${isShorts ? 'YouTube Shorts (9:16)' : 'Long Video (16:9)'}
Output Language: ${langLabel}
Generate:
- headline: Title & Hashtag Strategy Summary.
- primaryContent: Brief guide on choosing dignified, high-CTR Islamic titles without sensational clickbait or unverified claims.
- arabicNote: Key Arabic term spelling guide if relevant.
- titles: 10 distinct, respectful, high-CTR Islamic YouTube titles strictly in ${langLabel} (each under 72 characters).
- description: Ready-to-paste compact SEO intro paragraph.
- hashtags: 15 curated, high-discovery Islamic YouTube hashtags (include #Shorts if Shorts mode).
- tags: 16 searchable YouTube tags/keywords under 480 total characters.
- references: Only include if the topic directly refers to a verified Quran Surah or Sahih Hadith; otherwise return an empty array.
- sourceClassification: Authentic Islamic content packaging guidelines (zero deceptive clickbait).
- unverifiedWarning: Never promise unverified miracles or fabricated rewards in titles or thumbnails.
- scenePrompts: [] (empty array).
- thumbnailTexts: 5 bold 2-4 word thumbnail text hooks.
- thumbnailConcept: Emerald & gold high-CTR thumbnail concept.
- practicalTips: 4 title-to-thumbnail pairing and search-ranking tips.
- whatsappShareText: Top title + hashtags ready to copy.`,
    };

    const shortsSchemaNote =
      toolId === 'islamic_shorts'
        ? `IMPORTANT: Populate shortsPages with EXACTLY ${shortsPageCount} distinct pages, each with aspectRatio "9:16" and a unique non-figurative 9:16 imagePrompt.`
        : 'IMPORTANT: Return shortsPages as an empty array [] for this tool.';

    const prompt = `${authenticityCharter}

${toolInstructions[toolId]}

${shortsSchemaNote}`;

    const needsScenePrompts = [
      'quran_seo',
      'sahih_hadith',
      'islamic_history',
      'seerat_studio',
      'jummah_special',
      'islamic_shorts',
    ].includes(toolId);
    const needsShortsPages = toolId === 'islamic_shorts';
    const needsThumbnail = toolId !== 'hi_ur_converter';
    const needsTransliteration = toolId === 'hi_ur_converter' || toolId === 'naat_seo';
    const needsReferences = toolId !== 'hi_ur_converter' && toolId !== 'islamic_thumbnail';

    const schemaProperties: Record<string, unknown> = {
      headline: { type: Type.STRING },
      primaryContent: { type: Type.STRING },
      titles: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            angle: { type: Type.STRING },
          },
          required: ['title', 'angle'],
        },
      },
      description: { type: Type.STRING },
      hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
      tags: { type: Type.ARRAY, items: { type: Type.STRING } },
      practicalTips: { type: Type.ARRAY, items: { type: Type.STRING } },
      whatsappShareText: { type: Type.STRING },
    };

    const requiredFields = [
      'headline',
      'primaryContent',
      'titles',
      'description',
      'hashtags',
      'tags',
      'practicalTips',
      'whatsappShareText',
    ];

    if (needsReferences) {
      schemaProperties.arabicNote = { type: Type.STRING };
      schemaProperties.sourceClassification = { type: Type.STRING };
      schemaProperties.unverifiedWarning = { type: Type.STRING };
      schemaProperties.references = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            sourceType: { type: Type.STRING },
            citation: { type: Type.STRING },
            authenticityLabel: { type: Type.STRING },
            notes: { type: Type.STRING },
          },
          required: ['sourceType', 'citation', 'authenticityLabel', 'notes'],
        },
      };
      requiredFields.push('arabicNote', 'sourceClassification', 'unverifiedWarning', 'references');
    }

    if (needsScenePrompts) {
      schemaProperties.scenePrompts = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            timestamp: { type: Type.STRING },
            visualPrompt: { type: Type.STRING },
            cameraCue: { type: Type.STRING },
            audioCue: { type: Type.STRING },
          },
          required: ['timestamp', 'visualPrompt', 'cameraCue', 'audioCue'],
        },
      };
      requiredFields.push('scenePrompts');
    }

    if (needsShortsPages) {
      schemaProperties.shortsPages = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            pageNumber: { type: Type.INTEGER },
            pageTitle: { type: Type.STRING },
            duration: { type: Type.STRING },
            aspectRatio: { type: Type.STRING },
            narration: { type: Type.STRING },
            onScreenText: { type: Type.STRING },
            imagePrompt: { type: Type.STRING },
          },
          required: [
            'pageNumber',
            'pageTitle',
            'duration',
            'aspectRatio',
            'narration',
            'onScreenText',
            'imagePrompt',
          ],
        },
      };
      requiredFields.push('shortsPages');
    }

    if (needsThumbnail) {
      schemaProperties.thumbnailTexts = {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      };
      schemaProperties.thumbnailConcept = {
        type: Type.OBJECT,
        properties: {
          primaryText: { type: Type.STRING },
          secondaryText: { type: Type.STRING },
          badgeText: { type: Type.STRING },
          suggestedPalette: { type: Type.STRING },
          artDirection: { type: Type.STRING },
        },
        required: [
          'primaryText',
          'secondaryText',
          'badgeText',
          'suggestedPalette',
          'artDirection',
        ],
      };
      requiredFields.push('thumbnailTexts', 'thumbnailConcept');
    }

    if (needsTransliteration) {
      schemaProperties.transliterationGuide = { type: Type.STRING };
      requiredFields.push('transliterationGuide');
    }

    const response = await generateWithRetry(ai, {
      model: GEMINI_MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an authentic, respectful Islamic content advisor and YouTube strategist for Hindi, Urdu, English, and Hinglish creators. Accuracy and scholarly honesty always outweigh quantity. Never fabricate Quran verses, Hadith, references, or historical events, and never depict Prophets visually.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: schemaProperties,
          required: requiredFields,
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text);
    const normalizedShortsPages = Array.isArray(parsed.shortsPages)
      ? parsed.shortsPages.map((page, index) => {
          const item = (page && typeof page === 'object' ? page : {}) as Record<string, unknown>;
          return {
            pageNumber: typeof item.pageNumber === 'number' ? item.pageNumber : index + 1,
            pageTitle: String(item.pageTitle || `Page ${index + 1}`),
            duration: String(item.duration || ''),
            aspectRatio: '9:16' as const,
            narration: String(item.narration || ''),
            onScreenText: String(item.onScreenText || ''),
            imagePrompt: String(item.imagePrompt || ''),
          };
        })
      : [];

    const rawThumbConcept =
      parsed.thumbnailConcept && typeof parsed.thumbnailConcept === 'object'
        ? (parsed.thumbnailConcept as Record<string, unknown>)
        : null;

    return {
      status: 200,
      body: {
        toolId,
        demoMode: false,
        headline: String(parsed.headline || input.trim()),
        primaryContent: String(parsed.primaryContent || ''),
        arabicNote: String(parsed.arabicNote || ''),
        titles: Array.isArray(parsed.titles) ? parsed.titles : [],
        description: String(parsed.description || ''),
        hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
        references: Array.isArray(parsed.references) ? parsed.references : [],
        sourceClassification: String(
          parsed.sourceClassification ||
            'Verified Islamic content guidance — cross-check Arabic diacritics against a printed Mushaf or Sahih collection.'
        ),
        unverifiedWarning: String(
          parsed.unverifiedWarning ||
            'Always verify exact Quranic diacritics and Hadith numbering against authentic printed scholarly editions.'
        ),
        scenePrompts: Array.isArray(parsed.scenePrompts) ? parsed.scenePrompts : [],
        shortsPages: normalizedShortsPages,
        thumbnailTexts: Array.isArray(parsed.thumbnailTexts) ? parsed.thumbnailTexts : [],
        thumbnailConcept: rawThumbConcept
          ? {
              primaryText: String(rawThumbConcept.primaryText || ''),
              secondaryText: String(rawThumbConcept.secondaryText || ''),
              badgeText: String(rawThumbConcept.badgeText || ''),
              suggestedPalette: String(rawThumbConcept.suggestedPalette || ''),
              artDirection: String(rawThumbConcept.artDirection || ''),
            }
          : {
              primaryText: String(parsed.headline || '').slice(0, 36),
              secondaryText: '',
              badgeText: 'Deen with Iqbal',
              suggestedPalette: 'Clean White & Emerald Green',
              artDirection: 'Non-figurative Islamic geometric calligraphy layout',
            },
        transliterationGuide: String(parsed.transliterationGuide || ''),
        practicalTips: Array.isArray(parsed.practicalTips) ? parsed.practicalTips : [],
        whatsappShareText: String(parsed.whatsappShareText || ''),
      },
    };
  } catch (err) {
    logGeminiHandlerError('handleIslamic', err);
    const formatted = formatGeminiError(err);
    return { status: formatted.status, body: { error: formatted.message } };
  }
}
