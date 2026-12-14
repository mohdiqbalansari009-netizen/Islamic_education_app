import { Type } from '@google/genai';
import {
  formatGeminiError,
  GEMINI_MODEL_NAME,
  GEMINI_TTS_MODEL_NAME,
  generateWithRetry,
  getGeminiClient,
  getGeminiTtsClient,
  logGeminiHandlerError,
  parseModelJson,
} from './geminiService';
import type { HandlerResult } from './handlers';

const VALID_VISUAL_KEYS = [
  'mountain_dawn',
  'desert_oasis',
  'manuscript_desk',
  'house_of_wisdom',
  'courtyard_sanctuary',
  'emerald_arch',
  'lantern_hall',
  'golden_citadel',
] as const;

type VisualKey = (typeof VALID_VISUAL_KEYS)[number];

const VALID_CAMERA_MOTIONS = [
  'zoom_in',
  'pan_right',
  'pan_left',
  'zoom_out_parallax',
] as const;

const VALID_TRANSITIONS = [
  'crossfade',
  'gold_wipe',
  'zoom_dissolve',
  'lantern_glow',
] as const;

const VALID_AMBIENT_EFFECTS = [
  'golden_dust',
  'crescent_stars',
  'warm_embers',
  'light_rays',
] as const;

const VALID_SFX_CUES = ['whoosh', 'chime', 'page_turn', 'deep_drum'] as const;
const VALID_MUSIC_MOODS = ['sanctuary_ambient', 'desert_oud', 'epic_percussion'] as const;

type OutputLangCode = 'hi' | 'ur' | 'en' | 'hinglish';

function resolveLanguageLabel(lang: OutputLangCode): string {
  switch (lang) {
    case 'hi':
      return 'Hindi (Devanagari script — हिंदी)';
    case 'ur':
      return 'Urdu (Nastaliq/Arabic script — اردو)';
    case 'hinglish':
      return 'Hinglish (Natural conversational Hindi written in English/Latin letters)';
    default:
      return 'English';
  }
}

function buildDemoAnimatedStory(
  topic: string,
  language: OutputLangCode,
  mood: (typeof VALID_MUSIC_MOODS)[number]
) {
  const cleanTopic = topic.trim();
  const demoNotice =
    'Demo Mode active: GEMINI_API_KEY is not configured on the server. Displaying a verified 20-second (4 × 5s) animated template without invented Quran verses or Hadith numbers.';

  if (language === 'hi') {
    return {
      demoMode: true,
      demoNotice,
      topic: cleanTopic,
      language,
      title: `${cleanTopic} — 20 सेकंड की प्रामाणिक इस्लामी कहानी`,
      totalDurationSec: 20,
      musicMood: mood,
      sourceNote:
        'प्रामाणिक स्रोत नियम: क़ुरआन, सहीह बुखारी और क्लासिकल सीरत (इब्न हिशाम / इब्न कसीर) के हवालों को अलग पहचानें। कोई गढ़ी हुई आयत या हदीस नहीं।',
      unverifiedNote:
        'रिकॉर्डिंग से पहले किसी भी विशिष्ट तारीख़ या रिवायत की जाँच प्रमाणित पुस्तकों से अवश्य करें।',
      scenes: [
        {
          sceneNumber: 1,
          durationSec: 5,
          title: 'ऐतिहासिक शुरुआत',
          narration: `इस्लामी इतिहास में ${cleanTopic} सब्र और ईमान की एक बेमिसाल मिसाल है।`,
          captionLines: [`${cleanTopic}`, 'सब्र और ईमान की ऐतिहासिक मिसाल'],
          visualKey: 'mountain_dawn',
          cameraMotion: 'zoom_in',
          transition: 'crossfade',
          ambientEffect: 'crescent_stars',
          sfxCue: 'deep_drum',
        },
        {
          sceneNumber: 2,
          durationSec: 5,
          title: 'प्रामाणिक संदर्भ',
          narration: 'सच्चे इतिहासकार इसे क़ुरआन, सहीह हदीस और सीरत के प्रामाणिक संदर्भों से समझते हैं।',
          captionLines: ['क़ुरआन, सहीह हदीस और सीरत के', 'प्रामाणिक संदर्भों से सच्चा इतिहास'],
          visualKey: 'manuscript_desk',
          cameraMotion: 'pan_right',
          transition: 'gold_wipe',
          ambientEffect: 'golden_dust',
          sfxCue: 'page_turn',
        },
        {
          sceneNumber: 3,
          durationSec: 5,
          title: 'निर्णायक मोड़',
          narration: 'कठिन हालात में भी एकता, सच्चाई और अल्लाह पर भरोसे ने इतिहास को नई राह दी।',
          captionLines: ['कठिन हालात में एकता और सच्चाई ने', 'इतिहास को नई दिशा दी'],
          visualKey: 'desert_oasis',
          cameraMotion: 'pan_left',
          transition: 'zoom_dissolve',
          ambientEffect: 'warm_embers',
          sfxCue: 'whoosh',
        },
        {
          sceneNumber: 4,
          durationSec: 5,
          title: 'आज का सबक़',
          narration: 'आइए इल्म, इंसाफ़ और अच्छे अख़लाक़ को अपनी रोज़मर्रा की ज़िंदगी में अपनाएँ।',
          captionLines: ['इल्म, इंसाफ़ और अच्छे अख़लाक़', 'प्रामाणिक इतिहास को शेयर करें'],
          visualKey: 'golden_citadel',
          cameraMotion: 'zoom_out_parallax',
          transition: 'lantern_glow',
          ambientEffect: 'light_rays',
          sfxCue: 'chime',
        },
      ],
    };
  }

  if (language === 'ur') {
    return {
      demoMode: true,
      demoNotice,
      topic: cleanTopic,
      language,
      title: `${cleanTopic} — 20 سیکنڈ کی مستند اسلامی تاریخ`,
      totalDurationSec: 20,
      musicMood: mood,
      sourceNote:
        'مستند حوالہ اصول: قرآنِ مجید، صحیح بخاری اور کتبِ سیرت (ابنِ ہشام، ابنِ کثیر) کو الگ الگ پہچان کر پیش کریں۔ کوئی من گھڑت روایت نہیں۔',
      unverifiedNote:
        'اشاعت سے پہلے کسی بھی مخصوص تاریخ یا روایت کی تصدیق مستند کتب سے ضرور کریں۔',
      scenes: [
        {
          sceneNumber: 1,
          durationSec: 5,
          title: 'تاریخی آغاز',
          narration: `اسلامی تاریخ میں ${cleanTopic} صبر، حکمت اور توکل کی ایک روشن مثال ہے۔`,
          captionLines: [`${cleanTopic}`, 'صبر اور حکمت کی روشن مثال'],
          visualKey: 'mountain_dawn',
          cameraMotion: 'zoom_in',
          transition: 'crossfade',
          ambientEffect: 'crescent_stars',
          sfxCue: 'deep_drum',
        },
        {
          sceneNumber: 2,
          durationSec: 5,
          title: 'مستند حوالہ',
          narration: 'مستند تاریخ کو ہمیشہ قرآن، صحیح احادیث اور کتبِ سیرت کی روشنی میں بیان کیا جاتا ہے۔',
          captionLines: ['قرآن، صحیح احادیث اور کتبِ سیرت', 'کی روشنی میں مستند بیان'],
          visualKey: 'manuscript_desk',
          cameraMotion: 'pan_right',
          transition: 'gold_wipe',
          ambientEffect: 'golden_dust',
          sfxCue: 'page_turn',
        },
        {
          sceneNumber: 3,
          durationSec: 5,
          title: 'فیصلہ کن موڑ',
          narration: 'مشکل حالات کے باوجود اتحاد، اخلاص اور اللہ پر بھروسے نے تاریخ کا رخ بدل دیا۔',
          captionLines: ['اتحاد، اخلاص اور اللہ پر بھروسے نے', 'تاریخ کا رخ بدل دیا'],
          visualKey: 'desert_oasis',
          cameraMotion: 'pan_left',
          transition: 'zoom_dissolve',
          ambientEffect: 'warm_embers',
          sfxCue: 'whoosh',
        },
        {
          sceneNumber: 4,
          durationSec: 5,
          title: 'عملی پیغام',
          narration: 'آئیے علم، عدل اور حسنِ اخلاق کو اپنی زندگی کا حصہ بنائیں۔',
          captionLines: ['علم، عدل اور حسنِ اخلاق اپنائیں', 'مستند اسلامی تاریخ شیئر کریں'],
          visualKey: 'golden_citadel',
          cameraMotion: 'zoom_out_parallax',
          transition: 'lantern_glow',
          ambientEffect: 'light_rays',
          sfxCue: 'chime',
        },
      ],
    };
  }

  if (language === 'hinglish') {
    return {
      demoMode: true,
      demoNotice,
      topic: cleanTopic,
      language,
      title: `${cleanTopic} — 20s Authentic Islamic History Short`,
      totalDurationSec: 20,
      musicMood: mood,
      sourceNote:
        'Authenticity Rule: Always distinguish Quran & Sahih al-Bukhari narrations from classical Seerah works (Ibn Hisham, Ibn Kathir). Zero invented verses or Hadith.',
      unverifiedNote:
        'Cross-check any specific date or quote in printed authenticated books before publishing.',
      scenes: [
        {
          sceneNumber: 1,
          durationSec: 5,
          title: 'Historical Opening',
          narration: `Islamic history mein ${cleanTopic} sabr, hikmat aur yaqeen ki ek azim misaal hai.`,
          captionLines: [`${cleanTopic}`, 'Sabr aur Yaqeen ki Azim Misaal'],
          visualKey: 'mountain_dawn',
          cameraMotion: 'zoom_in',
          transition: 'crossfade',
          ambientEffect: 'crescent_stars',
          sfxCue: 'deep_drum',
        },
        {
          sceneNumber: 2,
          durationSec: 5,
          title: 'Authentic Sources',
          narration: 'Sacche historians hamesha Quran, Sahih Hadith aur classical Seerah ko alag pehchante hain.',
          captionLines: ['Quran, Sahih Hadith aur Seerah', 'Verified Historical Context'],
          visualKey: 'manuscript_desk',
          cameraMotion: 'pan_right',
          transition: 'gold_wipe',
          ambientEffect: 'golden_dust',
          sfxCue: 'page_turn',
        },
        {
          sceneNumber: 3,
          durationSec: 5,
          title: 'Turning Point',
          narration: 'Mushkil waqt mein bhi ittehad, sachai aur Allah par bharose ne naya rasta khola.',
          captionLines: ['Ittehad, Sachai aur Bharose ne', 'Itihaas ko Nayi Disha Di'],
          visualKey: 'desert_oasis',
          cameraMotion: 'pan_left',
          transition: 'zoom_dissolve',
          ambientEffect: 'warm_embers',
          sfxCue: 'whoosh',
        },
        {
          sceneNumber: 4,
          durationSec: 5,
          title: 'Timeless Lesson',
          narration: 'Aaiye ilm, insaaf aur behtareen akhlaq ko apni roz ki zindagi mein laayein.',
          captionLines: ['Ilm, Insaaf aur Behtareen Akhlaq', 'Share Authentic Islamic History'],
          visualKey: 'golden_citadel',
          cameraMotion: 'zoom_out_parallax',
          transition: 'lantern_glow',
          ambientEffect: 'light_rays',
          sfxCue: 'chime',
        },
      ],
    };
  }

  return {
    demoMode: true,
    demoNotice,
    topic: cleanTopic,
    language: 'en' as const,
    title: `${cleanTopic} — 20s Authentic Islamic History`,
    totalDurationSec: 20,
    musicMood: mood,
    sourceNote:
      'Source Framework: Strictly separates Noble Quran and Sahih al-Bukhari from classical Seerah and history works (Ibn Hisham, Ibn Kathir). Zero fabricated citations.',
    unverifiedNote:
      'Verify any exact Hijri date or narration against printed authenticated sources before publishing.',
    scenes: [
      {
        sceneNumber: 1,
        durationSec: 5,
        title: 'Dawn of History',
        narration: `In Islamic history, ${cleanTopic} stands as a timeless witness to patience and faith.`,
        captionLines: [`${cleanTopic}`, 'A Timeless Witness to Patience & Faith'],
        visualKey: 'mountain_dawn',
        cameraMotion: 'zoom_in',
        transition: 'crossfade',
        ambientEffect: 'crescent_stars',
        sfxCue: 'deep_drum',
      },
      {
        sceneNumber: 2,
        durationSec: 5,
        title: 'Verified Record',
        narration: 'Authentic scholarship distinguishes primary Quranic and Sahih Hadith accounts from classical Seerah chronicles.',
        captionLines: ['Quran, Sahih Hadith & Seerah', 'Preserved With Scholarly Care'],
        visualKey: 'manuscript_desk',
        cameraMotion: 'pan_right',
        transition: 'gold_wipe',
        ambientEffect: 'golden_dust',
        sfxCue: 'page_turn',
      },
      {
        sceneNumber: 3,
        durationSec: 5,
        title: 'Turning Point',
        narration: 'Even under severe hardship, sincerity, unity, and trust in Allah reshaped history forever.',
        captionLines: ['Sincerity, Unity & Trust in Allah', 'Reshaped History Forever'],
        visualKey: 'desert_oasis',
        cameraMotion: 'pan_left',
        transition: 'zoom_dissolve',
        ambientEffect: 'warm_embers',
        sfxCue: 'whoosh',
      },
      {
        sceneNumber: 4,
        durationSec: 5,
        title: 'Enduring Lesson',
        narration: 'Carry this legacy forward through knowledge, justice, and noble character every day.',
        captionLines: ['Knowledge, Justice & Noble Character', 'Share Authentic Islamic History'],
        visualKey: 'golden_citadel',
        cameraMotion: 'zoom_out_parallax',
        transition: 'lantern_glow',
        ambientEffect: 'light_rays',
        sfxCue: 'chime',
      },
    ],
  };
}

export async function handleShortsStory(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const rawTopic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const language: OutputLangCode =
      body.language === 'hi' || body.language === 'ur' || body.language === 'hinglish'
        ? body.language
        : 'en';
    const mood: (typeof VALID_MUSIC_MOODS)[number] =
      body.mood === 'desert_oud' || body.mood === 'epic_percussion'
        ? body.mood
        : 'sanctuary_ambient';

    if (rawTopic.length < 2) {
      return {
        status: 400,
        body: { error: 'Please enter or select an Islamic History topic (at least 2 characters).' },
      };
    }
    if (rawTopic.length > 400) {
      return {
        status: 400,
        body: { error: 'Topic is too long. Please keep it under 400 characters.' },
      };
    }

    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 200,
        body: buildDemoAnimatedStory(rawTopic, language, mood),
      };
    }

    const langLabel = resolveLanguageLabel(language);
    const prompt = `Create a complete, historically authentic 20-second (4 scenes × 5 seconds each) animated Islamic History YouTube Short.

Topic: "${rawTopic}"
Output Language: ${langLabel}
Preferred Soundtrack Mood: ${mood}

STRICT ISLAMIC AUTHENTICITY RULES:
1. NEVER invent Quran verses, Arabic Ayahs, Hadith text, or Hadith reference numbers.
2. Be historically accurate and respectful of Prophet Muhammad ﷺ, all Prophets (عليه السلام), and Companions (رضي الله عنهم).
3. Clearly distinguish primary sources (Noble Quran, Sahih al-Bukhari, Sahih Muslim) from classical Seerah/History books (Ibn Hisham, Ibn Kathir, Al-Tabari, Ar-Raheeq Al-Makhtum) in sourceNote.
4. Note any debated or unverified historical details honestly in unverifiedNote.
5. NEVER depict Prophets visually — choose ONLY from the 8 non-figurative architectural/historical visualKey values below.

AVAILABLE 8 NON-FIGURATIVE HISTORICAL visualKey VALUES (pick 4 DIFFERENT keys, one per scene):
- "mountain_dawn": Pre-dawn Hijaz desert mountain pass & crescent moon (great for Hijrah, Makkah, Badr dawn, beginnings)
- "desert_oasis": Golden-hour Arabian desert valley & palms (great for journeys, Madinah, Badr/Uhud/Khandaq context)
- "manuscript_desk": Antique Islamic scholar desk, parchment scrolls, brass inkwell & lantern (great for Hadith, treaties, Hudaybiyyah, revelation preservation)
- "house_of_wisdom": Grand Abbasid Bayt al-Hikmah library, arches & sunlight shafts (great for Islamic civilization, science, scholars, Caliphate governance)
- "courtyard_sanctuary": Sunlit marble mosque courtyard & geometric colonnades (great for unity, Makkah/Madinah sanctuary, Farewell Sermon, justice)
- "emerald_arch": Ornate emerald and antique gold archway (great for dramatic turning points, dignified lessons)
- "lantern_hall": Warm glowing antique brass lanterns inside emerald sanctuary (great for spiritual reflections, peace, night prayers)
- "golden_citadel": Starlit Golden Age Islamic fortress courtyard & fountain (great for legacy, timeless lessons, closing scenes)

TIMING & SYNC RULES (CRITICAL):
- Return EXACTLY 4 scenes.
- Every scene MUST be strictly 5 seconds long (durationSec: 5, total 20 seconds).
- Each scene's "narration" MUST be 10–16 natural spoken words in ${langLabel} so a calm documentary narrator finishes comfortably in ~4.2–4.8 seconds!
- Each scene's "captionLines" MUST have EXACTLY 2 short, crisp mobile-readable lines (3–6 words per line) in ${langLabel} matching that scene's narration.
- Assign 4 DIFFERENT visualKey values across Scenes 1–4.
- Assign varied cameraMotion values ("zoom_in", "pan_right", "pan_left", "zoom_out_parallax"), transitions ("crossfade", "gold_wipe", "zoom_dissolve", "lantern_glow"), ambientEffect ("golden_dust", "crescent_stars", "warm_embers", "light_rays"), and sfxCue ("deep_drum", "page_turn", "whoosh", "chime").`;

    const response = await generateWithRetry(ai, {
      model: GEMINI_MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an authentic Islamic historian and documentary micro-storyteller crafting respectful 20-second (4 × 5s) YouTube Shorts in Hindi, Urdu, English, and Hinglish. Never invent Quran verses, Hadith, or historical events. Never depict Prophets.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            sourceNote: { type: Type.STRING },
            unverifiedNote: { type: Type.STRING },
            musicMood: { type: Type.STRING },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  narration: { type: Type.STRING },
                  captionLines: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  visualKey: { type: Type.STRING },
                  cameraMotion: { type: Type.STRING },
                  transition: { type: Type.STRING },
                  ambientEffect: { type: Type.STRING },
                  sfxCue: { type: Type.STRING },
                },
                required: [
                  'sceneNumber',
                  'title',
                  'narration',
                  'captionLines',
                  'visualKey',
                  'cameraMotion',
                  'transition',
                  'ambientEffect',
                  'sfxCue',
                ],
              },
            },
          },
          required: ['title', 'sourceNote', 'unverifiedNote', 'musicMood', 'scenes'],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text);
    const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes.slice(0, 4) : [];
    const fallbackDemo = buildDemoAnimatedStory(rawTopic, language, mood);
    const usedVisuals = new Set<VisualKey>();

    const normalizedScenes = [0, 1, 2, 3].map((idx) => {
      const candidate =
        rawScenes[idx] && typeof rawScenes[idx] === 'object'
          ? (rawScenes[idx] as Record<string, unknown>)
          : null;
      const demoScene = fallbackDemo.scenes[idx];

      let visualKey: VisualKey =
        candidate &&
        typeof candidate.visualKey === 'string' &&
        (VALID_VISUAL_KEYS as readonly string[]).includes(candidate.visualKey)
          ? (candidate.visualKey as VisualKey)
          : (demoScene.visualKey as VisualKey);

      if (usedVisuals.has(visualKey)) {
        const nextUnused = VALID_VISUAL_KEYS.find((k) => !usedVisuals.has(k));
        if (nextUnused) visualKey = nextUnused;
      }
      usedVisuals.add(visualKey);

      const cameraMotion =
        candidate &&
        typeof candidate.cameraMotion === 'string' &&
        (VALID_CAMERA_MOTIONS as readonly string[]).includes(candidate.cameraMotion)
          ? candidate.cameraMotion
          : VALID_CAMERA_MOTIONS[idx];

      const transition =
        candidate &&
        typeof candidate.transition === 'string' &&
        (VALID_TRANSITIONS as readonly string[]).includes(candidate.transition)
          ? candidate.transition
          : VALID_TRANSITIONS[idx];

      const ambientEffect =
        candidate &&
        typeof candidate.ambientEffect === 'string' &&
        (VALID_AMBIENT_EFFECTS as readonly string[]).includes(candidate.ambientEffect)
          ? candidate.ambientEffect
          : VALID_AMBIENT_EFFECTS[idx];

      const sfxCue =
        candidate &&
        typeof candidate.sfxCue === 'string' &&
        (VALID_SFX_CUES as readonly string[]).includes(candidate.sfxCue)
          ? candidate.sfxCue
          : VALID_SFX_CUES[idx];

      const narration =
        candidate && typeof candidate.narration === 'string' && candidate.narration.trim()
          ? candidate.narration.trim()
          : demoScene.narration;

      const rawLines =
        candidate && Array.isArray(candidate.captionLines)
          ? candidate.captionLines
              .map((l) => String(l || '').trim())
              .filter(Boolean)
              .slice(0, 2)
          : [];

      return {
        sceneNumber: idx + 1,
        durationSec: 5 as const,
        title:
          candidate && typeof candidate.title === 'string' && candidate.title.trim()
            ? candidate.title.trim()
            : demoScene.title,
        narration,
        captionLines: rawLines.length > 0 ? rawLines : demoScene.captionLines,
        visualKey,
        cameraMotion,
        transition,
        ambientEffect,
        sfxCue,
      };
    });

    const normalizedMood =
      typeof parsed.musicMood === 'string' &&
      (VALID_MUSIC_MOODS as readonly string[]).includes(parsed.musicMood)
        ? parsed.musicMood
        : mood;

    return {
      status: 200,
      body: {
        demoMode: false,
        topic: rawTopic,
        language,
        title:
          typeof parsed.title === 'string' && parsed.title.trim()
            ? parsed.title.trim()
            : fallbackDemo.title,
        totalDurationSec: 20,
        musicMood: normalizedMood,
        sourceNote:
          typeof parsed.sourceNote === 'string' && parsed.sourceNote.trim()
            ? parsed.sourceNote.trim()
            : fallbackDemo.sourceNote,
        unverifiedNote:
          typeof parsed.unverifiedNote === 'string' && parsed.unverifiedNote.trim()
            ? parsed.unverifiedNote.trim()
            : fallbackDemo.unverifiedNote,
        scenes: normalizedScenes,
      },
    };
  } catch (err) {
    logGeminiHandlerError('handleShortsStory', err);
    const formatted = formatGeminiError(err);
    return { status: formatted.status, body: { error: formatted.message } };
  }
}

export async function handleShortsVoice(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const rawScenes = Array.isArray(body.scenes) ? body.scenes : [];
    const language: OutputLangCode =
      body.language === 'hi' || body.language === 'ur' || body.language === 'hinglish'
        ? body.language
        : 'en';

    const scenes = rawScenes
      .slice(0, 4)
      .map((item, idx) => {
        const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          sceneNumber: typeof obj.sceneNumber === 'number' ? obj.sceneNumber : idx + 1,
          narration: typeof obj.narration === 'string' ? obj.narration.trim().slice(0, 320) : '',
        };
      })
      .filter((s) => s.narration.length > 0);

    if (scenes.length === 0) {
      return {
        status: 400,
        body: { error: 'At least one scene narration is required to generate voice audio.' },
      };
    }

    const ttsAi = getGeminiTtsClient();
    if (!ttsAi) {
      return {
        status: 200,
        body: {
          voiceMode: 'demo',
          language,
          demoNotice:
            'Demo Voice Mode: Server GEMINI_API_KEY is not configured. Playing synchronized device voice narration (if supported) + synthesized ambient soundtrack.',
          clips: [],
        },
      };
    }

    const styleByLang: Record<OutputLangCode, string> = {
      hi: 'Calm, respectful, warm Indian Hindi documentary narrator with clear pronunciation, paced cleanly to finish within 4.5 seconds.',
      ur: 'Dignified, warm, articulate Urdu historical documentary narrator with refined Talaffuz, paced cleanly to finish within 4.5 seconds.',
      hinglish:
        'Warm, clear, respectful Hinglish documentary narrator, paced cleanly to finish within 4.5 seconds.',
      en: 'Calm, dignified, cinematic historical documentary narrator, paced cleanly to finish within 4.5 seconds.',
    };

    const voiceNameByLang: Record<OutputLangCode, string> = {
      hi: 'Charon',
      ur: 'Charon',
      hinglish: 'Kore',
      en: 'Charon',
    };

    const clipPromises = scenes.map(async (scene) => {
      try {
        const response = await ttsAi.models.generateContent({
          model: GEMINI_TTS_MODEL_NAME,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: scene.narration,
                  speechMetadata: {
                    style: styleByLang[language],
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceNameByLang[language],
                },
              },
            },
          },
        });

        const base64Audio =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          return {
            sceneNumber: scene.sceneNumber,
            mimeType: 'audio/wav',
            audioBase64: base64Audio,
          };
        }
        return null;
      } catch (clipErr) {
        console.warn(`TTS generation failed for scene ${scene.sceneNumber}:`, clipErr);
        return null;
      }
    });

    const resolved = (await Promise.all(clipPromises)).filter(
      (c): c is { sceneNumber: number; mimeType: string; audioBase64: string } => c !== null
    );

    if (resolved.length === 0) {
      return {
        status: 200,
        body: {
          voiceMode: 'demo',
          language,
          demoNotice:
            'Demo Voice Mode: AI voice narration is temporarily unavailable right now. Playing synchronized device narration + synthesized soundtrack.',
          clips: [],
        },
      };
    }

    return {
      status: 200,
      body: {
        voiceMode: 'ai_tts',
        language,
        clips: resolved,
      },
    };
  } catch (err) {
    console.error('Error in handleShortsVoice:', err);
    return {
      status: 200,
      body: {
        voiceMode: 'demo',
        demoNotice:
          'Demo Voice Mode: Could not reach AI voice synthesis. Playing synchronized device voice + soundtrack.',
        clips: [],
      },
    };
  }
}
