/**
 * Transparent Free Demo Mode Generators.
 * Triggered ONLY when GEMINI_API_KEY is not configured in server environment variables
 * so basic tools remain functional on fresh Vercel deployments without crashing.
 *
 * STRICT AUTHENTICITY GUARANTEE:
 * - NEVER invents Quran verses, Arabic Ayah text, Hadith narrators, or Hadith numbers.
 * - NEVER fabricates fake YouTube subscriber/view analytics.
 * - Clearly labels demoMode = true so users know live AI unlocks once GEMINI_API_KEY is added.
 */

import type { RealPublicChannelData } from './youtubeService';

export const DEMO_MODE_NOTICE =
  'Demo Mode Active: GEMINI_API_KEY is not configured in your server/Vercel environment variables yet. Showing a structured creator template so all tools remain usable. Add GEMINI_API_KEY in Vercel Project Settings → Environment Variables for live custom AI generation.';

export function buildDemoSeoResponse(params: {
  topic: string;
  format: 'shorts' | 'long';
  outputLang: string;
  niche: string;
}) {
  const { topic, format, outputLang, niche } = params;
  const isShorts = format === 'shorts';
  const cleanTopic = topic.trim();

  if (outputLang === 'hi') {
    return {
      demoMode: true,
      demoNotice: DEMO_MODE_NOTICE,
      titles: [
        {
          title: isShorts
            ? `${cleanTopic} — 60 सेकंड में सच्ची जानकारी`
            : `${cleanTopic} | पूरा विश्लेषण और महत्वपूर्ण बातें`,
          angle: 'Search & Curiosity',
        },
        {
          title: `${cleanTopic}: वह ज़रूरी बात जो हर किसी को जाननी चाहिए`,
          angle: 'Educational Hook',
        },
        {
          title: `${cleanTopic} की पूरी कहानी — आसान हिंदी में`,
          angle: 'Storytelling',
        },
        {
          title: `${cleanTopic} के 5 मुख्य सबक़ और तथ्य`,
          angle: 'Listicle / Value',
        },
        {
          title: `क्या आप जानते हैं? ${cleanTopic} का सही संदर्भ`,
          angle: 'Question Hook',
        },
        {
          title: `${cleanTopic} — प्रामाणिक जानकारी (${niche})`,
          angle: 'Evergreen Search',
        },
      ],
      description: `${cleanTopic} के बारे में इस वीडियो में आसान और प्रामाणिक जानकारी दी गई है।\n\nअगर आपको यह जानकारी उपयोगी लगे तो वीडियो को लाइक करें, चैनल को सब्सक्राइब करें और कमेंट में अपनी राय लिखें।\n\n${
        isShorts
          ? '#Shorts #YouTubeShorts #HindiFacts'
          : 'टाइमस्टैम्प्स:\n00:00 परिचय\n01:00 मुख्य विषय\n04:00 महत्वपूर्ण निष्कर्ष\n\nचैनल श्रेणी: ' +
            niche
      }`,
      hashtags: isShorts
        ? ['#Shorts', '#YouTubeShorts', '#HindiVideo', '#Knowledge', '#CreatorStudio', '#TrendingHindi']
        : ['#YouTubeHindi', '#Education', '#Documentary', '#Knowledge', '#HindiExplanation', '#CreatorStudio'],
      tags: [
        cleanTopic,
        `${cleanTopic} hindi`,
        `${cleanTopic} explained`,
        niche,
        isShorts ? 'youtube shorts hindi' : 'youtube video hindi',
        'hindi educational video',
        'authentic information',
        'super youtube studio',
      ],
      seoTips: [
        'पहले 3 सेकंड में मुख्य सवाल या विषय स्पष्ट करें ताकि दर्शक वीडियो पर रुकें।',
        'वीडियो के मुख्य कीवर्ड को टाइटल के शुरुआती 50 अक्षरों और डिस्क्रिप्शन की पहली दो लाइनों में रखें।',
        'थंबनेल पर केवल 2–4 बड़े शब्द लिखें जो टाइटल को दोहराने के बजाय जिज्ञासा बढ़ाएँ।',
      ],
    };
  }

  if (outputLang === 'ur') {
    return {
      demoMode: true,
      demoNotice: DEMO_MODE_NOTICE,
      titles: [
        {
          title: isShorts
            ? `${cleanTopic} — 60 سیکنڈ میں اہم معلومات`
            : `${cleanTopic} | مکمل وضاحت اور اہم نکات`,
          angle: 'Search & Curiosity',
        },
        {
          title: `${cleanTopic}: وہ اہم حقیقت جو ہر ایک کو جاننی چاہیے`,
          angle: 'Educational Hook',
        },
        {
          title: `${cleanTopic} کا مکمل پس منظر — آسان اردو میں`,
          angle: 'Storytelling',
        },
        {
          title: `${cleanTopic} کے 5 اہم اسباق`,
          angle: 'Listicle / Value',
        },
        {
          title: `کیا آپ جانتے ہیں؟ ${cleanTopic} کی اصل حقیقت`,
          angle: 'Question Hook',
        },
        {
          title: `${cleanTopic} — مستند معلومات (${niche})`,
          angle: 'Evergreen Search',
        },
      ],
      description: `اس ویڈیو میں ${cleanTopic} کے بارے میں مستند اور آسان اردو میں معلومات پیش کی گئی ہیں۔\n\nویڈیو کو لائک کریں، شیئر کریں اور مزید معلوماتی ویڈیوز کے لیے چینل کو سبسکرائب کریں۔\n\n${
        isShorts
          ? '#Shorts #UrduShorts #IslamicKnowledge'
          : 'ابواب (Timestamps):\n00:00 تعارف\n01:00 اہم نکات\n04:00 خلاصہ اور سبق'
      }`,
      hashtags: isShorts
        ? ['#Shorts', '#UrduShorts', '#UrduVideo', '#Knowledge', '#YouTubeUrdu']
        : ['#UrduDocumentary', '#UrduVideo', '#Knowledge', '#Education', '#YouTubeUrdu'],
      tags: [
        cleanTopic,
        `${cleanTopic} urdu`,
        `${cleanTopic} bayan`,
        niche,
        isShorts ? 'urdu shorts' : 'urdu documentary',
        'urdu educational video',
      ],
      seoTips: [
        'پہلے 3 سیکنڈ میں موضوع کی اہمیت واضح کریں تاکہ ناظرین ویڈیو مکمل دیکھیں۔',
        'تھمب نیل پر صاف نستعلیق خط میں 3 سے 4 الفاظ لکھیں۔',
        'ڈسکرپشن کی پہلی دو سطروں میں اصل موضوع اور مستند حوالہ ضرور شامل کریں۔',
      ],
    };
  }

  return {
    demoMode: true,
    demoNotice: DEMO_MODE_NOTICE,
    titles: [
      {
        title: isShorts
          ? `${cleanTopic} Explained in 60 Seconds`
          : `${cleanTopic}: Complete Breakdown & Key Lessons`,
        angle: 'Evergreen Search',
      },
      {
        title: `What Most People Miss About ${cleanTopic}`,
        angle: 'Curiosity Gap',
      },
      {
        title: `The Real Story Behind ${cleanTopic}`,
        angle: 'Documentary Narrative',
      },
      {
        title: `5 Essential Takeaways From ${cleanTopic}`,
        angle: 'Structured Value',
      },
      {
        title: `${cleanTopic} — Verified Facts & Context`,
        angle: 'Authority & Trust',
      },
      {
        title: `Why ${cleanTopic} Still Matters Today`,
        angle: 'Modern Relevance',
      },
    ],
    description: `In this ${isShorts ? 'YouTube Short' : 'video'}, we break down ${cleanTopic} with clear context and practical takeaways.\n\nSubscribe for more ${niche} videos and share your thoughts in the comments.\n\n${
      isShorts
        ? '#Shorts #YouTubeShorts #CreatorTips'
        : 'Chapters:\n00:00 Introduction\n01:00 Context & Background\n03:30 Key Takeaways\n05:30 Final Reflection'
    }`,
    hashtags: isShorts
      ? ['#Shorts', '#YouTubeShorts', '#YouTubeTips', '#Educational', '#CreatorStudio', '#MustWatch']
      : ['#YouTubeSEO', '#Documentary', '#Education', '#Storytelling', '#CreatorStudio', '#DeepDive'],
    tags: [
      cleanTopic,
      `${cleanTopic} explained`,
      `${cleanTopic} summary`,
      niche,
      isShorts ? 'youtube shorts' : 'youtube documentary',
      'verified facts',
      'educational video',
    ],
    seoTips: [
      'Put your primary searchable keyword within the first 50 characters of your title.',
      'Pair the title with a 2–4 word thumbnail hook that complements rather than duplicates the title.',
      'Deliver the promise of the title within the first 15 seconds to protect average view duration.',
    ],
  };
}

export function buildDemoContentResponse(params: {
  mode: string;
  topic: string;
  format: 'shorts' | 'long';
  outputLang: string;
}) {
  const { mode, topic, format } = params;
  const isShorts = format === 'shorts';
  const cleanTopic = topic.trim();
  const isIslamic = mode === 'islamic_story' || mode === 'islamic_ideas';

  return {
    demoMode: true,
    demoNotice: DEMO_MODE_NOTICE,
    headline: `${cleanTopic} — ${isShorts ? '60s Shorts' : 'Long Video'} Production Blueprint`,
    hook: `[0:00–0:04] Start with a calm, direct question about "${cleanTopic}" paired with a clean atmospheric establishing shot so viewers pause immediately.`,
    mainContent: `[0:00–0:05] OPENING HOOK\nIntroduce "${cleanTopic}" clearly and explain why this topic matters today.\n\n[0:05–${isShorts ? '0:42' : '05:30'}] CORE BREAKDOWN\n1. Historical / Factual Context: Present only verified background details and clearly cite reliable sources.\n2. Turning Point & Key Lesson: Focus on one memorable principle viewers can apply in daily life.\n3. Common Misconception Check: Clarify any widely shared myth with verified facts.\n\n[${isShorts ? '0:42–0:58' : '05:30–06:30'}] CLOSING & CTA\nSummarize the main takeaway in one sentence and invite viewers to comment a question for the next episode.\n\n(Add GEMINI_API_KEY in server/Vercel Environment Variables to generate full custom AI scripts in Hindi, Urdu, English, or Hinglish.)`,
    scenePrompts: [
      {
        timestamp: '0:00–0:08',
        visualPrompt: isIslamic
          ? 'Wide dusk view of an illuminated Islamic stone archway with warm brass lanterns and desert horizon (strictly non-figurative, no human depictions).'
          : 'Clean moody studio opening shot with slow cinematic light reveal and bold kinetic title card.',
        cameraCue: 'Slow push-in dolly',
        audioCue: 'Subtle ambient wind / calm room tone',
      },
      {
        timestamp: isShorts ? '0:08–0:28' : '0:08–02:30',
        visualPrompt: isIslamic
          ? 'Close-up of antique calligraphic parchment pages illuminated by warm candlelight on a carved wooden desk.'
          : 'B-roll sequence illustrating key timeline points with clean lower-third captions.',
        cameraCue: 'Gentle pan left-to-right',
        audioCue: 'Clear narrator voiceover (normalized -14 LUFS)',
      },
      {
        timestamp: isShorts ? '0:28–0:55' : '02:30–06:00',
        visualPrompt: isIslamic
          ? 'Serene starry sky over a historic mosque dome silhouette with gold geometric frame overlay for key takeaway text.'
          : 'Clean summary typography card with subtle motion background and subscribe callout.',
        cameraCue: 'Static locked frame with subtle zoom',
        audioCue: 'Soft resonant fade-out',
      },
    ],
    thumbnailTexts: [
      'THE REAL STORY',
      'VERIFIED FACTS',
      'KEY LESSON',
      'FULL TIMELINE',
      'MUST KNOW',
    ],
    thumbnailConcept: {
      primaryText: cleanTopic.split(/\s+/).slice(0, 3).join(' ').toUpperCase() || 'UNTOLD STORY',
      secondaryText: 'Verified Context & Key Takeaways',
      badgeText: isShorts ? 'SHORTS' : 'DOCUMENTARY',
      suggestedPalette: isIslamic ? ('islamic' as const) : ('crimson' as const),
      artDirection: isIslamic
        ? 'Deep emerald and antique gold non-figurative architectural backdrop with crisp high-contrast headline typography. Strictly no depictions of Prophets.'
        : 'Dark obsidian studio backdrop with crimson accent strip and bold white/gold 3-word headline.',
    },
    editingTips: [
      'Cut every breath pause cleanly in the first 15 seconds to keep audience retention high.',
      'Use large, high-contrast captions positioned in the safe center zone (away from Shorts UI buttons).',
      'Balance narrator voiceover around -14 LUFS and keep background ambience at -28 dB or lower.',
      'Change the visual angle or text highlight every 4–7 seconds on Shorts (10–15 seconds on Long videos).',
    ],
    sourceNote: isIslamic
      ? 'Demo Mode Source Rule: Never quote unverified Quran verses, Hadith numbers, or historical stories. Always verify exact Arabic text from a printed Mushaf and confirm Hadith citations in Sahih al-Bukhari or Sahih Muslim before recording.'
      : 'Demo Mode active. Configure GEMINI_API_KEY in server/Vercel environment variables for full custom AI scripts.',
  };
}

export function buildDemoGrowthResponse(params: {
  channelData: RealPublicChannelData;
  parsedUrl: string;
  niche: string;
  uploadFrequency: string;
  uiLang: string;
}) {
  const { channelData, parsedUrl, niche, uploadFrequency } = params;
  const label = channelData.channelTitle || channelData.channelHandle || parsedUrl;

  return {
    demoMode: true,
    demoNotice: DEMO_MODE_NOTICE,
    channelData,
    parsedUrl,
    strategy: {
      channelSummary: `Channel "${label}" operates in the "${niche}" niche on a "${uploadFrequency}" schedule. Focus on pairing searchable evergreen Long-Form videos with high-retention Shorts that funnel viewers into structured playlists.`,
      performanceReview:
        channelData.dataSource === 'youtube_data_api_v3'
          ? `Verified public YouTube Data API v3 data shows ${channelData.videoCount ?? 0} public videos and ${channelData.viewCount ?? 0} total channel views. Compare your top-performing public videos above against average views per upload, and check YouTube Studio privately for CTR (target 5%+) and 30-second retention (target 65%+).`
          : `No private YouTube Studio metrics were fabricated. In YouTube Studio → Analytics, inspect three real metrics on your last 5 uploads: (1) Impressions Click-Through Rate (CTR), (2) First 30-Second Retention drop-off, and (3) Returning Viewers vs. New Viewers.`,
      newVideoIdeas: [
        {
          title: `Top 5 Verified Facts About ${niche} Most Viewers Miss`,
          format: 'Long Video',
          hook: 'Open with the single most surprising verified fact in the first 4 seconds.',
          whyItWorks: 'High search intent plus strong curiosity keeps Browse viewers watching.',
        },
        {
          title: `60-Second Deep Lesson From ${niche}`,
          format: 'YouTube Shorts',
          hook: 'Ask a direct 1-line question on screen before speaking.',
          whyItWorks: 'Fast comprehension boosts Shorts completion rate above 85%.',
        },
        {
          title: `Beginner's Complete Guide to ${niche} (Step-by-Step)`,
          format: 'Long Video',
          hook: 'Promise a clear roadmap with numbered chapters in the first 10 seconds.',
          whyItWorks: 'Evergreen search traffic builds steady views for months.',
        },
        {
          title: `Common Myths vs. Verified Truth in ${niche}`,
          format: 'YouTube Shorts',
          hook: 'Contrast the common misconception immediately with the verified reference.',
          whyItWorks: 'Drives high comment engagement and shares on WhatsApp.',
        },
        {
          title: `Timeline Explained: How ${niche} Evolved Over Time`,
          format: 'Long Video',
          hook: 'Start at the dramatic turning point, then rewind to the beginning.',
          whyItWorks: 'Documentary structure improves average view duration.',
        },
        {
          title: `1-Minute Daily Checklist for ${niche} Viewers`,
          format: 'YouTube Shorts',
          hook: 'Show all 3 actionable points clearly with crisp on-screen captions.',
          whyItWorks: 'Save-worthy and share-worthy format expands audience reach.',
        },
      ],
      competitorAnalysis: [
        'Differentiate with verified source citations on screen—most channels skip references and lose long-term viewer trust.',
        'Upgrade thumbnail readability on small Android screens: max 3 bold words, clean focal contrast, zero clutter.',
        'Publish multilingual Hindi/Urdu/English playlists so viewers binge 3–4 videos in a single session.',
        'Connect every Short to a related Long-Form video using YouTube’s Related Video link.',
      ],
      growthRecommendations: [
        'Audit your last 5 thumbnails on a mobile screen at small size; rewrite any thumbnail with more than 4 words.',
        'Cut long channel intros and start delivering value within the first 5 seconds of every upload.',
        'Group uploads into 3 clear themed series playlists to increase session watch time.',
        'Pin a thoughtful question in the comments within 10 minutes of publishing to spark discussion.',
        'Maintain a consistent weekly rhythm rather than sporadic daily bursts followed by silence.',
      ],
      uploadPlan: [
        { day: 'Monday', format: 'YouTube Shorts', topicAngle: 'Quick verified fact / myth check', focus: 'New viewer discovery' },
        { day: 'Tuesday', format: 'Community Post', topicAngle: 'Audience poll for Friday long video', focus: 'Subscriber engagement' },
        { day: 'Wednesday', format: 'YouTube Shorts', topicAngle: '3-point practical takeaway', focus: 'Saves & WhatsApp shares' },
        { day: 'Thursday', format: 'Prep & Packaging', topicAngle: 'Finalize Long video title + 2 thumbnails', focus: 'High CTR readiness' },
        { day: 'Friday', format: 'Long Video (16:9)', topicAngle: 'Flagship documentary / deep guide', focus: 'Watch time & authority' },
        { day: 'Saturday', format: 'YouTube Shorts', topicAngle: '60s highlight clip linked to Friday video', focus: 'Cross-format funnel' },
        { day: 'Sunday', format: 'Analytics Review', topicAngle: 'Inspect CTR & 30s retention in Studio', focus: 'Data-driven iteration' },
      ],
    },
  };
}

export function buildDemoIslamicResponse(params: {
  toolId: string;
  input: string;
  format: 'shorts' | 'long';
  outputLang: string;
  conversionDirection?: 'hi_to_ur' | 'ur_to_hi';
  subOption?: string;
}) {
  const { toolId, input, format, outputLang, conversionDirection, subOption } = params;
  const cleanInput = input.trim();
  const isShorts = format === 'shorts';
  const shortsPageCount = subOption && subOption.startsWith('3 Pages') ? 3 : 4;

  if (toolId === 'hi_ur_converter') {
    const isHiToUr = conversionDirection !== 'ur_to_hi';
    return {
      demoMode: true,
      demoNotice: DEMO_MODE_NOTICE,
      toolId,
      headline: isHiToUr
        ? 'Hindi → Urdu Conversion Preview (Demo Mode)'
        : 'Urdu → Hindi Conversion Preview (Demo Mode)',
      primaryContent: isHiToUr
        ? `ڈیمو موڈ نوٹ: مکمل خودکار ہندی سے اردو ترجمے اور رسم الخط کی تبدیلی کے لیے براہِ کرم سرور یا Vercel کی Environment Variables میں GEMINI_API_KEY شامل کریں۔\n\nآپ کا اصل متن محفوظ ہے:\n${cleanInput}`
        : `डेमो मोड नोट: पूर्ण स्वचालित उर्दू से हिंदी लिपि रूपांतरण के लिए कृपया सर्वर या Vercel Environment Variables में GEMINI_API_KEY जोड़ें।\n\nआपका मूल टेक्स्ट:\n${cleanInput}`,
      arabicNote: 'All Islamic honorifics (ﷺ, عليه السلام, رضي الله عنه) are preserved unchanged.',
      titles: [
        {
          title: isHiToUr
            ? 'مستند اسلامی پیغام — اردو میں مکمل وضاحت'
            : 'प्रामाणिक इस्लामिक संदेश — आसान हिंदी में',
          angle: 'Target Script Title',
        },
      ],
      description: 'Configure GEMINI_API_KEY on the server to enable instant full-script Hindi ↔ Urdu conversion with pronunciation notes.',
      hashtags: isHiToUr
        ? ['#UrduIslamic', '#IslamicReminder', '#UrduBayan']
        : ['#HindiIslamic', '#IslamicKnowledge', '#HindiBayan'],
      tags: ['hindi to urdu', 'urdu to hindi', 'islamic script converter'],
      references: [],
      sourceClassification:
        'Demo Mode active — preserves original text without altering or inventing any religious citation.',
      unverifiedWarning:
        'Always double-check Quranic and Hadith citations in your source draft against a printed Mushaf and authentic Hadith books before recording.',
      scenePrompts: [],
      thumbnailTexts: isHiToUr ? ['مستند اسلامی پیغام', 'اہم سبق'] : ['प्रामाणिक संदेश', 'महत्वपूर्ण सबक़'],
      thumbnailConcept: {
        primaryText: isHiToUr ? 'مستند پیغام' : 'प्रामाणिक संदेश',
        secondaryText: isHiToUr ? 'قرآن و سنت کی روشنی میں' : 'क़ुरआन और सुन्नत की रोशनी में',
        badgeText: 'ISLAMIC STUDIO',
        suggestedPalette: 'islamic' as const,
        artDirection: 'Emerald marble and gold calligraphy border, strictly non-figurative.',
      },
      transliterationGuide:
        'Add GEMINI_API_KEY in Vercel Environment Variables to receive a line-by-line Roman/Hinglish Talaffuz (pronunciation) guide for your exact script.',
      practicalTips: [
        'Check exact pronunciation (Talaffuz) of Arabic terms like Qaf (ق), Khay (خ), and Ghayn (غ) before voiceover recording.',
        'Keep Islamic honorifics (ﷺ / عليه السلام / رضي الله عنه) respectful and intact in both Hindi and Urdu.',
      ],
      whatsappShareText: cleanInput,
      shortsPages: [],
    };
  }

  if (toolId === 'islamic_shorts') {
    const isUrdu = outputLang === 'ur';
    const isHindi = outputLang === 'hi';
    const isHinglish = outputLang === 'hinglish';

    const allPages = isUrdu
      ? [
          {
            pageNumber: 1,
            pageTitle: 'صفحہ 1: آغاز اور توجہ حاصل کرنے والا سوال',
            duration: shortsPageCount === 3 ? '0:00–0:12' : '0:00–0:10',
            aspectRatio: '9:16' as const,
            narration: `کیا آپ جانتے ہیں کہ اسلامی تاریخ میں "${cleanInput}" سے ہمیں صبر، حکمت اور توکل کا کیا عظیم سبق ملتا ہے؟ آئیے مستند تاریخی تناظر میں دیکھتے ہیں۔`,
            onScreenText: `${cleanInput} — اہم تاریخی سبق`,
            imagePrompt: `9:16 vertical portrait cinematic illustration of a grand emerald-green Islamic mosque archway at dawn with warm brass lanterns glowing softly, golden dust motes in morning light, atmospheric depth, ultra-detailed non-figurative Islamic architecture, zero human or Prophet depictions, negative space in upper center for vertical Urdu captions.`,
          },
          {
            pageNumber: 2,
            pageTitle: 'صفحہ 2: مستند تاریخی پسِ منظر اور حوالہ',
            duration: shortsPageCount === 3 ? '0:12–0:28' : '0:10–0:24',
            aspectRatio: '9:16' as const,
            narration: `جب بھی ہم "${cleanInput}" کا مطالعہ کرتے ہیں تو سب سے پہلے قرآنِ مجید، صحیح بخاری اور مستند کتبِ سیرت (جیسے ابنِ ہشام اور ابنِ کثیر) کو الگ الگ پہچان کر پیش کرنا ضروری ہے۔`,
            onScreenText: 'مستند حوالہ: قرآن، صحیح بخاری اور کتبِ سیرت',
            imagePrompt: `9:16 vertical portrait close-up of an antique wooden calligraphy desk with open classical parchment manuscripts, brass inkwell, reed qalam pen, and soft warm oil-lamp glow over emerald geometric tile inlay, museum documentary aesthetic, strictly non-figurative, clean lower-third caption space.`,
          },
          {
            pageNumber: 3,
            pageTitle: shortsPageCount === 3 ? 'صفحہ 3: عملی سبق اور اختتام' : 'صفحہ 3: فیصلہ کن موڑ اور ایمان افروز پیغام',
            duration: shortsPageCount === 3 ? '0:28–0:42' : '0:24–0:40',
            aspectRatio: '9:16' as const,
            narration:
              shortsPageCount === 3
                ? `"${cleanInput}" ہمیں سکھاتا ہے کہ مشکل حالات میں بھی سچائی، صبر اور اللہ پر بھروسہ کامیابی کی کنجی ہے۔ مستند اسلامی تاریخ کے لیے چینل کو سبسکرائب کریں۔`
                : `اس واقعے کا سب سے بڑا موڑ یہ ہے کہ ظاہری اسباب کم ہونے کے باوجود اخلاص، اتحاد اور اللہ پر کامل بھروسے نے تاریخ کا رخ بدل دیا۔`,
            onScreenText: shortsPageCount === 3 ? 'صبر، سچائی اور توکل — سبسکرائب کریں' : 'اخلاص، اتحاد اور توکل کی قوت',
            imagePrompt: `9:16 vertical portrait wide atmospheric shot of golden Hijaz desert dunes under a dramatic amber-and-indigo twilight sky with a distant peaceful minaret silhouette on the horizon, cinematic documentary lighting, strictly non-figurative landscape, zero human figures.`,
          },
          {
            pageNumber: 4,
            pageTitle: 'صفحہ 4: آج کے لیے عملی پیغام اور دعا',
            duration: '0:40–0:55',
            aspectRatio: '9:16' as const,
            narration: `آج کی زندگی میں "${cleanInput}" کا سبق یہی ہے کہ ہم علم، عدل اور حسنِ اخلاق کو اپنائیں۔ اللہ ہمیں مستند علم پر عمل کی توفیق دے — آمین۔`,
            onScreenText: 'مستند تاریخ سیکھیں · شیئر اور سبسکرائب کریں',
            imagePrompt: `9:16 vertical portrait serene night view of an illuminated Islamic geometric courtyard under a deep starlit sky with glowing golden crescent light reflections in still water, emerald and antique gold color palette, strictly non-figurative, balanced space for vertical end-screen CTA.`,
          },
        ]
      : isHindi
        ? [
            {
              pageNumber: 1,
              pageTitle: 'पेज 1: दमदार शुरुआत (Hook)',
              duration: shortsPageCount === 3 ? '0:00–0:12' : '0:00–0:10',
              aspectRatio: '9:16' as const,
              narration: `क्या आप जानते हैं कि इस्लामी इतिहास में "${cleanInput}" से हमें सब्र, हिकमत और ईमान का कितना बड़ा सबक़ मिलता है? आइए प्रामाणिक संदर्भ के साथ समझते हैं।`,
              onScreenText: `${cleanInput} — ऐतिहासिक सबक़`,
              imagePrompt: `9:16 vertical portrait cinematic illustration of a grand emerald-green Islamic mosque archway at dawn illuminated by warm brass lanterns, golden morning light rays, atmospheric depth, strictly non-figurative Islamic architecture, zero depictions of Prophets or human figures, clean upper center space for vertical Hindi captions.`,
            },
            {
              pageNumber: 2,
              pageTitle: 'पेज 2: प्रामाणिक ऐतिहासिक संदर्भ',
              duration: shortsPageCount === 3 ? '0:12–0:28' : '0:10–0:24',
              aspectRatio: '9:16' as const,
              narration: `"${cleanInput}" को समझते समय हमेशा क़ुरआन, सहीह बुखारी और क्लासिकल सीरत व इतिहास की किताबों (इब्न हिशाम, इब्न कसीर) के हवालों को स्पष्ट रूप से अलग पहचानना चाहिए।`,
              onScreenText: 'प्रामाणिक स्रोत: क़ुरआन · सहीह बुखारी · सीरत',
              imagePrompt: `9:16 vertical portrait close-up of an antique Islamic scholar's wooden desk with parchment manuscripts, brass inkwell, bamboo qalam pen, and soft warm lantern glow on dark emerald geometric patterns, documentary realism, strictly non-figurative.`,
            },
            {
              pageNumber: 3,
              pageTitle: shortsPageCount === 3 ? 'पेज 3: मुख्य सीख और समापन' : 'पेज 3: निर्णायक मोड़ और मुख्य सीख',
              duration: shortsPageCount === 3 ? '0:28–0:42' : '0:24–0:40',
              aspectRatio: '9:16' as const,
              narration:
                shortsPageCount === 3
                  ? `"${cleanInput}" हमें सिखाता है कि कठिन दौर में भी सच्चाई, सब्र और अल्लाह पर भरोसा ही असली ताक़त है। प्रामाणिक इस्लामी इतिहास के लिए सब्सक्राइब करें।`
                  : `इस ऐतिहासिक दौर का सबसे बड़ा मोड़ यह था कि सीमित साधनों के बावजूद एकता, नेक नियत और सब्र ने इतिहास को नई दिशा दी।`,
              onScreenText: shortsPageCount === 3 ? 'सब्र, एकता और सच्चाई · सब्सक्राइब करें' : 'एकता, सब्र और भरोसे का निर्णायक मोड़',
              imagePrompt: `9:16 vertical portrait sweeping cinematic view of golden Hijaz desert dunes under a twilight amber and deep emerald sky with a peaceful distant mosque minaret silhouette, documentary color grading, strictly non-figurative landscape, zero human figures.`,
            },
            {
              pageNumber: 4,
              pageTitle: 'पेज 4: आज का सबक़ और दुआ (CTA)',
              duration: '0:40–0:55',
              aspectRatio: '9:16' as const,
              narration: `आज के दौर में "${cleanInput}" का संदेश यही है कि हम इल्म, इंसाफ़ और अच्छे अख़लाक़ को अपनी ज़िंदगी का हिस्सा बनाएँ। इस प्रामाणिक शॉर्ट को ज़रूर शेयर करें।`,
              onScreenText: 'सच्चा इतिहास जानें · शेयर व सब्सक्राइब करें',
              imagePrompt: `9:16 vertical portrait peaceful night scene of an ornate emerald-and-gold Islamic courtyard reflecting warm lantern glow and a starry night sky in calm water, refined geometric border lighting, strictly non-figurative, clear safe zone for vertical captions.`,
            },
          ]
        : isHinglish
          ? [
              {
                pageNumber: 1,
                pageTitle: 'Page 1: Opening Hook (9:16)',
                duration: shortsPageCount === 3 ? '0:00–0:12' : '0:00–0:10',
                aspectRatio: '9:16' as const,
                narration: `Kya aap jaante hain ki Islamic history mein "${cleanInput}" humein sabr, hikmat aur yaqeen ka kaunsa bada sabaq deta hai? Aaiye authentic context samajhte hain.`,
                onScreenText: `${cleanInput} — Authentic History`,
                imagePrompt: `9:16 vertical portrait cinematic view of an emerald-green Islamic sanctuary archway at dawn lit by glowing brass lanterns, golden volumetric sunbeams, ultra-detailed non-figurative architecture, zero depictions of Prophets or people.`,
              },
              {
                pageNumber: 2,
                pageTitle: 'Page 2: Verified Context & Sources',
                duration: shortsPageCount === 3 ? '0:12–0:28' : '0:10–0:24',
                aspectRatio: '9:16' as const,
                narration: `"${cleanInput}" par baat karte waqt hamesha Quran, Sahih al-Bukhari aur classical Seerah books (Ibn Hisham, Ibn Kathir) ke references ko clear alag mention karna zaroori hai.`,
                onScreenText: 'Verified Sources · Zero Fake Claims',
                imagePrompt: `9:16 vertical portrait close-up of antique historical manuscripts, brass inkwell, reed pen, and warm candlelight on a carved walnut desk with emerald geometric inlay, cinematic documentary look, strictly non-figurative.`,
              },
              {
                pageNumber: 3,
                pageTitle: shortsPageCount === 3 ? 'Page 3: Core Lesson & CTA' : 'Page 3: Turning Point & Key Insight',
                duration: shortsPageCount === 3 ? '0:28–0:42' : '0:24–0:40',
                aspectRatio: '9:16' as const,
                narration:
                  shortsPageCount === 3
                    ? `"${cleanInput}" ka sabse bada sabaq hai ki mushkil waqt mein bhi sachai, sabr aur Allah par bharosa kamyabi deta hai. Authentic Islamic history ke liye subscribe karein.`
                    : `Is waqiye ka sabse bada turning point yeh tha ki kam wasail ke bawajood ittehad, ikhlas aur sabr ne tareekh ka rukh badal diya.`,
                onScreenText: shortsPageCount === 3 ? 'Sabr aur Yaqeen · Subscribe Now' : 'Turning Point: Sabr & Unity',
                imagePrompt: `9:16 vertical portrait panoramic twilight view of Hijaz desert dunes bathed in warm gold and deep teal light with a distant minaret silhouette on the horizon, strictly non-figurative landscape, zero human figures.`,
              },
              {
                pageNumber: 4,
                pageTitle: 'Page 4: Modern Takeaway & Outro CTA',
                duration: '0:40–0:55',
                aspectRatio: '9:16' as const,
                narration: `Aaj ke waqt mein "${cleanInput}" humein ilm, insaaf aur behtareen akhlaq apnane ki yaad dilata hai. Is authentic Short ko share aur save zaroor karein.`,
                onScreenText: 'Share Authentic Islamic History',
                imagePrompt: `9:16 vertical portrait tranquil starlit Islamic courtyard with emerald marble arches, antique gold lantern reflections in still water, peaceful night ambiance, strictly non-figurative with central safe caption space.`,
              },
            ]
          : [
              {
                pageNumber: 1,
                pageTitle: 'Page 1: Opening Hook (9:16)',
                duration: shortsPageCount === 3 ? '0:00–0:12' : '0:00–0:10',
                aspectRatio: '9:16' as const,
                narration: `What timeless lesson of patience, wisdom, and faith does "${cleanInput}" reveal in authentic Islamic history? Let us examine the verified context clearly.`,
                onScreenText: `${cleanInput} — Verified History`,
                imagePrompt: `9:16 vertical portrait cinematic illustration of a grand emerald marble Islamic mosque archway at dawn illuminated by warm brass lanterns, soft volumetric golden light rays, museum-grade non-figurative architecture, zero depictions of Prophets or human figures, clear central caption zone.`,
              },
              {
                pageNumber: 2,
                pageTitle: 'Page 2: Authentic Historical Context',
                duration: shortsPageCount === 3 ? '0:12–0:28' : '0:10–0:24',
                aspectRatio: '9:16' as const,
                narration: `When studying "${cleanInput}", responsible historians distinguish primary Quranic and Sahih al-Bukhari narrations from classical Seerah and history works like Ibn Hisham and Ibn Kathir.`,
                onScreenText: 'Quran · Sahih al-Bukhari · Classical Seerah',
                imagePrompt: `9:16 vertical portrait close-up of an antique Islamic scholar's desk with aged parchment scrolls, brass inkwell, reed qalam pen, and warm lantern illumination against emerald geometric woodwork, documentary realism, strictly non-figurative.`,
              },
              {
                pageNumber: 3,
                pageTitle: shortsPageCount === 3 ? 'Page 3: Core Takeaway & CTA' : 'Page 3: Key Turning Point & Lesson',
                duration: shortsPageCount === 3 ? '0:28–0:42' : '0:24–0:40',
                aspectRatio: '9:16' as const,
                narration:
                  shortsPageCount === 3
                    ? `"${cleanInput}" reminds us that sincerity, patience, and trust in Allah endure beyond every hardship. Subscribe for verified, respectful Islamic history Shorts.`
                    : `The decisive turning point in "${cleanInput}" was never material advantage alone—it was steadfast patience, moral discipline, and sincere reliance on Allah.`,
                onScreenText: shortsPageCount === 3 ? 'Patience & Trust · Subscribe' : 'Turning Point: Sincerity & Steadfastness',
                imagePrompt: `9:16 vertical portrait atmospheric wide shot of golden Hijaz desert dunes beneath a rich amber-and-indigo twilight sky with a calm distant minaret silhouette on the horizon, cinematic documentary lighting, strictly non-figurative landscape, zero human figures.`,
              },
              {
                pageNumber: 4,
                pageTitle: 'Page 4: Modern Reflection & Outro CTA',
                duration: '0:40–0:55',
                aspectRatio: '9:16' as const,
                narration: `Carry the lesson of "${cleanInput}" into daily life through knowledge, justice, and noble character. Share this verified Short and subscribe for more authentic Islamic history.`,
                onScreenText: 'Learn & Share Verified History',
                imagePrompt: `9:16 vertical portrait serene starlit Islamic mosque courtyard with emerald stone arches, glowing antique gold lanterns reflected in still water, refined geometric illumination, strictly non-figurative, balanced safe space for vertical end-screen captions.`,
              },
            ];

    const shortsPages = allPages.slice(0, shortsPageCount);
    const combinedScript = shortsPages
      .map(
        (p) =>
          `[${p.pageTitle} | ${p.duration} | ${p.aspectRatio}]\n${p.narration}\nOn-Screen Caption: ${p.onScreenText}`
      )
      .join('\n\n');

    return {
      demoMode: true,
      demoNotice: DEMO_MODE_NOTICE,
      toolId,
      headline: isUrdu
        ? `${cleanInput} — ${shortsPageCount} صفحات کا 9:16 اسلامی ہسٹری شارٹ (ڈیمو موڈ)`
        : isHindi
          ? `${cleanInput} — ${shortsPageCount}-पेज 9:16 इस्लामी इतिहास शॉर्ट्स (डेमो मोड)`
          : `${cleanInput} — ${shortsPageCount}-Page 9:16 Islamic History Short (Demo Mode)`,
      primaryContent: combinedScript,
      shortsPages,
      arabicNote:
        'Verification Reminder: Always copy exact Arabic Quranic verses from a verified printed Mushaf and confirm exact Hadith numbering in Sahih al-Bukhari or Sahih Muslim before placing Arabic text on screen.',
      titles: isUrdu
        ? [
            { title: `${cleanInput} — 60 سیکنڈ میں مستند اسلامی تاریخ`, angle: 'History Short' },
            { title: `${cleanInput} کا عظیم سبق | مستند حوالہ`, angle: 'Verified Reflection' },
            { title: `کیا آپ ${cleanInput} کا اصل سبق جانتے ہیں؟ #Shorts`, angle: 'Curiosity Hook' },
            { title: `${cleanInput} — صبر اور حکمت کی مثال`, angle: 'Character Lesson' },
            { title: `اسلامی تاریخ: ${cleanInput} (9:16 شارٹس)`, angle: 'Series Format' },
          ]
        : isHindi
          ? [
              { title: `${cleanInput} — 60 सेकंड में प्रामाणिक इस्लामी इतिहास`, angle: 'History Short' },
              { title: `${cleanInput} का असली सबक़ | सही संदर्भ`, angle: 'Verified Reflection' },
              { title: `क्या आप ${cleanInput} का यह सबक़ जानते हैं? #Shorts`, angle: 'Curiosity Hook' },
              { title: `${cleanInput} — सब्र और हिकमत की मिसाल`, angle: 'Character Lesson' },
              { title: `इस्लामी इतिहास: ${cleanInput} (9:16 शॉर्ट्स)`, angle: 'Series Format' },
            ]
          : [
              { title: `${cleanInput} in 60 Seconds | Authentic Islamic History`, angle: 'History Short' },
              { title: `The Real Lesson of ${cleanInput} #Shorts`, angle: 'Curiosity Hook' },
              { title: `${cleanInput} — Verified Context & Takeaway`, angle: 'Authority & Trust' },
              { title: `How ${cleanInput} Inspires Patience & Wisdom`, angle: 'Practical Reflection' },
              { title: `Islamic History Shorts: ${cleanInput}`, angle: 'Series Format' },
            ],
      description: `${cleanInput} — ${shortsPageCount}-Page 9:16 Islamic History Short prepared with strict source verification.\n\nAlways distinguish Quran & Sahih al-Bukhari narrations from classical Seerah and history works.\n\n#Shorts #IslamicShorts #IslamicHistory #Seerah`,
      hashtags: [
        '#Shorts',
        '#IslamicShorts',
        '#IslamicHistory',
        '#SeeratUnNabi',
        '#SahihBukhari',
        '#Quran',
        '#HindiIslamic',
        '#UrduIslamic',
        '#AuthenticIslam',
        '#Deen',
      ],
      tags: [
        cleanInput,
        `${cleanInput} shorts`,
        'islamic history shorts',
        'islamic shorts 9:16',
        'sahih bukhari',
        'seerat un nabi',
        'hindi islamic history',
        'urdu islamic history',
      ],
      references: [
        {
          sourceType: 'Sahih al-Bukhari' as const,
          citation: 'Kitab al-Maghazi & Kitab al-Manaqib — Check primary Sahih narrations first',
          authenticityLabel: 'Primary Hadith Standard',
          notes: 'Always cite exact Sahih al-Bukhari book and Hadith number when quoting a Hadith directly.',
        },
        {
          sourceType: 'Classical Seerah / History' as const,
          citation: 'Ibn Hisham (Sirah), Ibn Kathir (Al-Bidayah wan-Nihayah), Ar-Raheeq Al-Makhtum',
          authenticityLabel: 'Classical Historiography',
          notes: 'Clearly distinguish classical historical narratives from Sahih Hadith and avoid unverified claims.',
        },
      ],
      sourceClassification:
        'Demo Mode Authenticity Framework: Strictly separates Noble Quran, Sahih al-Bukhari, Sahih Muslim, and Classical Seerah/History books. Zero invented verses, Hadith numbers, or Prophet depictions.',
      unverifiedWarning:
        'Verify any specific date, narrator, or quote against printed Sahih al-Bukhari / Mushaf before publishing. Add GEMINI_API_KEY on the server for tailored live AI generation.',
      scenePrompts: shortsPages.map((p) => ({
        timestamp: p.duration,
        visualPrompt: p.imagePrompt,
        cameraCue: 'Slow vertical 9:16 Ken Burns push-in',
        audioCue: 'Calm respectful voiceover (-14 LUFS) + subtle ambient room tone',
      })),
      thumbnailTexts: isUrdu
        ? ['مستند تاریخ', 'اہم سبق', '9:16 شارٹس', 'سچا حوالہ']
        : isHindi
          ? ['प्रामाणिक इतिहास', 'अहम सबक़', '9:16 शॉर्ट्स', 'सच्चा संदर्भ']
          : ['VERIFIED HISTORY', '60s LESSON', '9:16 SHORTS', 'TRUE CONTEXT'],
      thumbnailConcept: {
        primaryText: isUrdu ? 'مستند تاریخ' : isHindi ? 'प्रामाणिक इतिहास' : 'VERIFIED HISTORY',
        secondaryText: `${cleanInput.slice(0, 40)}`,
        badgeText: '9:16 SHORTS',
        suggestedPalette: 'islamic' as const,
        artDirection:
          'Vertical 9:16 emerald marble arch and antique gold geometric frame with crisp center-safe typography. Strictly non-figurative—zero depictions of Prophets.',
      },
      transliterationGuide: '',
      practicalTips: [
        'Keep vertical 9:16 captions centered in the middle safe zone so YouTube Shorts UI buttons never cover your text.',
        'Generate a separate visual using each page’s dedicated 9:16 image prompt to maintain fresh scene changes every 10–14 seconds.',
        'Display your exact verified source (e.g., Sahih al-Bukhari or Classical Seerah) cleanly at the bottom of Page 2.',
        'Configure GEMINI_API_KEY in Vercel Environment Variables to unlock tailored live AI scripts for any historical event.',
      ],
      whatsappShareText: `${cleanInput} — ${shortsPageCount}-Page 9:16 Islamic History Short ready to record.`,
    };
  }

  // Strictly verified real reference templates (ZERO invented verses or Hadith!)
  const referencesByTool: Record<
    string,
    {
      sourceType:
        | 'Quran'
        | 'Sahih al-Bukhari'
        | 'Sahih Muslim'
        | 'Other Hadith Collection'
        | 'Classical Seerah / History'
        | 'Verification Required';
      citation: string;
      authenticityLabel: string;
      notes: string;
    }[]
  > = {
    quran_seo: [
      {
        sourceType: 'Quran',
        citation: `Verify exact Surah & Ayah range for "${cleanInput}" directly in a printed Mushaf (e.g., King Fahd Complex Mushaf)`,
        authenticityLabel: 'Mushaf Verification Required',
        notes: 'Demo Mode never fabricates Arabic verses or Ayah numbers.',
      },
    ],
    sahih_hadith: [
      {
        sourceType: 'Sahih al-Bukhari',
        citation: 'Sahih al-Bukhari, Book 1 (Revelation), Hadith 1 — Narrated by Umar ibn al-Khattab (RA)',
        authenticityLabel: 'Sahih (Verified Example)',
        notes: '"Actions are judged by intentions (Innamal Amaal bin-Niyyat)." Add GEMINI_API_KEY to fetch tailored authentic references for your exact topic.',
      },
      {
        sourceType: 'Verification Required',
        citation: `Cross-check exact Hadith number for "${cleanInput}" in Sahih al-Bukhari or Sahih Muslim`,
        authenticityLabel: 'Verify Before Recording',
        notes: 'Always distinguish Sahih al-Bukhari from Sahih Muslim and Sunan collections on screen.',
      },
    ],
    islamic_history: [
      {
        sourceType: 'Sahih al-Bukhari',
        citation: 'Kitab al-Maghazi (Book of Expeditions) — Primary Hadith Reports',
        authenticityLabel: 'Primary Authenticated Source',
        notes: 'Use Sahih al-Bukhari first for events narrated in authentic Hadith.',
      },
      {
        sourceType: 'Classical Seerah / History',
        citation: 'Ibn Kathir (Al-Bidayah wan-Nihayah) & Ibn Hisham (Sirah)',
        authenticityLabel: 'Classical Historiography (Distinguish from Sahih Hadith)',
        notes: 'Label classical historical narrations separately and note any debated dates.',
      },
    ],
    seerat_studio: [
      {
        sourceType: 'Sahih al-Bukhari',
        citation: 'Sahih al-Bukhari 2731 (Treaty of Hudaybiyyah) / Book of Manaqib',
        authenticityLabel: 'Sahih (Primary Example)',
        notes: 'Primary verified Seerah narrations from Sahih al-Bukhari.',
      },
      {
        sourceType: 'Classical Seerah / History',
        citation: 'Ar-Raheeq Al-Makhtum (The Sealed Nectar) & Sirah Ibn Hisham',
        authenticityLabel: 'Classical Seerah Reference',
        notes: 'Distinguish verified Hadith from general Seerah chronology.',
      },
    ],
    jummah_special: [
      {
        sourceType: 'Sahih al-Bukhari',
        citation: 'Sahih al-Bukhari 935 (Hour of Dua Acceptance on Friday)',
        authenticityLabel: 'Sahih al-Bukhari',
        notes: 'Narrated by Abu Hurairah (RA) regarding the special hour on Friday when Dua is answered.',
      },
      {
        sourceType: 'Sahih Muslim',
        citation: 'Sahih Muslim 854 (Virtue of Friday as the best day the sun rises upon)',
        authenticityLabel: 'Sahih Muslim (Distinct Collection)',
        notes: 'Clearly labeled separately from Sahih al-Bukhari.',
      },
    ],
  };

  const references = referencesByTool[toolId] || [
    {
      sourceType: 'Verification Required' as const,
      citation: `Verify exact Quran / Sahih al-Bukhari references for "${cleanInput}" before publishing`,
      authenticityLabel: 'Authenticity First',
      notes: 'Demo Mode never fabricates verses, Hadith numbers, or historical dates.',
    },
  ];

  const isUrdu = outputLang === 'ur';
  const isHindi = outputLang === 'hi';

  const titles = isUrdu
    ? [
        { title: `${cleanInput} — مستند اسلامی معلومات اور اہم سبق`, angle: 'Authentic Search' },
        { title: `${cleanInput} | قرآن و صحیح احادیث کی روشنی میں`, angle: 'Verified Reference' },
        { title: `${cleanInput}: ہر مسلمان کے لیے ضروری پیغام`, angle: 'Reflection' },
        { title: `${cleanInput} کی مکمل اور آسان وضاحت`, angle: 'Educational' },
        { title: `${cleanInput} — اہم اسباق (${isShorts ? 'شارٹس' : 'مکمل ویڈیو'})`, angle: 'Format Focus' },
      ]
    : isHindi
      ? [
          { title: `${cleanInput} — प्रामाणिक इस्लामिक जानकारी और सबक़`, angle: 'Authentic Search' },
          { title: `${cleanInput} | क़ुरआन और सहीह हदीस के संदर्भ`, angle: 'Verified Reference' },
          { title: `${cleanInput}: आसान हिंदी में पूरा विवरण`, angle: 'Educational' },
          { title: `${cleanInput} के महत्वपूर्ण सबक़`, angle: 'Reflection' },
          { title: `${cleanInput} — सही संदर्भ के साथ (${isShorts ? 'शॉर्ट्स' : 'डॉक्यूमेंट्री'})`, angle: 'Format Focus' },
        ]
      : [
          { title: `${cleanInput} — Authentic Islamic Perspective & Lessons`, angle: 'Authentic Search' },
          { title: `${cleanInput} | Verified Sources & Historical Context`, angle: 'Authority & Trust' },
          { title: `Understanding ${cleanInput}: Key Lessons for Today`, angle: 'Practical Reflection' },
          { title: `${cleanInput} Explained Respectfully (${isShorts ? '60s Short' : 'Full Episode'})`, angle: 'Format Focus' },
          { title: `What Authentic Sources Teach About ${cleanInput}`, angle: 'Scholarly Curiosity' },
        ];

  return {
    demoMode: true,
    demoNotice: DEMO_MODE_NOTICE,
    toolId,
    headline: `${cleanInput} — Authentic Creator Blueprint (Demo Mode)`,
    primaryContent: isUrdu
      ? `[0:00–0:05 آغاز]\nبسم اللہ الرحمن الرحیم۔ آج کی اس ویڈیو میں ہم "${cleanInput}" کے موضوع پر مستند اور باادب انداز میں گفتگو کریں گے۔\n\n[مرکزی پیغام]\n1. مستند حوالہ: ہمیشہ قرآنِ مجید کی اصل آیت مصحف سے اور حدیث صحیح بخاری یا صحیح مسلم کے درست نمبر کے ساتھ پیش کریں۔\n2. عملی سبق: اس موضوع سے ایمان، صبر اور حسنِ اخلاق کا عملی پیغام واضح کریں۔\n3. اختتام: دعا اور ناظرین کے لیے بامقصد پیغام کے ساتھ ویڈیو مکمل کریں۔\n\n(مکمل کسٹم AI اسکرپٹ کے لیے Vercel/سرور میں GEMINI_API_KEY شامل کریں۔)`
      : isHindi
        ? `[0:00–0:05 शुरुआत]\nबिस्मिल्लाहिर रहमानिर रहीम। आज के इस वीडियो में हम "${cleanInput}" के विषय पर प्रामाणिक और सम्मानजनक जानकारी साझा करेंगे।\n\n[मुख्य भाग]\n1. प्रामाणिक संदर्भ: क़ुरआन की आयत मुसहफ़ से जाँच कर और हदीस को सहीह बुखारी या सहीह मुस्लिम के सटीक हवाले के साथ प्रस्तुत करें।\n2. जीवन का सबक़: इस विषय से सब्र, अख़लाक़ और रोज़मर्रा की ज़िंदगी में अमल करने योग्य सीख बताएँ।\n3. समापन: संक्षिप्त दुआ और दर्शकों के लिए सम्मानजनक संदेश के साथ वीडियो समाप्त करें।\n\n(पूरे कस्टम AI आउटपुट के लिए Vercel/सर्वर में GEMINI_API_KEY जोड़ें।)`
        : `[0:00–0:05 OPENING]\nBegin respectfully with a calm introduction to "${cleanInput}" and state the verified source category up front.\n\n[CORE PRESENTATION]\n1. Verified Foundation: Present only authenticated Quranic verses (verified directly against a printed Mushaf) and clearly cited Hadith (distinguishing Sahih al-Bukhari from other collections).\n2. Practical Reflection: Connect "${cleanInput}" to sincere character, patience, and daily application.\n3. Respectful Closing: Conclude with a brief Dua and invite viewers to reflect and share responsibly.\n\n(Add GEMINI_API_KEY in server/Vercel Environment Variables for full live AI generation tailored to your exact prompt.)`,
    arabicNote:
      'Verification Reminder: Always copy exact Arabic Quranic text (with full Tashkeel) from a verified printed/official Mushaf and verify exact Hadith wording before adding on-screen Arabic captions.',
    titles,
    description: `${cleanInput} — Presented with respect and authentic reference verification.\n\nNote: Always distinguish Sahih al-Bukhari narrations from other Hadith collections and classical history books.\n\n${
      isShorts ? '#Shorts #IslamicShorts #AuthenticIslam' : '#IslamicHistory #SahihBukhari #QuranGuidance'
    }`,
    hashtags: isShorts
      ? ['#Shorts', '#IslamicShorts', '#Quran', '#SahihBukhari', '#Seerah', '#IslamicReminder', '#Deen', '#HindiUrdu']
      : ['#IslamicKnowledge', '#Quran', '#SahihBukhari', '#SeeratUnNabi', '#IslamicHistory', '#AuthenticHadith', '#Deen'],
    tags: [
      cleanInput,
      `${cleanInput} authentic`,
      'sahih bukhari',
      'islamic history',
      'seerat un nabi',
      isShorts ? 'islamic shorts' : 'islamic documentary',
      'quran reminder',
    ],
    references,
    sourceClassification:
      'Demo Mode Authenticity Framework: Strictly separates Noble Quran, Sahih al-Bukhari, Sahih Muslim, and Classical Seerah/History works. Zero fabricated verses or Hadith numbers.',
    unverifiedWarning:
      'Unverified reports check: Never include popular social-media narrations without an authentic chain/reference. Clearly label any debated historical date as a classical historical report rather than Sahih Hadith.',
    scenePrompts: [
      {
        timestamp: '0:00–0:10',
        visualPrompt:
          'Deep emerald mosque archway at dawn illuminated by warm brass lanterns, calm atmospheric depth (strictly non-figurative, zero human or Prophet depictions).',
        cameraCue: 'Slow gentle push-in',
        audioCue: 'Calm natural ambient acoustics',
      },
      {
        timestamp: isShorts ? '0:10–0:35' : '0:10–02:00',
        visualPrompt:
          'Illuminated Islamic geometric border frame with clean readable calligraphy and citation card on dark emerald background.',
        cameraCue: 'Steady subtle drift',
        audioCue: 'Clear respectful narration',
      },
      {
        timestamp: isShorts ? '0:35–0:55' : '02:00–05:00',
        visualPrompt:
          'Twilight horizon over historic desert dunes and starry sky transitioning into clean reference summary card.',
        cameraCue: 'Slow wide pan',
        audioCue: 'Peaceful quiet fade',
      },
    ],
    thumbnailTexts: isUrdu
      ? ['مستند اسلامی پیغام', 'قرآن و سنت', 'سچی تاریخ', 'اہم سبق']
      : isHindi
        ? ['प्रामाणिक इस्लामिक इतिहास', 'क़ुरआन व सुन्नत', 'सच्चा संदर्भ', 'अहम सबक़']
        : ['VERIFIED HISTORY', 'AUTHENTIC HADITH', 'QURANIC GUIDANCE', 'KEY LESSON'],
    thumbnailConcept: {
      primaryText: isUrdu
        ? 'مستند پیغام'
        : isHindi
          ? 'सच्चा इस्लामिक ज्ञान'
          : 'AUTHENTIC KNOWLEDGE',
      secondaryText: isUrdu
        ? 'قرآن اور صحیح بخاری کے حوالے'
        : isHindi
          ? 'क़ुरआन व सहीह बुखारी के संदर्भ'
          : 'Verified References · Non-Figurative',
      badgeText: 'ISLAMIC STUDIO',
      suggestedPalette: 'islamic' as const,
      artDirection:
        'Emerald green marble arches, antique gold geometric border, warm lantern glow, crisp high-contrast typography. Strictly non-figurative—never depict Prophets.',
    },
    transliterationGuide: '',
    practicalTips: [
      'Display the exact source name (e.g., Surah name & Ayah number, or Sahih al-Bukhari + Hadith number) visibly on screen.',
      'Use only non-figurative visuals: mosque architecture, calligraphy, lanterns, landscapes, and clean typography.',
      'Keep narration dignified, calm, and free from sensationalized clickbait claims.',
      'Add GEMINI_API_KEY in Vercel Environment Variables to unlock full live multilingual AI generation across all 10 tools.',
    ],
    whatsappShareText: `${cleanInput} — Authentic Islamic reminder prepared with SUPER YOUTUBE STUDIO (Islamic Creator Mode).`,
    shortsPages: [],
  };
}
