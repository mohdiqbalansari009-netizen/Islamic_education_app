import { ContentToolMode, UILanguage, VideoFormat } from '../types';

export const STUDIO_COPY = {
  brand: 'SUPER YOUTUBE STUDIO',
  nav: {
    home: { en: 'Home', hi: 'होम' },
    seo: { en: 'SEO Studio', hi: 'SEO स्टूडियो' },
    content: { en: 'Content Studio', hi: 'कंटेंट स्टूडियो' },
    growth: { en: 'Channel Growth', hi: 'चैनल ग्रोथ' },
    islamic: { en: 'Islamic', hi: 'इस्लामिक' },
  },
  navFull: {
    home: { en: 'Home Dashboard', hi: 'होम डैशबोर्ड' },
    seo: { en: 'YouTube SEO Studio', hi: 'YouTube SEO स्टूडियो' },
    content: { en: 'AI Content Studio', hi: 'AI कंटेंट स्टूडियो' },
    growth: { en: 'Channel Growth Studio', hi: 'चैनल ग्रोथ स्टूडियो' },
    islamic: { en: 'Islamic Creator Mode', hi: 'इस्लामिक क्रिएटर मोड' },
  },
  common: {
    shorts: { en: 'YouTube Shorts', hi: 'यूट्यूब शॉर्ट्स' },
    longVideo: { en: 'Long Video', hi: 'लॉन्ग वीडियो' },
    copy: { en: 'Copy', hi: 'कॉपी' },
    copied: { en: 'Copied', hi: 'कॉपी हो गया' },
    share: { en: 'Share', hi: 'शेयर करें' },
    saveProject: { en: 'Save Project', hi: 'प्रोजेक्ट सेव करें' },
    saved: { en: 'Saved Locally', hi: 'सेव हो गया' },
    delete: { en: 'Delete', hi: 'हटाएँ' },
    generate: { en: 'Generate', hi: 'जनरेट करें' },
    generating: { en: 'Generating...', hi: 'तैयार हो रहा है...' },
    installApp: { en: 'Install App', hi: 'ऐप इंस्टॉल करें' },
    offlineNotice: {
      en: 'You are offline. Saved projects and the HD Thumbnail Canvas still work locally; connect to the internet for AI generation.',
      hi: 'आप ऑफ़लाइन हैं। सेव किए गए प्रोजेक्ट्स और HD थंबनेल कैनवास ऑफ़लाइन चलते रहेंगे; AI जनरेशन के लिए इंटरनेट कनेक्ट करें।',
    },
  },
  home: {
    kicker: {
      en: 'AI-POWERED CREATOR WORKSPACE',
      hi: 'AI-संचालित क्रिएटर वर्कस्पेस',
    },
    title: {
      en: 'Plan, Script, Optimize & Grow Your YouTube Channel',
      hi: 'अपने YouTube चैनल के लिए स्क्रिप्ट, SEO, थंबनेल और ग्रोथ प्लान बनाएँ',
    },
    subtitle: {
      en: 'Generate high-CTR titles, multilingual SEO packs, authentic Islamic history scripts, downloadable HD thumbnails, and honest channel growth plans—free and mobile-ready.',
      hi: 'हाई-CTR टाइटल, हिंदी/उर्दू/अंग्रेज़ी/हिंग्लिश SEO, प्रामाणिक इस्लामी इतिहास स्क्रिप्ट, डाउनलोड करने योग्य HD थंबनेल और चैनल ग्रोथ प्लान तैयार करें।',
    },
    quickAccess: { en: 'Creator Studios', hi: 'क्रिएटर स्टूडियो टूल्स' },
    shortcutsTitle: { en: 'Shorts & Long Video Shortcuts', hi: 'शॉर्ट्स और लॉन्ग वीडियो शॉर्टकट्स' },
    recentProjects: { en: 'Recent Saved Projects', hi: 'हाल के सेव किए गए प्रोजेक्ट्स' },
    emptyProjects: {
      en: 'No saved projects yet. Generate an SEO pack, script, or channel plan and click "Save Project" to store it locally on your device.',
      hi: 'अभी कोई प्रोजेक्ट सेव नहीं है। SEO, स्क्रिप्ट या ग्रोथ प्लान बनाकर "प्रोजेक्ट सेव करें" दबाएँ।',
    },
    trendingTitle: { en: 'Trending Creator Content Ideas', hi: 'ट्रेंडिंग कंटेंट आइडियाज़' },
  },
};

export interface TrendingIdea {
  id: string;
  niche: { en: string; hi: string };
  format: VideoFormat;
  title: { en: string; hi: string };
  hook: { en: string; hi: string };
  topicSeed: string;
  recommendedContentMode: ContentToolMode;
}

export const TRENDING_CREATOR_IDEAS: TrendingIdea[] = [
  {
    id: 'trend-1',
    niche: { en: 'Islamic History', hi: 'इस्लामी इतिहास' },
    format: 'shorts',
    title: {
      en: 'Why the Treaty of Hudaybiyyah Was Called a Clear Victory',
      hi: 'सुलह-ए-हुदैबिया को क़ुरआन ने "फ़तह-ए-मुबीन" क्यों कहा?',
    },
    hook: {
      en: 'Start with the surprising diplomatic turning point in 6 AH (Sahih Bukhari 2731).',
      hi: '6 हिजरी के उस ऐतिहासिक कूटनीतिक मोड़ से शुरुआत करें (सहीह बुखारी 2731)।',
    },
    topicSeed: 'Treaty of Hudaybiyyah 6 AH Clear Victory in Sahih Bukhari',
    recommendedContentMode: 'islamic_story',
  },
  {
    id: 'trend-2',
    niche: { en: 'Islamic History', hi: 'इस्लामी इतिहास' },
    format: 'long',
    title: {
      en: 'How Imam al-Bukhari Verified Hadith Across 16 Years of Travel',
      hi: 'इमाम बुखारी (रह.) ने 16 वर्षों में सहीह हदीसों को कैसे सत्यापित किया?',
    },
    hook: {
      en: 'Documentary breakdown of Isnad verification and scholarly rigor.',
      hi: 'इस्नाद और हदीस-जाँच की वैज्ञानिक पद्धति पर डॉक्यूमेंट्री स्क्रिप्ट।',
    },
    topicSeed: 'How Imam al-Bukhari compiled Sahih al-Bukhari over 16 years',
    recommendedContentMode: 'islamic_story',
  },
  {
    id: 'trend-3',
    niche: { en: 'YouTube Growth', hi: 'यूट्यूब ग्रोथ' },
    format: 'shorts',
    title: {
      en: '3-Second Retention Hooks That Stop Viewers From Swiping',
      hi: 'पहले 3 सेकंड के हुक जो दर्शकों को वीडियो पर रोकें',
    },
    hook: {
      en: 'Show a weak opening vs. a curiosity-driven visual opening.',
      hi: 'सामान्य शुरुआत बनाम जिज्ञासा जगाने वाली शुरुआत का तुलनात्मक उदाहरण।',
    },
    topicSeed: '3 second YouTube Shorts retention hook formula for creators',
    recommendedContentMode: 'script',
  },
  {
    id: 'trend-4',
    niche: { en: 'Storytelling & Tech', hi: 'कहानी व टेक' },
    format: 'long',
    title: {
      en: 'House of Wisdom (Bayt al-Hikmah): Forgotten Scholars of Science',
      hi: 'बैतुल हिकमा: इस्लामी स्वर्ण युग के महान वैज्ञानिक और आविष्कार',
    },
    hook: {
      en: 'Al-Khwarizmi, Ibn al-Haytham, and Al-Qarawiyyin University.',
      hi: 'अल-ख़्वारिज़्मी, इब्नुल हैसम और अल-क़रविय्यीन विश्वविद्यालय की कहानी।',
    },
    topicSeed: 'House of Wisdom Baghdad Islamic Golden Age scientists documentary',
    recommendedContentMode: 'scene_prompts',
  },
];

export const THUMBNAIL_BACKDROPS = [
  {
    id: 'crimson',
    label: { en: 'Crimson Spotlight', hi: 'क्रिमसन स्पॉटलाइट' },
    src: '/src/assets/images/thumb_bg_crimson_drama_1797163742621.jpg',
    accent: '#E11D48',
    secondaryAccent: '#F59E0B',
  },
  {
    id: 'islamic',
    label: { en: 'Islamic Gold Horizon', hi: 'इस्लामी गोल्ड होराइज़न' },
    src: '/src/assets/images/thumb_bg_islamic_gold_1797163741311.jpg',
    accent: '#D4AF37',
    secondaryAccent: '#FAFAFA',
  },
  {
    id: 'studio',
    label: { en: 'Creator Desk Obsidian', hi: 'क्रिएटर स्टूडियो डेस्क' },
    src: '/src/assets/images/studio_hero_backdrop_1797163742533.jpg',
    accent: '#EF233C',
    secondaryAccent: '#D4AF37',
  },
  {
    id: 'gold',
    label: { en: 'Hijaz Desert Twilight', hi: 'हिजाज़ डेज़र्ट ट्वाइलाइट' },
    src: '/src/assets/images/hijaz_desert_oasis_1797161706904.jpg',
    accent: '#E8CC75',
    secondaryAccent: '#FFFFFF',
  },
  {
    id: 'library',
    label: { en: 'House of Wisdom Hall', hi: 'बैतुल हिकमा लाइब्रेरी' },
    src: '/src/assets/images/house_of_wisdom_library_1797161707410.jpg',
    accent: '#D4AF37',
    secondaryAccent: '#F43F5E',
  },
];

export function t(
  obj: { en: string; hi: string },
  lang: UILanguage
): string {
  return obj[lang];
}
