import { IslamicToolId, VideoFormat } from '../types';

export interface IslamicToolDefinition {
  id: IslamicToolId;
  indexLabel: string;
  name: { en: string; hi: string };
  shortName: { en: string; hi: string };
  tagline: { en: string; hi: string };
  inputLabel: { en: string; hi: string };
  placeholder: { en: string; hi: string };
  subOptionLabel?: { en: string; hi: string };
  subOptions?: { value: string; label: { en: string; hi: string } }[];
  defaultFormat: VideoFormat;
  supportsFormatToggle: boolean;
  examples: { label: { en: string; hi: string }; seed: string }[];
}

export const ISLAMIC_CREATOR_TOOLS: IslamicToolDefinition[] = [
  {
    id: 'quran_seo',
    indexLabel: '01',
    name: { en: 'Quran Video SEO Generator', hi: 'क़ुरआन वीडियो SEO जनरेटर' },
    shortName: { en: 'Quran SEO', hi: 'क़ुरआन SEO' },
    tagline: {
      en: 'Respectful Surah & Tafsir titles, SEO descriptions, hashtags & Mushaf verification cues',
      hi: 'सूरह व तफ़सीर के लिए प्रामाणिक टाइटल, SEO डिस्क्रिप्शन, हैशटैग और टैग्स',
    },
    inputLabel: {
      en: 'Surah Name or Quranic Theme',
      hi: 'सूरह का नाम या क़ुरआनी विषय लिखें',
    },
    placeholder: {
      en: 'e.g., Surah Ar-Rahman heart-soothing recitation & lessons, or Surah Al-Kahf on Friday',
      hi: 'जैसे: सूरह अर-रहमान तिलावत व सबक़, या जुमा के दिन सूरह अल-कहफ़',
    },
    subOptionLabel: { en: 'Video Style', hi: 'वीडियो शैली' },
    subOptions: [
      { value: 'Recitation with Translation', label: { en: 'Recitation & Translation', hi: 'तिलावत व अनुवाद' } },
      { value: 'Tafsir & Reflection', label: { en: 'Tafsir & Reflection', hi: 'तफ़सीर व तदाब्बुर' } },
      { value: 'Memorization & Tajweed', label: { en: 'Memorization & Tajweed', hi: 'हिफ़्ज़ व तजवीद' } },
    ],
    defaultFormat: 'long',
    supportsFormatToggle: true,
    examples: [
      {
        label: { en: 'Surah Ar-Rahman', hi: 'सूरह अर-रहमान' },
        seed: 'Surah Ar-Rahman (Chapter 55) soothing recitation with Hindi & Urdu meaning',
      },
      {
        label: { en: 'Surah Al-Mulk Night', hi: 'सूरह अल-मुल्क' },
        seed: 'Surah Al-Mulk before sleeping — calm recitation and reflection',
      },
      {
        label: { en: 'Ayat-ul-Kursi', hi: 'आयतुल कुर्सी' },
        seed: 'Ayat-ul-Kursi (Surah Al-Baqarah 2:255) translation and significance',
      },
    ],
  },
  {
    id: 'sahih_hadith',
    indexLabel: '02',
    name: { en: 'Sahih Hadith Video Script Generator', hi: 'सहीह हदीस वीडियो स्क्रिप्ट जनरेटर' },
    shortName: { en: 'Sahih Hadith', hi: 'सहीह हदीस' },
    tagline: {
      en: 'Verified Hadith scripts separating Sahih al-Bukhari from other collections with exact citations',
      hi: 'सहीह बुखारी और अन्य हदीस किताबों के सटीक संदर्भ सहित प्रामाणिक वीडियो स्क्रिप्ट',
    },
    inputLabel: {
      en: 'Hadith Subject or Virtue',
      hi: 'हदीस का विषय लिखें',
    },
    placeholder: {
      en: 'e.g., Actions are judged by intentions (Niyyah), Kindness to parents, Control of anger',
      hi: 'जैसे: आमाल का दारोमदार नियत पर है, माता-पिता से हुस्ने-सुलूक, ग़ुस्से पर काबू',
    },
    subOptionLabel: { en: 'Primary Hadith Focus', hi: 'प्राथमिक हदीस संग्रह' },
    subOptions: [
      { value: 'Sahih al-Bukhari Primary', label: { en: 'Sahih al-Bukhari First', hi: 'सहीह बुखारी प्रमुख' } },
      { value: 'Sahih Bukhari & Sahih Muslim (Muttafaqun Alayh)', label: { en: 'Bukhari & Muslim', hi: 'बुखारी व मुस्लिम' } },
      { value: 'Authentic Sunan & Riyad-us-Saliheen', label: { en: 'Authentic Collections', hi: 'प्रामाणिक संग्रह' } },
    ],
    defaultFormat: 'shorts',
    supportsFormatToggle: true,
    examples: [
      {
        label: { en: 'Niyyah (Intentions)', hi: 'नियत (सहीह बुखारी 1)' },
        seed: 'Hadith on Actions are by Intentions (Innamal Amaal bin-Niyyat) in Sahih al-Bukhari',
      },
      {
        label: { en: 'Best Character', hi: 'बेहतरीन अख़लाक़' },
        seed: 'Authentic Hadith on good character (Husn-e-Akhlaq) and gentle speech',
      },
      {
        label: { en: 'Kindness to Mother', hi: 'माँ का मक़ाम' },
        seed: 'Who deserves good companionship most — Hadith on honoring parents in Sahih al-Bukhari',
      },
    ],
  },
  {
    id: 'islamic_history',
    indexLabel: '03',
    name: { en: 'Islamic History Documentary Generator', hi: 'इस्लामी इतिहास डॉक्यूमेंट्री जनरेटर' },
    shortName: { en: 'History Doc', hi: 'इतिहास डॉक्यूमेंट्री' },
    tagline: {
      en: 'Chronological documentary scripts distinguishing primary texts from classical historians',
      hi: 'तथ्यात्मक डॉक्यूमेंट्री स्क्रिप्ट, स्रोतों के वर्गीकरण और संदिग्ध रिवायतों की पहचान सहित',
    },
    inputLabel: {
      en: 'Historical Event, Battle or Civilization',
      hi: 'ऐतिहासिक घटना, ग़ज़वा या दौर लिखें',
    },
    placeholder: {
      en: 'e.g., Battle of Badr, Conquest of Makkah, House of Wisdom in Baghdad, Caliphate of Umar (RA)',
      hi: 'जैसे: ग़ज़वा-ए-बद्र, फ़तह-ए-मक्का, बैतुल हिकमा बग़दाद, हज़रत उमर (रज़ि.) का दौर',
    },
    subOptionLabel: { en: 'Documentary Tone', hi: 'डॉक्यूमेंट्री शैली' },
    subOptions: [
      { value: 'Cinematic Historical Documentary', label: { en: 'Cinematic Documentary', hi: 'सिनेमैटिक डॉक्यूमेंट्री' } },
      { value: 'Timeline & Educational Explainer', label: { en: 'Timeline Explainer', hi: 'टाइमलाइन व्याख्या' } },
      { value: 'Companion Biography Focus', label: { en: 'Companion Biography', hi: 'सहाबा जीवनी' } },
    ],
    defaultFormat: 'long',
    supportsFormatToggle: true,
    examples: [
      {
        label: { en: 'Battle of Badr', hi: 'ग़ज़वा-ए-बद्र' },
        seed: 'Battle of Badr (2 AH) historical context, patience, and lessons',
      },
      {
        label: { en: 'House of Wisdom', hi: 'बैतुल हिकमा' },
        seed: 'Bayt al-Hikmah (House of Wisdom) and early Muslim contributions to science and medicine',
      },
      {
        label: { en: 'Justice of Umar (RA)', hi: 'हज़रत उमर (रज़ि.) का इंसाफ़' },
        seed: 'Administration and justice during the Caliphate of Umar ibn al-Khattab (RA)',
      },
    ],
  },
  {
    id: 'seerat_studio',
    indexLabel: '04',
    name: { en: 'Seerat-un-Nabi ﷺ Content Studio', hi: 'सीरत-उन-नबी ﷺ कंटेंट स्टूडियो' },
    shortName: { en: 'Seerat ﷺ', hi: 'सीरत-उन-नबी ﷺ' },
    tagline: {
      en: 'Dignified Seerah scripts & non-figurative scene cues rooted in authentic sources',
      hi: 'नबी-ए-करीम ﷺ की सीरत पर मर्यादित स्क्रिप्ट, प्रामाणिक हवाले और सम्मानजनक विज़ुअल गाइड',
    },
    inputLabel: {
      en: 'Seerah Event, Phase or Noble Trait',
      hi: 'सीरत की घटना, दौर या ख़ास पहलू लिखें',
    },
    placeholder: {
      en: 'e.g., Hijrah to Madinah, Treaty of Hudaybiyyah, Mercy at Taif, Last Sermon (Hajjatul Wida)',
      hi: 'जैसे: हिजरत-ए-मदीना, सुलह-ए-हुदैबिया, ताइफ़ का सब्र, ख़ुत्बा हज्जतुल विदा',
    },
    subOptionLabel: { en: 'Seerah Format', hi: 'सीरत दृष्टिकोण' },
    subOptions: [
      { value: 'Reverent Episode Script', label: { en: 'Full Episode Script', hi: 'पूर्ण एपिसोड स्क्रिप्ट' } },
      { value: 'Practical Life Lessons', label: { en: 'Life Lessons', hi: 'जीवन के सबक़' } },
      { value: 'Multi-Part Series Outline', label: { en: 'Series Outline', hi: 'सीरीज़ रूपरेखा' } },
    ],
    defaultFormat: 'long',
    supportsFormatToggle: true,
    examples: [
      {
        label: { en: 'Hijrah to Madinah', hi: 'हिजरत-ए-मदीना' },
        seed: 'The Hijrah of Prophet Muhammad ﷺ from Makkah to Madinah and brotherhood of Ansar and Muhajirun',
      },
      {
        label: { en: 'Farewell Sermon', hi: 'ख़ुत्बा हज्जतुल विदा' },
        seed: 'Khutbah Hajjatul Wida (The Farewell Sermon) — universal message of human dignity and equality',
      },
      {
        label: { en: 'Conquest of Makkah', hi: 'फ़तह-ए-मक्का की माफ़ी' },
        seed: 'Mercy and forgiveness at the Conquest of Makkah (8 AH)',
      },
    ],
  },
  {
    id: 'naat_seo',
    indexLabel: '05',
    name: { en: 'Naat and Nasheed SEO Generator', hi: 'नात और नशीद SEO जनरेटर' },
    shortName: { en: 'Naat SEO', hi: 'नात व नशीद SEO' },
    tagline: {
      en: 'Respectful Naat & Nasheed titles, credit templates, hashtags & YouTube tags',
      hi: 'नात शरीफ़ व नशीद के लिए सम्मानजनक टाइटल, क्रेडिट डिस्क्रिप्शन, हैशटैग और टैग्स',
    },
    inputLabel: {
      en: 'Naat / Nasheed Title, Theme or Kalaam Focus',
      hi: 'नात या नशीद का शीर्षक या विषय लिखें',
    },
    placeholder: {
      en: 'e.g., Heart-touching Ramadan Naat acapella, Madinah Yaad Nasheed, Rabi-ul-Awwal Naat',
      hi: 'जैसे: रमज़ान स्पेशल नात शरीफ़, मदीने की याद नशीद, हम्द-ए-बारी तआला',
    },
    subOptionLabel: { en: 'Vocal Style', hi: 'आवाज़ शैली' },
    subOptions: [
      { value: 'Acapella / Vocals Only', label: { en: 'Vocals Only', hi: 'सिर्फ़ आवाज़ (Acapella)' } },
      { value: 'Daf Only Nasheed', label: { en: 'Daf Only', hi: 'दफ़ के साथ' } },
      { value: 'Lyric Video / Status', label: { en: 'Lyric Video', hi: 'लिरिक वीडियो' } },
    ],
    defaultFormat: 'long',
    supportsFormatToggle: true,
    examples: [
      {
        label: { en: 'Ramadan Naat', hi: 'रमज़ान नात' },
        seed: 'Peaceful Ramadan welcome Naat Sharif vocals only in Urdu and Hindi',
      },
      {
        label: { en: 'Madinah Nasheed', hi: 'मदीना नशीद' },
        seed: 'Emotional Madinah remembrance Arabic and Urdu Nasheed vocals only',
      },
      {
        label: { en: 'Hamd-e-Ilahi', hi: 'हम्द-ए-इलाही' },
        seed: 'Soulful Hamd praising Allah — calm lyrical video for morning reflection',
      },
    ],
  },
  {
    id: 'jummah_special',
    indexLabel: '06',
    name: { en: 'Jummah Special Content Generator', hi: 'जुमा स्पेशल कंटेंट जनरेटर' },
    shortName: { en: 'Jummah Special', hi: 'जुमा स्पेशल' },
    tagline: {
      en: 'Authentic Friday Sunnah scripts, Surah Al-Kahf reminders, SEO & WhatsApp messages',
      hi: 'जुमा की सुन्नतें, सूरह कहफ़ व दुरूद शरीफ़ पर स्क्रिप्ट, SEO और व्हाट्सएप संदेश',
    },
    inputLabel: {
      en: 'Jummah Special Topic or Focus',
      hi: 'जुमा स्पेशल विषय लिखें',
    },
    placeholder: {
      en: 'e.g., 5 Authentic Sunnahs of Jummah, Hour of Dua acceptance on Friday, Durood Shareef virtue',
      hi: 'जैसे: जुमा की 5 सुन्नतें, जुमा के दिन दुआ क़बूल होने की घड़ी, दुरूद शरीफ़ की फ़ज़ीलत',
    },
    subOptionLabel: { en: 'Jummah Format', hi: 'जुमा फ़ॉर्मेट' },
    subOptions: [
      { value: 'Jummah Sunnah Reminder', label: { en: 'Sunnah Reminder', hi: 'सुन्नत रिमाइंडर' } },
      { value: 'Jummah Status & Short', label: { en: 'Jummah Short / Status', hi: 'जुमा शॉर्ट / स्टेटस' } },
      { value: 'Pre-Khutbah Educational Talk', label: { en: 'Educational Talk', hi: 'विस्तृत बयान' } },
    ],
    defaultFormat: 'shorts',
    supportsFormatToggle: true,
    examples: [
      {
        label: { en: '5 Sunnahs of Jummah', hi: 'जुमा की 5 सुन्नतें' },
        seed: '5 Authentic Sunnahs of Friday (Jummah) with Sahih Bukhari and Sahih Muslim references',
      },
      {
        label: { en: 'Hour of Dua', hi: 'क़बूलियत की घड़ी' },
        seed: 'The special hour of Dua acceptance on Jummah — authentic Hadith explanation',
      },
      {
        label: { en: 'Surah Al-Kahf', hi: 'सूरह अल-कहफ़' },
        seed: 'Why reciting Surah Al-Kahf on Friday brings Noor and reflection',
      },
    ],
  },
  {
    id: 'islamic_shorts',
    indexLabel: '07',
    name: { en: 'Stories & Quotes Video Studio', hi: 'इस्लामी स्टोरी व कोट्स वीडियो स्टूडियो' },
    shortName: { en: 'Story & Quotes', hi: 'स्टोरी व कोट्स' },
    tagline: {
      en: 'Islamic History Stories (5s/scene) & Quotes/Naseehat (6s/quote) · Soft music only, HD visuals & 9:16 / 16:9 MP4 export',
      hi: 'इस्लामी इतिहास कहानियाँ (5s/सीन) और कोट्स व नसीहतें (6s/कोट) · केवल शांत संगीत, HD विज़ुअल्स व 9:16 / 16:9 MP4',
    },
    inputLabel: {
      en: 'Islamic Story or Quotes Topic',
      hi: 'इस्लामी कहानी या कोट्स का विषय चुनें',
    },
    placeholder: {
      en: 'e.g., Battle of Badr, Luqman al-Hakim Naseehat, Sabr & Shukr, Honoring Parents',
      hi: 'जैसे: ग़ज़वा-ए-बद्र, हकीम लुकमान की नसीहतें, सब्र और शुक्र, माँ-बाप की ख़िदमत',
    },
    defaultFormat: 'shorts',
    supportsFormatToggle: false,
    examples: [
      {
        label: { en: 'Battle of Badr', hi: 'ग़ज़वा-ए-बद्र' },
        seed: 'Battle of Badr (2 AH) — Patience, unity, and reliance on Allah',
      },
      {
        label: { en: 'Hijrah to Madinah', hi: 'हिजरत-ए-मदीना' },
        seed: 'The Hijrah to Madinah and the brotherhood of Ansar and Muhajirun',
      },
      {
        label: { en: 'House of Wisdom', hi: 'बैतुल हिकमा' },
        seed: 'Bayt al-Hikmah (House of Wisdom) in Baghdad and the Golden Age of Science',
      },
    ],
  },
  {
    id: 'islamic_thumbnail',
    indexLabel: '08',
    name: { en: 'Islamic Thumbnail Generator', hi: 'इस्लामिक थंबनेल जनरेटर' },
    shortName: { en: 'Thumbnail Maker', hi: 'इस्लामिक थंबनेल' },
    tagline: {
      en: 'Free HD PNG emerald & gold Islamic thumbnail studio + AI headline hooks (zero Prophet depictions)',
      hi: 'मुफ़्त HD PNG पन्ना-हरा व सुनहरा इस्लामिक थंबनेल स्टूडियो और AI टेक्स्ट सुझाव',
    },
    inputLabel: {
      en: 'Video Topic for Thumbnail Hooks & Design',
      hi: 'थंबनेल के लिए वीडियो का विषय लिखें',
    },
    placeholder: {
      en: 'e.g., Battle of Badr Documentary, Surah Al-Kahf Jummah Special, Sahih Bukhari Story',
      hi: 'जैसे: ग़ज़वा-ए-बद्र डॉक्यूमेंट्री, जुमा स्पेशल सूरह कहफ़, सहीह बुखारी की हदीस',
    },
    subOptionLabel: { en: 'Visual Theme', hi: 'विज़ुअल थीम' },
    subOptions: [
      { value: 'Emerald & Gold Documentary', label: { en: 'Emerald & Gold', hi: 'पन्ना हरा व सुनहरा' } },
      { value: 'Quran & Calligraphy Minimal', label: { en: 'Calligraphy Minimal', hi: 'कैलीग्राफ़ी मिनिमल' } },
      { value: 'Hijaz Twilight Historical', label: { en: 'Historical Twilight', hi: 'ऐतिहासिक ट्वाइलाइट' } },
    ],
    defaultFormat: 'long',
    supportsFormatToggle: true,
    examples: [
      {
        label: { en: 'Seerah Thumbnail', hi: 'सीरत थंबनेल' },
        seed: 'The Treaty of Hudaybiyyah — A Clear Victory (Documentary Thumbnail)',
      },
      {
        label: { en: 'Jummah Cover', hi: 'जुमा थंबनेल' },
        seed: 'Jummah Special — 5 Authentic Sunnahs Not to Miss',
      },
      {
        label: { en: 'Sahih Bukhari', hi: 'सहीह बुखारी' },
        seed: 'How Imam al-Bukhari Preserved Authentic Hadith',
      },
    ],
  },
  {
    id: 'hi_ur_converter',
    indexLabel: '09',
    name: { en: 'Hindi ↔ Urdu Content Converter', hi: 'हिंदी ↔ उर्दू कंटेंट कन्वर्टर' },
    shortName: { en: 'Hindi ↔ Urdu', hi: 'हिंदी ↔ उर्दू' },
    tagline: {
      en: 'Accurate Hindi to Urdu and Urdu to Hindi script conversion preserving Islamic honorifics & pronunciation',
      hi: 'इस्लामी अदब व शब्दावली सुरक्षित रखते हुए हिंदी से उर्दू और उर्दू से हिंदी रूपांतरण',
    },
    inputLabel: {
      en: 'Paste Your Hindi or Urdu Script / Title / Post',
      hi: 'अपना हिंदी या उर्दू टेक्स्ट / स्क्रिप्ट यहाँ पेस्ट करें',
    },
    placeholder: {
      en: 'Paste Hindi (हिंदी) or Urdu (اردو) text to convert cleanly with pronunciation guide...',
      hi: 'रूपांतरण के लिए हिंदी या उर्दू स्क्रिप्ट, टाइटल या डिस्क्रिप्शन लिखें...',
    },
    subOptionLabel: { en: 'Content Type', hi: 'कंटेंट प्रकार' },
    subOptions: [
      { value: 'YouTube Script / Narration', label: { en: 'Video Script', hi: 'वीडियो स्क्रिप्ट' } },
      { value: 'Title & Description', label: { en: 'Title & SEO', hi: 'टाइटल व डिस्क्रिप्शन' } },
      { value: 'Islamic Reminder / Post', label: { en: 'Islamic Post', hi: 'इस्लामिक पोस्ट' } },
    ],
    defaultFormat: 'long',
    supportsFormatToggle: false,
    examples: [
      {
        label: { en: 'Sample Hindi → Urdu', hi: 'नमूना हिंदी → उर्दू' },
        seed: 'अस्सलामु अलैकुम! आज के इस वीडियो में हम सहीह बुखारी की एक मशहूर हदीस से नियत की अहमियत और अच्छे अख़लाक़ का सबक़ सीखेंगे।',
      },
      {
        label: { en: 'Sample Urdu → Hindi', hi: 'नमूना उर्दू → हिंदी' },
        seed: 'السلام علیکم! آج کی اس ویڈیو میں ہم سیرتِ نبی ﷺ کے ایک عظیم واقعے یعنی صلحِ حدیبیہ سے صبر اور حکمت کا سبق سیکھیں گے۔',
      },
    ],
  },
  {
    id: 'islamic_titles',
    indexLabel: '10',
    name: { en: 'Islamic Video Title & Hashtag Generator', hi: 'इस्लामिक टाइटल और हैशटैग जनरेटर' },
    shortName: { en: 'Titles & Hashtags', hi: 'टाइटल व हैशटैग' },
    tagline: {
      en: '10 dignified, high-CTR titles (zero fake clickbait) + 15 curated hashtags & searchable tags',
      hi: '10 मर्यादित हाई-CTR टाइटल, 15 ट्रेंडिंग इस्लामिक हैशटैग और कीवर्ड टैग्स',
    },
    inputLabel: {
      en: 'Islamic Video Topic',
      hi: 'इस्लामिक वीडियो का विषय लिखें',
    },
    placeholder: {
      en: 'e.g., Importance of Tahajjud prayer, Stories of Sahaba patience, Ramadan preparation guide',
      hi: 'जैसे: तहज्जुद की नमाज़ की अहमियत, सहाबा के सब्र के वाक़िआत, रमज़ान की तैयारी',
    },
    subOptionLabel: { en: 'Category', hi: 'श्रेणी' },
    subOptions: [
      { value: 'Quran & Tafsir', label: { en: 'Quran', hi: 'क़ुरआन' } },
      { value: 'Sahih Hadith', label: { en: 'Hadith', hi: 'हदीस' } },
      { value: 'Seerah & History', label: { en: 'Seerah / History', hi: 'सीरत / इतिहास' } },
      { value: 'Reminder & Motivation', label: { en: 'Reminder', hi: 'इस्लामिक रिमाइंडर' } },
    ],
    defaultFormat: 'long',
    supportsFormatToggle: true,
    examples: [
      {
        label: { en: 'Tahajjud Peace', hi: 'तहज्जुद की शांति' },
        seed: 'The peace and blessing of praying Tahajjud in the last third of the night',
      },
      {
        label: { en: 'Ramadan Guide', hi: 'रमज़ान तैयारी' },
        seed: 'How to prepare your heart and routine for Ramadan according to Sunnah',
      },
      {
        label: { en: 'Patience in Trials', hi: 'मुश्किल में सब्र' },
        seed: 'Islamic guidance on patience (Sabr) and trusting Allah during hard times',
      },
    ],
  },
];

export const ISLAMIC_THUMBNAIL_BACKDROPS = [
  {
    id: 'emerald_arch',
    label: { en: 'Emerald Archway', hi: 'पन्ना मेहराब' },
    src: '/src/assets/images/islamic_thumb_emerald_arch_1797164341476.jpg',
    accent: '#D4AF37',
  },
  {
    id: 'makkah_kaaba',
    label: { en: 'Makkah & Kaaba', hi: 'मक्का व काबा' },
    src: '/src/assets/images/makkah_kaaba_night_1797269686850.jpg',
    accent: '#D4AF37',
  },
  {
    id: 'makkah_sunrise',
    label: { en: 'Makkah Sunrise', hi: 'मक्का सुबह' },
    src: '/src/assets/images/makkah_haram_sunrise_1797269690057.jpg',
    accent: '#F3D88B',
  },
  {
    id: 'madinah_nabawi',
    label: { en: 'Masjid-e-Nabawi', hi: 'मस्जिद-ए-नबवी' },
    src: '/src/assets/images/madinah_nabawi_courtyard_1797269688189.jpg',
    accent: '#10B981',
  },
  {
    id: 'green_dome',
    label: { en: 'Green Dome', hi: 'गुंबद-ए-ख़ज़रा' },
    src: '/src/assets/images/madinah_green_dome_1797269689495.jpg',
    accent: '#10B981',
  },
  {
    id: 'masjid_aqsa',
    label: { en: 'Masjid al-Aqsa', hi: 'मस्जिद अल-अक़्सा' },
    src: '/src/assets/images/masjid_al_aqsa_gold_1797269691334.jpg',
    accent: '#D4AF37',
  },
  {
    id: 'ramadan_night',
    label: { en: 'Ramadan & Jummah', hi: 'रमज़ान व जुम्मा' },
    src: '/src/assets/images/ramadan_jummah_night_1797269689674.jpg',
    accent: '#E8CC75',
  },
  {
    id: 'sanctuary_hero',
    label: { en: 'Lantern Sanctuary', hi: 'रोशन फ़ानूस' },
    src: '/src/assets/images/islamic_creator_hero_1797164343058.jpg',
    accent: '#10B981',
  },
  {
    id: 'islamic_gold',
    label: { en: 'Gold Horizon', hi: 'सुनहरा क्षितिज' },
    src: '/src/assets/images/thumb_bg_islamic_gold_1797163741311.jpg',
    accent: '#D4AF37',
  },
  {
    id: 'courtyard',
    label: { en: 'Mosque Courtyard', hi: 'मस्जिद आंगन' },
    src: '/src/assets/images/hero_islamic_courtyard_1797161707616.jpg',
    accent: '#E8CC75',
  },
  {
    id: 'manuscript',
    label: { en: 'Hadith Manuscript', hi: 'हदीस पांडुलिपि' },
    src: '/src/assets/images/bukhari_manuscript_desk_1797161708229.jpg',
    accent: '#D4AF37',
  },
  {
    id: 'hijaz',
    label: { en: 'Hijaz Twilight', hi: 'हिजाज़ शाम' },
    src: '/src/assets/images/hijaz_desert_oasis_1797161706904.jpg',
    accent: '#10B981',
  },
];

export const MY_ISLAMIC_CHANNEL_TAGS: string[] = [
  'Quran reflection',
  'Islamic history',
  'Quran in Hindi',
  'Islamic shorts',
  'Quranicayat',
  'Deeniyat',
  'Islamic reminders',
  'Allah ke message',
  'Quran teaching',
  'Sukoon',
  'Muslim shorts',
  'Islamic Gyan',
  'Quran translation',
  'Hidayat',
  'Dua',
  'Deen',
  'Islamic status',
  'Shorts',
];

export const MY_ISLAMIC_CHANNEL_HASHTAGS: string[] = [
  '#QuranReflection',
  '#IslamicHistory',
  '#QuranInHindi',
  '#IslamicShorts',
  '#QuranicAyat',
  '#Deeniyat',
  '#IslamicReminders',
  '#AllahKeMessage',
  '#QuranTeaching',
  '#Sukoon',
  '#MuslimShorts',
  '#IslamicGyan',
  '#QuranTranslation',
  '#Hidayat',
  '#Dua',
  '#Deen',
  '#IslamicStatus',
  '#Shorts',
];
