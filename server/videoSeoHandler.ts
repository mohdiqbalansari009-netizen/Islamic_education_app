import { Type } from '@google/genai';
import {
  formatGeminiError,
  GEMINI_MODEL_NAME,
  generateWithRetry,
  getGeminiClient,
  logGeminiHandlerError,
  parseModelJson,
} from './geminiService.ts';
import type { HandlerResult } from './handlers.ts';

type OutputLangCode = 'hi' | 'ur' | 'en' | 'hinglish';
type ContentMode = 'story' | 'quotes';

export interface SeoTitleItem {
  title: string;
  angle: string;
}

export interface BilingualLanguageSeoPack {
  language: 'hi' | 'ur';
  primaryTitle: string;
  alternativeTitles: SeoTitleItem[];
  twoSecondHook: string;
  description: string;
  hashtags: string[];
  searchKeywords: string[];
  tags: string[];
}

export interface ShortsOptimizationSummary {
  openingHookHi: string;
  openingHookUr: string;
  detectedCategory: string;
  audienceFocus: string;
  matchedTrendingKeywords: string[];
  discoverabilityTips: string[];
}

interface VideoSeoBundle {
  format: 'shorts' | 'long';
  titles: SeoTitleItem[];
  description: string;
  hashtags: string[];
  tags: string[];
  thumbnailTexts: string[];
  trendingKeywords: string[];
  hindi: BilingualLanguageSeoPack;
  urdu: BilingualLanguageSeoPack;
  shortsOptimization: ShortsOptimizationSummary;
}

type IslamicTopicCategory =
  | 'quran'
  | 'hadith'
  | 'seerat'
  | 'islamic_history'
  | 'makkah_madinah'
  | 'quotes_naseehat';

interface TopicProfile {
  category: IslamicTopicCategory;
  categoryLabel: string;
  audienceFocus: string;
  hiHashtagsShorts: string[];
  hiHashtagsLong: string[];
  urHashtagsShorts: string[];
  urHashtagsLong: string[];
  hiKeywords: string[];
  urKeywords: string[];
  hiTags: string[];
  urTags: string[];
  matchedTrending: string[];
  hiHook: string;
  urHook: string;
}

export function detectIslamicTopicProfile(params: {
  topic: string;
  title?: string;
  contentMode?: ContentMode;
  visualThemes?: string[];
  sceneContext?: string[];
}): TopicProfile {
  const combined = [
    params.topic,
    params.title || '',
    ...(params.visualThemes || []),
    ...(params.sceneContext || []),
  ]
    .join(' ')
    .toLowerCase();

  const isQuran =
    /quran|qur'an|surah|ayah|ayat|luqman|लुकमान|क़ुरआन|कुरान|आयत|सूरह|قرآن|سورہ|آیت|لقمان/.test(
      combined
    );
  const isSeerat =
    /seerat|sirah|nabi|rasool|prophet|muhammad|hijrah|hijrat|farewell|khutba|सीरत|नबी|रसूल|हिजरत|سیرت|نبی|رسول|ہجرت/.test(
      combined
    );
  const isHadith =
    /hadith|hadees|bukhari|muslim|sunnah|हदीस|बुखारी|सुन्नत|حدیث|بخاری|سنت/.test(combined);
  const isHistory =
    params.contentMode === 'story' ||
    /history|badr|uhud|khandaq|makkah conquest|fatah|hikmah|baghdad|umar|abu bakr|uthman|ali|hudaybiyyah|tariq|salahuddin|इतिहास|बद्र|ग़ज़वा|वाक़िया|बैतुल|उमर|تاریخ|بدر|غزوہ|واقعہ/.test(
      combined
    );
  const isMakkahMadinah =
    /makkah|mecca|kaaba|madinah|madina|nabawi|green dome|gumbad|aqsa|haram|मक्का|काबा|मदीना|नबवी|गुंबद|अक़्सा|مکہ|کعبہ|مدینہ|نبوی|گنبد/.test(
      combined
    );

  if (isQuran) {
    return {
      category: 'quran',
      categoryLabel: 'Quran Reflection & Translation',
      audienceFocus:
        'Viewers searching for authentic Quranic verses, Hindi/Urdu meaning, and calm spiritual reminders.',
      hiHashtagsShorts: ['#Shorts', '#QuranInHindi', '#QuranReflection', '#DeenWithIqbal', '#IslamicQuotes'],
      hiHashtagsLong: ['#QuranInHindi', '#QuranTranslation', '#QuranReflection', '#DeenWithIqbal', '#IslamicReminder'],
      urHashtagsShorts: ['#Shorts', '#QuranUrdu', '#QuranReflection', '#DeenWithIqbal', '#IslamicShorts'],
      urHashtagsLong: ['#QuranTranslationUrdu', '#QuranReflection', '#DeenWithIqbal', '#IslamicWisdom'],
      hiKeywords: [
        'क़ुरआन की आयत हिंदी में',
        'quran reflection in hindi',
        'quran translation hindi',
        'क़ुरआन का पैग़ाम',
        'surah reflection hindi',
        'islamic reminder hindi',
        'deen with iqbal',
      ],
      urKeywords: [
        'قرآن کی آیت اردو ترجمہ',
        'قرآن کا پیغام',
        'quran reflection urdu',
        'quran quotes in urdu',
        'islamic reminder urdu',
        'دین ود اقبال',
        'deen with iqbal',
      ],
      hiTags: [
        'Deen with Iqbal',
        'Quran in Hindi',
        'Quran reflection Hindi',
        'Quranic ayat translation',
        'क़ुरआन हिंदी अनुवाद',
        'इस्लामी पैग़ाम',
        'Islamic shorts Hindi',
        'Quran teaching Hindi',
        'Hidayat aur Sukoon',
        'authentic Quran reminder',
      ],
      urTags: [
        'Deen with Iqbal',
        'Quran translation Urdu',
        'Quran reflection Urdu',
        'قرآن اردو ترجمہ',
        'قرآنی آیات',
        'Urdu Islamic shorts',
        'Quranic reminders Urdu',
        'Islamic quotes Urdu',
        'دینی معلومات اردو',
        'authentic Quran message',
      ],
      matchedTrending: [
        'quran reflection in hindi',
        'quran translation urdu shorts',
        'quranic ayat meaning',
        'deen with iqbal quran',
      ],
      hiHook: 'क़ुरआन की यह आयत दिल के बोझ को हल्का कर देगी — 2 सेकंड रुककर पढ़ें।',
      urHook: 'قرآن کی یہ آیت دل کو سکون بخش دے گی — صرف 2 سیکنڈ رک کر پڑھیں۔',
    };
  }

  if (isSeerat) {
    return {
      category: 'seerat',
      categoryLabel: 'Seerat-un-Nabi ﷺ & Sunnah',
      audienceFocus:
        'Viewers seeking authentic Seerat-un-Nabi ﷺ lessons, mercy, character, and Madinah heritage.',
      hiHashtagsShorts: ['#Shorts', '#SeeratUnNabi', '#Madinah', '#DeenWithIqbal', '#IslamicHistory'],
      hiHashtagsLong: ['#SeeratUnNabi', '#IslamicHistoryHindi', '#Madinah', '#DeenWithIqbal', '#Sunnah'],
      urHashtagsShorts: ['#Shorts', '#SeeratUnNabi', '#MadinahSharif', '#DeenWithIqbal', '#IslamicShorts'],
      urHashtagsLong: ['#SeeratUnNabiUrdu', '#IslamicHistoryUrdu', '#MadinahSharif', '#DeenWithIqbal'],
      hiKeywords: [
        'सीरत-उन-नबी हिंदी में',
        'seerat un nabi in hindi',
        'नबी ﷺ की शिक्षाएं',
        'मदीना शरीफ़ इतिहास',
        'islamic history hindi',
        'sunnah reminders hindi',
        'deen with iqbal',
      ],
      urKeywords: [
        'سیرت النبی ﷺ اردو',
        'نبی کریم ﷺ کی تعلیمات',
        'seerat un nabi urdu',
        'مدینہ منورہ کی تاریخ',
        'islamic history urdu',
        'سنت نبوی ﷺ',
        'deen with iqbal',
      ],
      hiTags: [
        'Deen with Iqbal',
        'Seerat un Nabi Hindi',
        'सीरत-उन-नबी ﷺ',
        'Prophet Muhammad teachings Hindi',
        'Madinah history Hindi',
        'Islamic history shorts',
        'Sunnah lessons',
        'Islamic reminders Hindi',
        'authentic Seerah',
      ],
      urTags: [
        'Deen with Iqbal',
        'Seerat un Nabi Urdu',
        'سیرت النبی ﷺ',
        'اسوہ حسنہ اردو',
        'Madinah Sharif history',
        'Islamic shorts Urdu',
        'Sunnah reminders Urdu',
        'مستند اسلامی تاریخ',
      ],
      matchedTrending: [
        'seerat un nabi in hindi',
        'seerat un nabi urdu shorts',
        'madinah masjid nabawi',
        'deen with iqbal seerat',
      ],
      hiHook: 'सीरत-उन-नबी ﷺ का यह सच्चा सबक़ आज भी हमारी ज़िंदगी बदल सकता है।',
      urHook: 'سیرت النبی ﷺ کا یہ سچا سبق آج بھی ہماری زندگی سنوار سکتا ہے۔',
    };
  }

  if (isHadith) {
    return {
      category: 'hadith',
      categoryLabel: 'Authentic Hadith & Sunnah Wisdom',
      audienceFocus:
        'Viewers looking for verified Sahih Hadith teachings on character, kindness, and daily life.',
      hiHashtagsShorts: ['#Shorts', '#SahihHadith', '#IslamicQuotes', '#DeenWithIqbal', '#Deeniyat'],
      hiHashtagsLong: ['#SahihHadith', '#HadithInHindi', '#IslamicTeachings', '#DeenWithIqbal'],
      urHashtagsShorts: ['#Shorts', '#SahihHadith', '#HadithUrdu', '#DeenWithIqbal', '#IslamicShorts'],
      urHashtagsLong: ['#SahihHadithUrdu', '#HadithShareef', '#DeenWithIqbal', '#IslamicWisdom'],
      hiKeywords: [
        'सहीह हदीस हिंदी में',
        'sahih hadith in hindi',
        'हदीस शरीफ़ हिंदी अनुवाद',
        'islamic hadith shorts',
        'deeniyat hindi',
        'अच्छे अख़लाक़ हदीस',
        'deen with iqbal',
      ],
      urKeywords: [
        'صحیح حدیث اردو ترجمہ',
        'حدیث شریف اردو',
        'sahih hadith in urdu',
        'islamic hadith shorts urdu',
        'نبی ﷺ کی حدیث',
        'دینی باتیں اردو',
        'deen with iqbal',
      ],
      hiTags: [
        'Deen with Iqbal',
        'Sahih Hadith Hindi',
        'सहीह हदीस हिंदी',
        'Hadith reminder shorts',
        'Sahih Bukhari Hindi',
        'Islamic teachings Hindi',
        'Deeniyat',
        'authentic Hadith quotes',
      ],
      urTags: [
        'Deen with Iqbal',
        'Sahih Hadith Urdu',
        'صحیح حدیث اردو',
        'حدیث نبوی ﷺ',
        'Sahih Bukhari Urdu',
        'Urdu Islamic shorts',
        'authentic Hadith reminder',
      ],
      matchedTrending: [
        'sahih hadith in hindi',
        'hadith shareef urdu shorts',
        'authentic islamic reminder',
      ],
      hiHook: 'एक सहीह हदीस जो हमारे अख़लाक़ और रोज़मर्रा की ज़िंदगी को रोशन कर देगी।',
      urHook: 'ایک صحیح حدیث جو ہمارے اخلاق اور روزمرہ زندگی کو روشن کر دے گی۔',
    };
  }

  if (isHistory) {
    return {
      category: 'islamic_history',
      categoryLabel: 'Authentic Islamic History',
      audienceFocus:
        'Viewers interested in true historical events from Islamic civilization, Sahaba, and lessons from history.',
      hiHashtagsShorts: ['#Shorts', '#IslamicHistory', '#IslamicShorts', '#DeenWithIqbal', '#IslamicGyan'],
      hiHashtagsLong: ['#IslamicHistory', '#IslamicHistoryHindi', '#IslamicDocumentary', '#DeenWithIqbal'],
      urHashtagsShorts: ['#Shorts', '#IslamicHistoryUrdu', '#IslamicShorts', '#DeenWithIqbal', '#IslamiTarikh'],
      urHashtagsLong: ['#IslamicHistoryUrdu', '#IslamiTarikh', '#UrduDocumentary', '#DeenWithIqbal'],
      hiKeywords: [
        'इस्लामी इतिहास हिंदी में',
        'islamic history in hindi',
        'सच्चा इस्लामी वाक़िया',
        'islamic history shorts hindi',
        'इस्लामिक ज्ञान हिंदी',
        'authentic islamic story',
        'deen with iqbal',
      ],
      urKeywords: [
        'اسلامی تاریخ اردو',
        'سچا اسلامی واقعہ',
        'islamic history in urdu',
        'islamic history shorts urdu',
        'تاریخ اسلام کے سبق',
        'مستند اسلامی کہانی',
        'deen with iqbal',
      ],
      hiTags: [
        'Deen with Iqbal',
        'Islamic history Hindi',
        'इस्लामी इतिहास',
        'सच्चा इस्लामी वाक़िया',
        'Islamic history shorts',
        'Islamic documentary Hindi',
        'Islamic Gyan',
        'Muslim heritage Hindi',
      ],
      urTags: [
        'Deen with Iqbal',
        'Islamic history Urdu',
        'اسلامی تاریخ اردو',
        'سچا اسلامی واقعہ',
        'Islami tarikh shorts',
        'Urdu Islamic documentary',
        'مستند اسلامی تاریخ',
      ],
      matchedTrending: [
        'islamic history in hindi',
        'islamic history urdu shorts',
        'true islamic historical events',
      ],
      hiHook: 'इस्लामी इतिहास का यह सच्चा वाक़िया हर दौर के लिए एक बड़ा सबक़ है।',
      urHook: 'اسلامی تاریخ کا یہ سچا واقعہ ہر دور کے لیے ایک عظیم سبق ہے۔',
    };
  }

  if (isMakkahMadinah) {
    return {
      category: 'makkah_madinah',
      categoryLabel: 'Makkah & Madinah Spiritual Reflection',
      audienceFocus:
        'Viewers drawn to serene visuals of Kaaba Shareef, Masjid-e-Nabawi, and peaceful Islamic reminders.',
      hiHashtagsShorts: ['#Shorts', '#Makkah', '#Madinah', '#DeenWithIqbal', '#IslamicShorts'],
      hiHashtagsLong: ['#Makkah', '#Madinah', '#MasjidNabawi', '#DeenWithIqbal', '#IslamicReminders'],
      urHashtagsShorts: ['#Shorts', '#Makkah', '#Madinah', '#DeenWithIqbal', '#IslamicStatus'],
      urHashtagsLong: ['#MakkahSharif', '#MadinahSharif', '#MasjidENabawi', '#DeenWithIqbal'],
      hiKeywords: [
        'मक्का मदीना वीडियो',
        'makkah madinah status hindi',
        'काबा शरीफ़ विज़ुअल',
        'मस्जिद-ए-नबवी मदीना',
        'islamic sukoon video hindi',
        'deen with iqbal',
      ],
      urKeywords: [
        'مکہ مدینہ ویڈیو',
        'خانہ کعبہ اور مسجد نبوی',
        'makkah madinah status urdu',
        'گنبد خضرا مدینہ',
        'islamic sukoon urdu',
        'deen with iqbal',
      ],
      hiTags: [
        'Deen with Iqbal',
        'Makkah Madinah video',
        'Kaaba Sharif',
        'Masjid e Nabawi',
        'मक्का मदीना स्टेटस',
        'Islamic shorts Hindi',
        'Sukoon Islamic reminder',
      ],
      urTags: [
        'Deen with Iqbal',
        'Makkah Madinah status Urdu',
        'مکہ مدینہ ویڈیو',
        'مسجد نبوی مدینہ',
        'Green Dome Madinah',
        'Islamic quotes Urdu',
      ],
      matchedTrending: [
        'makkah madinah status',
        'masjid e nabawi shorts',
        'kaaba sharif reminder',
      ],
      hiHook: 'मक्का और मदीना की रूहानी फ़िज़ा के साथ दिल को सुकून देने वाला पैग़ाम।',
      urHook: 'مکہ اور مدینہ کے روحانی مناظر کے ساتھ دل کو سکون دینے والا پیغام۔',
    };
  }

  return {
    category: 'quotes_naseehat',
    categoryLabel: 'Islamic Quotes & Naseehat',
    audienceFocus:
      'Viewers looking for heartfelt Islamic quotes, Sabr, Shukr, Namaz reminders, and Hindi-Urdu Naseehat.',
    hiHashtagsShorts: ['#Shorts', '#IslamicQuotes', '#IslamicShorts', '#DeenWithIqbal', '#Sukoon'],
    hiHashtagsLong: ['#IslamicQuotes', '#IslamicReminders', '#DeenWithIqbal', '#HindiIslamicQuotes'],
    urHashtagsShorts: ['#Shorts', '#UrduIslamicQuotes', '#IslamicShorts', '#DeenWithIqbal', '#Naseehat'],
    urHashtagsLong: ['#UrduIslamicQuotes', '#IslamicNaseehat', '#DeenWithIqbal', '#UrduReminders'],
    hiKeywords: [
      'इस्लामी कोट्स हिंदी में',
      'islamic quotes in hindi',
      'अनमोल इस्लामी नसीहत',
      'दिल को सुकून इस्लामी पैग़ाम',
      'islamic reminders hindi',
      'sabr aur shukr quotes hindi',
      'deen with iqbal',
    ],
    urKeywords: [
      'اسلامی اقوال اردو میں',
      'خوبصورت اسلامی نصیحت',
      'islamic quotes in urdu',
      'urdu islamic shorts',
      'دل کا سکون اسلامی پیغام',
      'صبر اور شکر نصیحت',
      'deen with iqbal',
    ],
    hiTags: [
      'Deen with Iqbal',
      'Islamic quotes Hindi',
      'इस्लामी नसीहत हिंदी',
      'Islamic shorts Hindi',
      'Islamic reminders',
      'Sabr aur Shukr',
      'Sukoon Islamic video',
      'Deeniyat',
    ],
    urTags: [
      'Deen with Iqbal',
      'Islamic quotes Urdu',
      'اسلامی اقوال اردو',
      'اسلامی نصیحت اردو',
      'Urdu Islamic shorts',
      'Islamic reminders Urdu',
      'دل کا سکون',
    ],
    matchedTrending: [
      'islamic quotes in hindi',
      'urdu islamic quotes shorts',
      'islamic naseehat reminder',
    ],
    hiHook: 'ज़िंदगी की भागदौड़ में बस 2 सेकंड रुकें — यह नसीहत दिल को सुकून देगी।',
    urHook: 'زندگی کی مصروفیت میں بس 2 سیکنڈ رکیں — یہ نصیحت دل کو سکون دے گی۔',
  };
}

function normalizeHashtag(raw: string): string {
  const cleaned = raw.trim().replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '');
  return cleaned ? `#${cleaned}` : '';
}

function containsDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

function containsUrduArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

/**
 * Ensures focused, non-spammy hashtags: strictly 3-5 hashtags for Shorts (including #Shorts)
 * and 4-5 focused hashtags for Long videos, with zero misleading or stuffed tags.
 */
export function ensureFocusedHashtags(
  items: unknown,
  fallbackPool: string[],
  format: 'shorts' | 'long'
): string[] {
  const minCount = 3;
  const maxCount = 5;
  const result: string[] = [];
  const seen = new Set<string>();

  const pushTag = (raw: string) => {
    const formatted = normalizeHashtag(raw);
    if (!formatted || formatted.length < 3 || formatted.length > 34) return;
    // Block spammy/clickbait hashtags
    if (/viral|trending100|guaranteed|fyp|explorepage/i.test(formatted)) return;
    const key = formatted.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(formatted);
    }
  };

  if (format === 'shorts') {
    pushTag('#Shorts');
  }

  if (Array.isArray(items)) {
    for (const item of items) {
      if (typeof item === 'string') pushTag(item);
      if (result.length >= maxCount) break;
    }
  }

  for (const fallback of fallbackPool) {
    if (result.length >= maxCount) break;
    if (result.length < minCount || fallback.toLowerCase() === '#deenwithiqbal') {
      pushTag(fallback);
    }
  }

  // Ensure #DeenWithIqbal is present cleanly within the 3-5 limit
  if (!seen.has('#deenwithiqbal')) {
    if (result.length >= maxCount) {
      result[result.length - 1] = '#DeenWithIqbal';
    } else {
      result.push('#DeenWithIqbal');
    }
  }

  return result.slice(0, maxCount);
}

export function ensureCleanList(
  items: unknown,
  fallback: string[],
  minCount: number,
  maxCount: number,
  maxTotalChars?: number
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  let totalChars = 0;

  const add = (val: string) => {
    const clean = val.trim().replace(/^#+/, '');
    if (!clean || clean.length < 2) return;
    if (/guaranteed viral|100% viral|algorithm hack/i.test(clean)) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    if (maxTotalChars && totalChars + clean.length + 2 > maxTotalChars) return;
    seen.add(key);
    out.push(clean);
    totalChars += clean.length + 2;
  };

  if (Array.isArray(items)) {
    for (const item of items) {
      if (typeof item === 'string') add(item);
      if (out.length >= maxCount) break;
    }
  }
  for (const fb of fallback) {
    if (out.length >= minCount) break;
    add(fb);
  }
  return out.slice(0, maxCount);
}

function trimShortTitle(raw: string, maxLen = 78): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trim()}…`;
}

export function buildBilingualDemoSeoBundle(params: {
  topic: string;
  title?: string;
  contentMode: ContentMode;
  format: 'shorts' | 'long';
  sceneTitles?: string[];
  sceneCaptions?: string[];
  visualThemes?: string[];
  durationSec?: number;
}): VideoSeoBundle {
  const {
    topic,
    title = '',
    contentMode,
    format,
    sceneTitles = [],
    sceneCaptions = [],
    visualThemes = [],
    durationSec = format === 'shorts' ? 30 : 120,
  } = params;

  const isShorts = format === 'shorts';
  const isQuotes = contentMode === 'quotes';
  const cleanTopic = topic.trim().slice(0, 58);
  const displayTitle = (title.trim() || cleanTopic).slice(0, 62);
  const profile = detectIslamicTopicProfile({
    topic,
    title,
    contentMode,
    visualThemes,
    sceneContext: [...sceneTitles, ...sceneCaptions],
  });

  const chapterLinesHi =
    sceneTitles.length > 0
      ? sceneTitles
          .slice(0, 6)
          .map((st, idx) => `0:${String(idx * (isQuotes ? 6 : 5)).padStart(2, '0')} — ${st}`)
          .join('\n')
      : isQuotes
        ? '0:00 — शुरुआत और मुख्य नसीहत\n0:12 — दिल को छूने वाला पैग़ाम\n0:24 — ज़िंदगी में अमल की बात'
        : '0:00 — ऐतिहासिक पृष्ठभूमि\n0:15 — मुख्य घटना\n0:35 — हमारे लिए सबक़';

  const chapterLinesUr =
    sceneTitles.length > 0
      ? sceneTitles
          .slice(0, 6)
          .map((st, idx) => `0:${String(idx * (isQuotes ? 6 : 5)).padStart(2, '0')} — ${st}`)
          .join('\n')
      : isQuotes
        ? '0:00 — آغاز اور خاص نصیحت\n0:12 — دل کو چھو لینے والا پیغام\n0:24 — عمل کی دعوت'
        : '0:00 — تاریخی پس منظر\n0:15 — اہم موڑ\n0:35 — ہمارے لیے سبق';

  const hiHashtags = ensureFocusedHashtags(
    isShorts ? profile.hiHashtagsShorts : profile.hiHashtagsLong,
    profile.hiHashtagsShorts,
    format
  );
  const urHashtags = ensureFocusedHashtags(
    isShorts ? profile.urHashtagsShorts : profile.urHashtagsLong,
    profile.urHashtagsShorts,
    format
  );

  // Extract a readable Hindi topic phrase if topic has Devanagari, else contextual Hindi phrasing
  const hiSubject = containsDevanagari(displayTitle) ? displayTitle : cleanTopic;
  const urSubject = containsUrduArabic(displayTitle)
    ? displayTitle
    : profile.category === 'quran'
      ? 'قرآنی پیغام اور حکمت'
      : profile.category === 'seerat'
        ? 'سیرت النبی ﷺ کا خوبصورت سبق'
        : profile.category === 'hadith'
          ? 'صحیح حدیث کی روشنی'
          : profile.category === 'islamic_history'
            ? 'اسلامی تاریخ کا سچا واقعہ'
            : profile.category === 'makkah_madinah'
              ? 'مکہ اور مدینہ کا روحانی پیغام'
              : 'خوبصورت اسلامی نصیحت';

  const hindiPrimaryTitle = isShorts
    ? trimShortTitle(`${hiSubject} | दिल को सुकून देने वाला पैग़ाम #Shorts`, 72)
    : trimShortTitle(`${hiSubject} | प्रामाणिक इस्लामी संदेश — Deen with Iqbal`, 86);

  const hindiAlternativeTitles: SeoTitleItem[] = isShorts
    ? [
        {
          title: trimShortTitle(`${hiSubject} — ज़िंदगी का अनमोल सबक़ | Deen with Iqbal`, 74),
          angle: 'भावनात्मक व रिलेटेबल',
        },
        {
          title: trimShortTitle(
            isQuotes
              ? `${hiSubject} की ख़ूबसूरत इस्लामी नसीहत #Shorts`
              : `${hiSubject}: सच्चे इस्लामी इतिहास का सबक़ #Shorts`,
            74
          ),
          angle: 'YouTube Search केंद्रित',
        },
        {
          title: trimShortTitle(`दिल को सुकून देने वाली बात — ${hiSubject}`, 74),
          angle: 'शॉर्ट्स फ़ीड हुक',
        },
      ]
    : [
        {
          title: trimShortTitle(`${hiSubject} — आसान हिंदी में पूरा संदेश और सबक़`, 86),
          angle: 'सर्च डिस्कवरी',
        },
        {
          title: trimShortTitle(
            isQuotes
              ? `${hiSubject}: दिल को सुकून देने वाली इस्लामी नसीहतें | Deen with Iqbal`
              : `${hiSubject}: इस्लामी इतिहास का प्रामाणिक वाक़िया और सीख`,
            86
          ),
          angle: 'गहन चिंतन व सीख',
        },
        {
          title: trimShortTitle(`${hiSubject} | शांत विज़ुअल्स के साथ इस्लामी रिमाइंडर`, 86),
          angle: 'ब्राउज़ व सुझाव',
        },
      ];

  const urduPrimaryTitle = isShorts
    ? trimShortTitle(`${urSubject} | دل کو سکون دینے والا پیغام #Shorts`, 72)
    : trimShortTitle(`${urSubject} | مستند اسلامی پیغام — Deen with Iqbal`, 86);

  const urduAlternativeTitles: SeoTitleItem[] = isShorts
    ? [
        {
          title: trimShortTitle(`${urSubject} — زندگی کا قیمتی سبق | Deen with Iqbal`, 74),
          angle: 'جذباتی اور دلکش',
        },
        {
          title: trimShortTitle(
            isQuotes
              ? `${urSubject} | خوبصورت اسلامی نصیحت #Shorts`
              : `${urSubject} | اسلامی تاریخ کا مستند سبق #Shorts`,
            74
          ),
          angle: 'یوٹیوب سرچ',
        },
        {
          title: trimShortTitle(`دل کو سکون دینے والی بات — ${urSubject}`, 74),
          angle: 'شارٹس فیڈ ہک',
        },
      ]
    : [
        {
          title: trimShortTitle(`${urSubject} — آسان اردو میں مکمل پیغام اور سبق`, 86),
          angle: 'سرچ ڈسکوری',
        },
        {
          title: trimShortTitle(
            isQuotes
              ? `${urSubject}: دل کو سکون دینے والی اسلامی نصیحتیں | Deen with Iqbal`
              : `${urSubject}: اسلامی تاریخ کا سچا واقعہ اور اہم سبق`,
            86
          ),
          angle: 'گہرا مطالعہ',
        },
        {
          title: trimShortTitle(`${urSubject} | حسین مناظر کے ساتھ اسلامی پیغام`, 86),
          angle: 'براؤز فیچر',
        },
      ];

  const visualLineHi =
    visualThemes.length > 0
      ? `इस वीडियो में ${visualThemes.slice(0, 3).join(', ')} के शांत दृश्यों के साथ संदेश प्रस्तुत किया गया है।`
      : 'इस वीडियो में शांत इस्लामी दृश्यों और मधुर बैकग्राउंड संगीत के साथ संदेश प्रस्तुत किया गया है।';

  const visualLineUr =
    visualThemes.length > 0
      ? `اس ویڈیو میں ${visualThemes.slice(0, 3).join('، ')} کے پرسکون مناظر کے ساتھ پیغام پیش کیا گیا ہے۔`
      : 'اس ویڈیو میں پرسکون اسلامی مناظر اور ہلکی موسیقی کے ساتھ پیغام پیش کیا گیا ہے۔';

  const hindiDescription = isShorts
    ? `${profile.hiHook}\n"${hiSubject}" पर यह संक्षिप्त और प्रामाणिक इस्लामी संदेश दिल को सुकून और सही दिशा देने के लिए है।\n\n${visualLineHi}\nअगर यह संदेश आपके दिल को छुए तो इसे अपने परिवार और दोस्तों के साथ ज़रूर शेयर करें।\n\nचैनल: Deen with Iqbal\n\n${hiHashtags.join(' ')}`
    : `${profile.hiHook}\nइस वीडियो में "${hiSubject}" के विषय पर प्रामाणिक इस्लामी संदेश और व्यावहारिक सबक़ सरल हिंदी में प्रस्तुत किए गए हैं।\n\n${visualLineHi}\n\nप्रमुख हिस्से (${durationSec}s):\n${chapterLinesHi}\n\nअधिक प्रामाणिक इस्लामी इतिहास, क़ुरआन और नसीहत के लिए Deen with Iqbal से जुड़े रहें।\n\n${hiHashtags.join(' ')}`;

  const urduDescription = isShorts
    ? `${profile.urHook}\n"${urSubject}" پر یہ مختصر اور مستند اسلامی پیغام دل کے سکون اور رہنمائی کے لیے پیش کیا گیا ہے۔\n\n${visualLineUr}\nاگر یہ پیغام پسند آئے تو صدقۂ جاریہ کی نیت سے اپنے احباب کے ساتھ ضرور شیئر کریں۔\n\nچینل: Deen with Iqbal\n\n${urHashtags.join(' ')}`
    : `${profile.urHook}\nاس ویڈیو میں "${urSubject}" کے موضوع پر مستند اسلامی پیغام اور عملی اسباق آسان اردو میں بیان کیے گئے ہیں۔\n\n${visualLineUr}\n\nاہم حصے (${durationSec}s):\n${chapterLinesUr}\n\nمزید مستند اسلامی تاریخ، قرآن اور نصیحت کے لیے Deen with Iqbal کو سبسکرائب کریں۔\n\n${urHashtags.join(' ')}`;

  const hiTags = ensureCleanList(
    [`${cleanTopic} hindi`, `${cleanTopic} ${isShorts ? 'shorts' : 'video'}`, ...profile.hiTags],
    profile.hiTags,
    8,
    14,
    440
  );

  const urTags = ensureCleanList(
    [`${cleanTopic} urdu`, `${urSubject}`, ...profile.urTags],
    profile.urTags,
    8,
    14,
    440
  );

  const hindiPack: BilingualLanguageSeoPack = {
    language: 'hi',
    primaryTitle: hindiPrimaryTitle,
    alternativeTitles: hindiAlternativeTitles,
    twoSecondHook: profile.hiHook,
    description: hindiDescription,
    hashtags: hiHashtags,
    searchKeywords: profile.hiKeywords.slice(0, 8),
    tags: hiTags,
  };

  const urduPack: BilingualLanguageSeoPack = {
    language: 'ur',
    primaryTitle: urduPrimaryTitle,
    alternativeTitles: urduAlternativeTitles,
    twoSecondHook: profile.urHook,
    description: urduDescription,
    hashtags: urHashtags,
    searchKeywords: profile.urKeywords.slice(0, 8),
    tags: urTags,
  };

  const shortsOptimization: ShortsOptimizationSummary = {
    openingHookHi: profile.hiHook,
    openingHookUr: profile.urHook,
    detectedCategory: profile.categoryLabel,
    audienceFocus: profile.audienceFocus,
    matchedTrendingKeywords: profile.matchedTrending,
    discoverabilityTips: [
      'पहले 2 सेकंड में मुख्य विचार स्क्रीन पर स्पष्ट दिखाएँ ताकि Shorts Feed में दर्शक स्क्रॉल न करें।',
      'केवल 3–5 विषय से जुड़े hashtags (#Shorts सहित) इस्तेमाल करें—अनावश्यक hashtags से बचें।',
      'डिस्क्रिप्शन की पहली 2 लाइनों में वीडियो का असली विषय और मुख्य कीवर्ड स्वाभाविक रूप से रखें।',
    ],
  };

  return {
    format,
    titles: [
      { title: hindiPack.primaryTitle, angle: 'मुख्य हिंदी टाइटल' },
      ...hindiPack.alternativeTitles,
      { title: urduPack.primaryTitle, angle: 'اہم اردو ٹائٹل' },
    ],
    description: hindiPack.description,
    hashtags: hiHashtags,
    tags: hiTags,
    thumbnailTexts: isQuotes
      ? ['दिल का सुकून', 'अनमोल इस्लामी नसीहत', 'ख़ूबसूरत पैग़ाम', 'एक बार ज़रूर पढ़ें']
      : ['सच्चा इस्लामी इतिहास', 'ईमान ताज़ा करने वाला सबक़', 'प्रामाणिक वाक़िया', 'इतिहास से सीख'],
    trendingKeywords: profile.matchedTrending,
    hindi: hindiPack,
    urdu: urduPack,
    shortsOptimization,
  };
}

function buildDemoVideoSeo(params: {
  topic: string;
  title: string;
  contentMode: ContentMode;
  language: OutputLangCode;
  sceneTitles: string[];
  sceneCaptions: string[];
  visualThemes: string[];
  durationSec: number;
  demoNotice: string;
}) {
  const {
    topic,
    title,
    contentMode,
    language,
    sceneTitles,
    sceneCaptions,
    visualThemes,
    durationSec,
    demoNotice,
  } = params;

  return {
    language,
    topic,
    contentMode,
    demoMode: true,
    demoNotice,
    shorts: buildBilingualDemoSeoBundle({
      topic,
      title,
      contentMode,
      format: 'shorts',
      sceneTitles,
      sceneCaptions,
      visualThemes,
      durationSec,
    }),
    long: buildBilingualDemoSeoBundle({
      topic,
      title,
      contentMode,
      format: 'long',
      sceneTitles,
      sceneCaptions,
      visualThemes,
      durationSec,
    }),
  };
}

export const BILINGUAL_LANG_PACK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    primaryTitle: { type: Type.STRING },
    alternativeTitles: {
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
    twoSecondHook: { type: Type.STRING },
    description: { type: Type.STRING },
    hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
    searchKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
    tags: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'primaryTitle',
    'alternativeTitles',
    'twoSecondHook',
    'description',
    'hashtags',
    'searchKeywords',
    'tags',
  ],
};

export const SHORTS_OPTIMIZATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    openingHookHi: { type: Type.STRING },
    openingHookUr: { type: Type.STRING },
    detectedCategory: { type: Type.STRING },
    audienceFocus: { type: Type.STRING },
    matchedTrendingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
    discoverabilityTips: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'openingHookHi',
    'openingHookUr',
    'detectedCategory',
    'audienceFocus',
    'matchedTrendingKeywords',
    'discoverabilityTips',
  ],
};

export function normalizeBilingualPack(
  raw: unknown,
  lang: 'hi' | 'ur',
  format: 'shorts' | 'long',
  fallback: BilingualLanguageSeoPack
): BilingualLanguageSeoPack {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

  const isScriptValid = (text: string) => {
    const clean = text.trim();
    if (clean.length < 4) return false;
    // Prevent Devanagari leaking into Urdu fields and Urdu leaking into Hindi titles/descriptions
    if (lang === 'ur' && containsDevanagari(clean)) return false;
    if (lang === 'hi' && containsUrduArabic(clean) && !containsDevanagari(clean)) return false;
    return true;
  };

  const primaryTitle =
    typeof obj.primaryTitle === 'string' && isScriptValid(obj.primaryTitle)
      ? trimShortTitle(obj.primaryTitle, format === 'shorts' ? 76 : 92)
      : fallback.primaryTitle;

  const rawAlts = Array.isArray(obj.alternativeTitles)
    ? obj.alternativeTitles
        .filter(
          (item): item is Record<string, unknown> =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof (item as Record<string, unknown>).title === 'string' &&
                isScriptValid(String((item as Record<string, unknown>).title))
            )
        )
        .map((item) => ({
          title: trimShortTitle(String(item.title), format === 'shorts' ? 76 : 92),
          angle:
            typeof item.angle === 'string' && item.angle.trim()
              ? item.angle.trim()
              : lang === 'ur'
                ? 'متبادل ٹائٹل'
                : 'वैकल्पिक टाइटल',
        }))
    : [];

  const alternativeTitles: SeoTitleItem[] = [...rawAlts];
  for (const fb of fallback.alternativeTitles) {
    if (alternativeTitles.length >= 3) break;
    if (!alternativeTitles.some((a) => a.title.toLowerCase() === fb.title.toLowerCase())) {
      alternativeTitles.push(fb);
    }
  }

  const twoSecondHook =
    typeof obj.twoSecondHook === 'string' && isScriptValid(obj.twoSecondHook)
      ? obj.twoSecondHook.trim()
      : fallback.twoSecondHook;

  const description =
    typeof obj.description === 'string' &&
    obj.description.trim().length > 25 &&
    isScriptValid(obj.description)
      ? obj.description.trim()
      : fallback.description;

  const hashtags = ensureFocusedHashtags(obj.hashtags, fallback.hashtags, format);
  const searchKeywords = ensureCleanList(obj.searchKeywords, fallback.searchKeywords, 5, 8);
  const tags = ensureCleanList(obj.tags, fallback.tags, 8, 15, 460);

  return {
    language: lang,
    primaryTitle,
    alternativeTitles: alternativeTitles.slice(0, 3),
    twoSecondHook,
    description,
    hashtags,
    searchKeywords,
    tags,
  };
}

export function normalizeShortsOptimization(
  raw: unknown,
  hindi: BilingualLanguageSeoPack,
  urdu: BilingualLanguageSeoPack,
  fallback: ShortsOptimizationSummary
): ShortsOptimizationSummary {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    openingHookHi:
      typeof obj.openingHookHi === 'string' &&
      obj.openingHookHi.trim().length > 6 &&
      !containsUrduArabic(obj.openingHookHi)
        ? obj.openingHookHi.trim()
        : hindi.twoSecondHook || fallback.openingHookHi,
    openingHookUr:
      typeof obj.openingHookUr === 'string' &&
      obj.openingHookUr.trim().length > 6 &&
      !containsDevanagari(obj.openingHookUr)
        ? obj.openingHookUr.trim()
        : urdu.twoSecondHook || fallback.openingHookUr,
    detectedCategory:
      typeof obj.detectedCategory === 'string' && obj.detectedCategory.trim()
        ? obj.detectedCategory.trim()
        : fallback.detectedCategory,
    audienceFocus:
      typeof obj.audienceFocus === 'string' && obj.audienceFocus.trim()
        ? obj.audienceFocus.trim()
        : fallback.audienceFocus,
    matchedTrendingKeywords: ensureCleanList(
      obj.matchedTrendingKeywords,
      fallback.matchedTrendingKeywords,
      2,
      6
    ),
    discoverabilityTips: ensureCleanList(
      obj.discoverabilityTips,
      fallback.discoverabilityTips,
      3,
      4
    ),
  };
}

export async function handleVideoSeo(body: unknown): Promise<HandlerResult> {
  try {
    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const topic = typeof payload.topic === 'string' ? payload.topic.trim() : '';
    const title = typeof payload.title === 'string' ? payload.title.trim() : topic;
    const contentMode: ContentMode = payload.contentMode === 'quotes' ? 'quotes' : 'story';
    const rawLang = typeof payload.language === 'string' ? payload.language : 'hi';
    const language: OutputLangCode =
      rawLang === 'hi' || rawLang === 'ur' || rawLang === 'en' || rawLang === 'hinglish'
        ? rawLang
        : 'hi';
    const sceneTitles = Array.isArray(payload.sceneTitles)
      ? payload.sceneTitles.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : [];
    const sceneCaptions = Array.isArray(payload.sceneCaptions)
      ? payload.sceneCaptions.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : [];
    const visualThemes = Array.isArray(payload.visualThemes)
      ? payload.visualThemes.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : [];
    const durationSec =
      typeof payload.durationSec === 'number' && Number.isFinite(payload.durationSec)
        ? Math.max(10, Math.round(payload.durationSec))
        : 60;

    if (!topic || topic.length < 2) {
      return { status: 400, body: { error: 'Please provide a video topic to generate YouTube SEO.' } };
    }

    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 200,
        body: buildDemoVideoSeo({
          topic,
          title,
          contentMode,
          language,
          sceneTitles,
          sceneCaptions,
          visualThemes,
          durationSec,
          demoNotice:
            'Built-in Smart Hindi + Urdu SEO Mode active (add GEMINI_API_KEY in server environment variables for live Gemini AI YouTube SEO).',
        }),
      };
    }

    const detectedProfile = detectIslamicTopicProfile({
      topic,
      title,
      contentMode,
      visualThemes,
      sceneContext: [...sceneTitles, ...sceneCaptions],
    });

    const bundleSchema = {
      type: Type.OBJECT,
      properties: {
        hindi: BILINGUAL_LANG_PACK_SCHEMA,
        urdu: BILINGUAL_LANG_PACK_SCHEMA,
        shortsOptimization: SHORTS_OPTIMIZATION_SCHEMA,
        thumbnailTexts: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['hindi', 'urdu', 'shortsOptimization', 'thumbnailTexts'],
    };

    const prompt = `You are generating authentic, high-discoverability BILINGUAL (Hindi + Urdu) YouTube SEO metadata for the Islamic channel "Deen with Iqbal".

VIDEO CONTEXT:
- Brand: Deen with Iqbal
- Content Type: ${contentMode === 'quotes' ? 'Bilingual Hindi + Urdu Islamic Quotes & Naseehat (Soft Music & Typography Only)' : 'Islamic History Visual Story (Soft Music & Captions Only)'}
- Topic: "${topic}"
- Video Title: "${title}"
- Detected Subject Category: ${detectedProfile.categoryLabel}
- Visual Scenes / Backgrounds: ${visualThemes.slice(0, 6).join(', ') || 'Sacred Islamic visuals (Makkah, Madinah, Islamic architecture)'}
- Actual Slide / Scene Highlights: ${sceneTitles.slice(0, 8).join(' | ') || 'Authentic Islamic Reflections'}
- Sample On-Screen Messages: ${sceneCaptions.slice(0, 4).join(' || ') || 'N/A'}
- Duration: ${durationSec} seconds

GENERATE BOTH "shorts" (9:16 YouTube Shorts) AND "long" (16:9 YouTube Video), AND FOR EACH FORMAT YOU MUST MANDATORILY PRODUCE BOTH "hindi" AND "urdu" PACKS:

1. HINDI SEO ("hindi"):
   - "primaryTitle": Short, catchy, honest YouTube Title in natural Devanagari Hindi (हिंदी). For Shorts: concise (40-68 chars), directly reflecting the video's true topic.
   - "alternativeTitles": EXACTLY 3 distinct alternative titles in Devanagari Hindi (each with a short Hindi "angle" label).
   - "twoSecondHook": Powerful opening hook for the first 2 seconds in Devanagari Hindi.
   - "description": Topic-grounded SEO Description in Devanagari Hindi. The FIRST 2 LINES must be compelling and immediately communicate the real value of the video. Mention "Deen with Iqbal". For long videos, include clean timestamps if relevant.
   - "hashtags": STRICTLY 3 to 5 relevant hashtags ONLY (for Shorts ALWAYS include #Shorts + #DeenWithIqbal + 1-3 strictly topic-matched hashtags). NO irrelevant, clickbait, or misleading hashtags.
   - "searchKeywords": 6 to 8 relevant Hindi & bilingual search phrases real viewers search on YouTube for this exact topic.
   - "tags": 10 to 14 clean, topic-relevant YouTube tags (no # symbol, total well under 450 characters, NO keyword stuffing).

2. URDU SEO ("urdu"):
   - "primaryTitle": Beautiful, natural YouTube Title strictly in Urdu script (اردو — ZERO Devanagari characters). Concise for Shorts (40-68 chars).
   - "alternativeTitles": EXACTLY 3 distinct alternative titles strictly in Urdu script (each with a short Urdu "angle" label).
   - "twoSecondHook": Compelling first 2-second opening hook strictly in Urdu script.
   - "description": Complete SEO Description strictly in Urdu script. First 2 lines must be impactful and directly aligned with the video. Mention "Deen with Iqbal".
   - "hashtags": STRICTLY 3 to 5 relevant hashtags ONLY (for Shorts include #Shorts + #DeenWithIqbal + 1-3 strictly topic-matched hashtags).
   - "searchKeywords": 6 to 8 relevant Urdu & searchable Islamic keywords matching this exact subject.
   - "tags": 10 to 14 clean, relevant YouTube tags for Urdu viewers (no stuffing).

3. SHORTS FEED OPTIMIZATION ("shortsOptimization"):
   - "openingHookHi": Crisp 2-second Hindi hook.
   - "openingHookUr": Crisp 2-second Urdu hook.
   - "detectedCategory": Specific subject category (e.g., Quran Reflection, Sahih Hadith, Seerat-un-Nabi ﷺ, Islamic History, Makkah & Madinah, Islamic Quotes & Naseehat).
   - "audienceFocus": 1 clear sentence describing the exact target audience.
   - "matchedTrendingKeywords": 3 to 5 trending search keywords ONLY if they genuinely match this video's real subject (never force unrelated trending terms).
   - "discoverabilityTips": 3 practical, honest tips to improve Search discoverability and Shorts Feed retention (NO algorithm tricks or guaranteed-viral claims).

4. "thumbnailTexts": 4 short, clean headline ideas (2-5 words each) matching the topic.

STRICT INTEGRITY RULES:
- Base EVERY word strictly on the real video topic, scenes, visuals, and message.
- Tailor keywords specifically to the actual subject (Islamic History vs Quran vs Hadith vs Quotes/Naseehat vs Seerat-un-Nabi ﷺ vs Makkah/Madinah).
- NEVER include fake Hadith, invented Quran citations, false religious claims, keyword stuffing, misleading hashtags, or "guaranteed viral" promises.`;

    try {
      const response = await generateWithRetry(ai, {
        model: GEMINI_MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior bilingual Hindi & Urdu YouTube SEO strategist for the Islamic educational channel "Deen with Iqbal". Always return accurate, respectful, non-spammy Hindi SEO and Urdu SEO optimized for YouTube Search and Shorts Feed discoverability.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              shorts: bundleSchema,
              long: bundleSchema,
            },
            required: ['shorts', 'long'],
          },
        },
      });

      const parsed = parseModelJson<Record<string, unknown>>(response.text);
      const demoFallback = buildDemoVideoSeo({
        topic,
        title,
        contentMode,
        language,
        sceneTitles,
        sceneCaptions,
        visualThemes,
        durationSec,
        demoNotice: '',
      });

      const normalizeBundle = (
        raw: unknown,
        format: 'shorts' | 'long',
        fallback: VideoSeoBundle
      ): VideoSeoBundle => {
        const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        const hindi = normalizeBilingualPack(obj.hindi, 'hi', format, fallback.hindi);
        const urdu = normalizeBilingualPack(obj.urdu, 'ur', format, fallback.urdu);
        const shortsOptimization = normalizeShortsOptimization(
          obj.shortsOptimization,
          hindi,
          urdu,
          fallback.shortsOptimization
        );

        const primaryForLegacy = language === 'ur' ? urdu : hindi;
        const legacyTitles: SeoTitleItem[] = [
          {
            title: primaryForLegacy.primaryTitle,
            angle: language === 'ur' ? 'اہم ٹائٹل' : 'मुख्य टाइटल',
          },
          ...primaryForLegacy.alternativeTitles,
          {
            title: (language === 'ur' ? hindi : urdu).primaryTitle,
            angle: language === 'ur' ? 'मुख्य हिंदी टाइटल' : 'اہم اردو ٹائٹل',
          },
        ];

        return {
          format,
          titles: legacyTitles,
          description: primaryForLegacy.description,
          hashtags: primaryForLegacy.hashtags,
          tags: primaryForLegacy.tags,
          thumbnailTexts: ensureCleanList(obj.thumbnailTexts, fallback.thumbnailTexts, 4, 4),
          trendingKeywords: shortsOptimization.matchedTrendingKeywords,
          hindi,
          urdu,
          shortsOptimization,
        };
      };

      return {
        status: 200,
        body: {
          demoMode: false,
          language,
          topic,
          contentMode,
          shorts: normalizeBundle(parsed.shorts, 'shorts', demoFallback.shorts),
          long: normalizeBundle(parsed.long, 'long', demoFallback.long),
        },
      };
    } catch (geminiErr) {
      logGeminiHandlerError('handleVideoSeo', geminiErr);
      const formatted = formatGeminiError(geminiErr);
      if (formatted.status === 429 || formatted.status === 503) {
        return {
          status: 200,
          body: buildDemoVideoSeo({
            topic,
            title,
            contentMode,
            language,
            sceneTitles,
            sceneCaptions,
            visualThemes,
            durationSec,
            demoNotice:
              formatted.status === 429
                ? 'Gemini free-tier daily quota reached — generated smart bilingual Hindi + Urdu YouTube SEO in Built-in Mode.'
                : 'Gemini AI is temporarily busy — generated smart bilingual Hindi + Urdu YouTube SEO in Built-in Mode.',
          }),
        };
      }
      return { status: formatted.status, body: { error: formatted.message } };
    }
  } catch (err) {
    logGeminiHandlerError('handleVideoSeo', err);
    const formatted = formatGeminiError(err);
    return { status: formatted.status, body: { error: formatted.message } };
  }
}
