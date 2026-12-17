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

const VALID_VISUAL_KEYS = [
  'makkah_kaaba_video',
  'madinah_nabawi_video',
  'green_dome_video',
  'makkah_sunrise_video',
  'masjid_aqsa_video',
  'rain_courtyard_video',
  'quran_sunbeams_video',
  'ancient_city_video',
  'makkah_kaaba_night',
  'makkah_haram_sunrise',
  'madinah_sunset_dome',
  'madinah_nabawi_courtyard',
  'madinah_green_dome',
  'masjid_al_aqsa_gold',
  'quran_rehal_closeup',
  'rain_mosque_courtyard',
  'arabian_night_moonlight',
  'geometric_lantern_arch',
  'ancient_islamic_city_dawn',
  'ramadan_jummah_night',
  'mountain_dawn',
  'caravan_dunes',
  'madinah_palms',
  'desert_oasis',
  'manuscript_desk',
  'house_of_wisdom',
  'observatory_dome',
  'courtyard_sanctuary',
  'turquoise_dome',
  'andalusia_arches',
  'historic_harbor',
  'emerald_arch',
  'lantern_hall',
  'golden_citadel',
] as const;

type VisualKey = (typeof VALID_VISUAL_KEYS)[number];
type ContentMode = 'story' | 'quotes';

const VALID_CAMERA_MOTIONS = [
  'drone_aerial',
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

const VALID_SFX_CUES = ['deep_drum', 'page_turn', 'whoosh', 'chime'] as const;
const VALID_MUSIC_MOODS = ['sanctuary_ambient', 'desert_oud', 'epic_percussion'] as const;

type OutputLangCode = 'hi' | 'ur' | 'en' | 'hinglish';

function normalizeSceneCount(raw: unknown): number {
  const num = typeof raw === 'number' ? Math.round(raw) : Number(raw);
  if (!Number.isFinite(num)) return 4;
  return Math.max(4, Math.min(30, num));
}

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

interface DemoBeatTemplate {
  title: string;
  captionText: (topic: string) => string;
  captions: (topic: string) => [string, string];
  attribution?: string;
  urduCaptionText?: string;
  urduAttribution?: string;
  visualKey: VisualKey;
  tags?: string[];
}

function getDemoStoryBank(language: OutputLangCode): DemoBeatTemplate[] {
  if (language === 'hi') {
    return [
      {
        title: 'ऐतिहासिक भोर',
        captionText: (t) => `इस्लामी इतिहास में ${t} सब्र, ईमान और सच्चाई की एक अमर दास्तान है।`,
        captions: (t) => [t.slice(0, 38), 'सब्र और ईमान की अमर दास्तान'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'समय और परिस्थिति',
        captionText: () => 'उस दौर के कठिन हालात ने सच्चे विश्वासियों के धैर्य और संकल्प की परीक्षा ली।',
        captions: () => ['कठिन हालात में धैर्य और', 'अटूट संकल्प की ऐतिहासिक परीक्षा'],
        visualKey: 'caravan_dunes',
      },
      {
        title: 'प्रामाणिक स्रोत',
        captionText: () => 'सच्चा इतिहास क़ुरआन, सहीह हदीस और सीरत के प्रामाणिक संदर्भों से समझा जाता है।',
        captions: () => ['क़ुरआन, सहीह हदीस और सीरत के', 'प्रामाणिक संदर्भों से सच्चा इतिहास'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'सलाह और मशवरा',
        captionText: () => 'हर बड़े क़दम से पहले आपसी मशवरा, अमानतदारी और हिकमत को सबसे ऊपर रखा गया।',
        captions: () => ['आपसी मशवरा और हिकमत', 'हर बड़े फ़ैसले की नींव'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'मदीना की शांति',
        captionText: () => 'मदीना के शांत बाग़ों में भाईचारे, सहयोग और आपसी सम्मान की नई नींव रखी गई।',
        captions: () => ['भाईचारे और सहयोग की', 'ऐतिहासिक नींव मदीना में'],
        visualKey: 'madinah_palms',
      },
      {
        title: 'अल्लाह पर भरोसा',
        captionText: () => 'कम साधनों के बावजूद सच्चे तवक्कुल और दुआ ने दिलों को बेमिसाल ताक़त दी।',
        captions: () => ['कम साधनों में भी सच्चा तवक्कुल', 'और दुआ की बेमिसाल शक्ति'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'सफ़र और संघर्ष',
        captionText: () => 'रेगिस्तानी रास्तों और लंबी यात्राओं ने अद्भुत अनुशासन और एकता को जन्म दिया।',
        captions: () => ['कठिन रास्तों पर अद्भुत', 'अनुशासन और एकता का परिचय'],
        visualKey: 'desert_oasis',
      },
      {
        title: 'न्याय और करुणा',
        captionText: () => 'इस्लामी नेतृत्व की पहचान हमेशा इंसाफ़, रहमदिली और ज़िम्मेदारी से होती रही है।',
        captions: () => ['इंसाफ़, रहमदिली और ज़िम्मेदारी', 'सच्चे नेतृत्व की पहचान'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'इल्म की रोशनी',
        captionText: () => 'इल्म और तहक़ीक़ की परंपरा ने पूरी दुनिया के लिए ज्ञान के नए दरवाज़े खोले।',
        captions: () => ['इल्म और तहक़ीक़ की रोशनी', 'पूरी दुनिया के लिए मार्गदर्शन'],
        visualKey: 'house_of_wisdom',
      },
      {
        title: 'सितारों और विज्ञान की खोज',
        captionText: () => 'इस्लामी विद्वानों ने खगोल, गणित और चिकित्सा में सत्य की खोज को आगे बढ़ाया।',
        captions: () => ['खगोल, गणित और विज्ञान में', 'विद्वानों का अमर योगदान'],
        visualKey: 'observatory_dome',
      },
      {
        title: 'वास्तुकला और सौंदर्य',
        captionText: () => 'सभ्यता के हर दौर में मस्जिदों और आंगनों ने शांति, सलीक़े और सौंदर्य का संदेश दिया।',
        captions: () => ['शांति, सलीक़े और सौंदर्य की', 'अद्वितीय ऐतिहासिक विरासत'],
        visualKey: 'andalusia_arches',
      },
      {
        title: 'व्यापार और ईमानदारी',
        captionText: () => 'समुद्री और थल मार्गों पर मुस्लिम व्यापारियों की सच्चाई से विश्वास का रिश्ता बना।',
        captions: () => ['व्यापार में ईमानदारी और सच्चाई', 'दिलों को जीतने का ज़रिया'],
        visualKey: 'historic_harbor',
      },
      {
        title: 'अटूट एकता',
        captionText: () => 'रंग, भाषा और क्षेत्र से ऊपर उठकर इंसानियत और भाईचारे को सम्मान दिया गया।',
        captions: () => ['इंसानियत और भाईचारा', 'हर भेदभाव से ऊपर'],
        visualKey: 'emerald_arch',
      },
      {
        title: 'निर्णायक मोड़',
        captionText: (t) => `${t} ने आने वाली पीढ़ियों को सिखाया कि सच्चाई हमेशा टिकी रहती है।`,
        captions: () => ['निर्णायक मोड़ ने सिखाया', 'सच्चाई हमेशा अमर रहती है'],
        visualKey: 'golden_citadel',
      },
      {
        title: 'क्षमा और उदारता',
        captionText: () => 'शक्ति मिलने के बाद भी माफ़ी और नरमी का रास्ता चुनना सबसे बड़ी महानता है।',
        captions: () => ['शक्ति के बाद भी माफ़ी', 'और उदारता की सर्वोच्च मिसाल'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'सच्चा चरित्र',
        captionText: () => 'अच्छे अख़लाक़, वचन निभाना और कमज़ोरों की मदद करना हर युग की सबसे बड़ी जीत है।',
        captions: () => ['अच्छे अख़लाक़ और वचन निभाना', 'हर दौर की सबसे बड़ी जीत'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'इतिहास की अमानत',
        captionText: () => 'प्रामाणिक इतिहास को बिना मिलावट अगली पीढ़ी तक पहुँचाना हमारी साझा ज़िम्मेदारी है।',
        captions: () => ['प्रामाणिक इतिहास की अमानत', 'अगली पीढ़ी तक सच्चा संदेश'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'आत्मचिंतन का पल',
        captionText: () => 'इतिहास केवल पढ़ने के लिए नहीं, बल्कि अपने किरदार को बेहतर बनाने का आईना है।',
        captions: () => ['इतिहास केवल कहानी नहीं', 'किरदार सँवारने का आईना है'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'उम्मीद और दुआ',
        captionText: () => 'अल्लाह हमें सच्चे इल्म, सब्र, इंसाफ़ और उम्मत की भलाई के रास्ते पर चलाए।',
        captions: () => ['सच्चे इल्म, सब्र और इंसाफ़ की', 'दिल से दुआ और संकल्प'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'आज का सबक़',
        captionText: () => 'आइए इल्म, इंसाफ़ और अच्छे अख़लाक़ को अपनी रोज़मर्रा की ज़िंदगी में अपनाएँ।',
        captions: () => ['इल्म, इंसाफ़ और अच्छे अख़लाक़', 'प्रामाणिक इतिहास को शेयर करें'],
        visualKey: 'golden_citadel',
      },
    ];
  }

  if (language === 'ur') {
    return [
      {
        title: 'تاریخی آغاز',
        captionText: (t) => `اسلامی تاریخ میں ${t} صبر، حکمت اور توکل کی ایک روشن مثال ہے۔`,
        captions: (t) => [t.slice(0, 38), 'صبر اور حکمت کی روشن مثال'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'تاریخی پس منظر',
        captionText: () => 'اس دور کے کٹھن حالات نے اہلِ ایمان کے عزم اور استقامت کا امتحان لیا۔',
        captions: () => ['کٹھن حالات میں عزم اور', 'استقامت کا عظیم امتحان'],
        visualKey: 'caravan_dunes',
      },
      {
        title: 'مستند حوالہ',
        captionText: () => 'مستند تاریخ کو ہمیشہ قرآن، صحیح احادیث اور کتبِ سیرت کی روشنی میں بیان کیا جاتا ہے۔',
        captions: () => ['قرآن، صحیح احادیث اور کتبِ سیرت', 'کی روشنی میں مستند بیان'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'باہمی مشاورت',
        captionText: () => 'ہر اہم مرحلے پر مشاورت، دیانت داری اور حکمت کو اولیت دی گئی۔',
        captions: () => ['مشاورت اور حکمت', 'ہر بڑے فیصلے کی بنیاد'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'مدینہ کی اخوت',
        captionText: () => 'مدینہ منورہ کے پُرسکون ماحول میں اخوت، ایثار اور بھائی چارے کی تاریخ رقم ہوئی۔',
        captions: () => ['مدینہ میں اخوت، ایثار اور', 'بھائی چارے کی لازوال مثال'],
        visualKey: 'madinah_palms',
      },
      {
        title: 'اللہ پر توکل',
        captionText: () => 'محدود وسائل کے باوجود سچے توکل اور دعا نے دلوں کو غیر معمولی قوت بخشی۔',
        captions: () => ['سچا توکل اور دعا', 'مومن کی سب سے بڑی طاقت'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'عزم اور سفر',
        captionText: () => 'صحرا کے طویل راستوں نے نظم و ضبط، قربانی اور اتحاد کا سبق دیا۔',
        captions: () => ['کٹھن راستوں پر نظم و ضبط', 'اور اتحاد کی روشن علامت'],
        visualKey: 'desert_oasis',
      },
      {
        title: 'عدل و انصاف',
        captionText: () => 'اسلامی قیادت کا اصل معیار ہمیشہ عدل، رحم دلی اور امانت داری رہا ہے۔',
        captions: () => ['عدل، رحم دلی اور امانت داری', 'حقیقی قیادت کی پہچان'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'علم کا عروج',
        captionText: () => 'علم و تحقیق کی اس روایت نے پوری انسانیت کے لیے ترقی کے نئے دروازے کھولے۔',
        captions: () => ['علم و تحقیق کی روشنی', 'پوری انسانیت کے لیے رہنمائی'],
        visualKey: 'house_of_wisdom',
      },
      {
        title: 'سائنس اور فلکیات',
        captionText: () => 'مسلمان سائنس دانوں نے فلکیات، ریاضی اور طب میں بے مثال خدمات انجام دیں۔',
        captions: () => ['فلکیات، ریاضی اور طب میں', 'مسلمان علماء کی عظیم خدمات'],
        visualKey: 'observatory_dome',
      },
      {
        title: 'تہذیب اور فنِ تعمیر',
        captionText: () => 'مساجد اور علمی مراکز نے ہر زمانے میں سکون، وقار اور تہذیب کا پیغام دیا۔',
        captions: () => ['سکون، وقار اور اسلامی تہذیب کا', 'لازوال تاریخی ورثہ'],
        visualKey: 'andalusia_arches',
      },
      {
        title: 'تجارت اور دیانت',
        captionText: () => 'بحری اور بری راستوں پر دیانت دار تجارت نے دنیا بھر میں اعتماد قائم کیا۔',
        captions: () => ['تجارت میں سچائی اور دیانت', 'دلوں کو جیتنے کا ذریعہ'],
        visualKey: 'historic_harbor',
      },
      {
        title: 'انسانی مساوات',
        captionText: () => 'رنگ و نسل سے بالاتر ہو کر تقویٰ اور حسنِ اخلاق کو اصل شرف قرار دیا گیا۔',
        captions: () => ['تقویٰ اور حسنِ اخلاق ہی', 'اصل انسانی شرف ہے'],
        visualKey: 'emerald_arch',
      },
      {
        title: 'فیصلہ کن موڑ',
        captionText: (t) => `${t} نے آنے والی نسلوں کو سکھایا کہ حق ہمیشہ غالب رہتا ہے۔`,
        captions: () => ['فیصلہ کن موڑ کا سبق', 'حق اور سچائی ہمیشہ قائم ہے'],
        visualKey: 'golden_citadel',
      },
      {
        title: 'عفو و درگزر',
        captionText: () => 'اقتدار اور قدرت کے باوجود معافی اور نرمی اختیار کرنا سب سے بڑا کمال ہے۔',
        captions: () => ['قدرت کے باوجود عفو و درگزر', 'اسلامی تاریخ کا سنہرا باب'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'حسنِ کردار',
        captionText: () => 'وعدہ وفائی، سچائی اور کمزوروں کی مدد ہر عہد کی سب سے بڑی کامیابی ہے۔',
        captions: () => ['وعدہ وفائی اور سچائی', 'ہر دور کی اصل کامیابی'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'تاریخ کی امانت',
        captionText: () => 'مستند اسلامی تاریخ کو صحیح حوالوں کے ساتھ اگلی نسل تک پہنچانا ہماری ذمہ داری ہے۔',
        captions: () => ['مستند تاریخ کی حفاظت', 'ہماری مشترکہ ذمہ داری'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'غور و فکر',
        captionText: () => 'تاریخ صرف ماضی کی کہانی نہیں بلکہ اپنے کردار کی اصلاح کا آئینہ ہے۔',
        captions: () => ['تاریخ اپنے کردار کی اصلاح کا', 'ایک روشن آئینہ ہے'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'دعا اور امید',
        captionText: () => 'اللہ تعالیٰ ہمیں علمِ نافع، صبر، عدل اور حسنِ اخلاق کی توفیق عطا فرمائے۔',
        captions: () => ['علمِ نافع، صبر اور عدل کی', 'خلوصِ دل سے دعا'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'عملی پیغام',
        captionText: () => 'آئیے علم، عدل اور حسنِ اخلاق کو اپنی زندگی کا حصہ بنائیں۔',
        captions: () => ['علم، عدل اور حسنِ اخلاق اپنائیں', 'مستند اسلامی تاریخ شیئر کریں'],
        visualKey: 'golden_citadel',
      },
    ];
  }

  if (language === 'hinglish') {
    return [
      {
        title: 'Historical Dawn',
        captionText: (t) => `Islamic history mein ${t} sabr, hikmat aur yaqeen ki ek azim misaal hai.`,
        captions: (t) => [t.slice(0, 38), 'Sabr aur Yaqeen ki Azim Misaal'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'The Context',
        captionText: () => 'Us daur ke mushkil halaat ne sachai aur himmat ka bada imtihaan liya.',
        captions: () => ['Mushkil halaat mein sachai aur', 'himmat ka itihasik imtihaan'],
        visualKey: 'caravan_dunes',
      },
      {
        title: 'Authentic Sources',
        captionText: () => 'Sacche historians hamesha Quran, Sahih Hadith aur classical Seerah ko alag pehchante hain.',
        captions: () => ['Quran, Sahih Hadith aur Seerah', 'Verified Historical Context'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'Wisdom & Consultation',
        captionText: () => 'Har bade faisle se pehle mashwara, amanatdari aur hikmat ko sabse upar rakha gaya.',
        captions: () => ['Mashwara aur Hikmat', 'Har Bade Faisle ki Buniyaad'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'Brotherhood in Madinah',
        captionText: () => 'Madinah ke sukoon bhare baaghon mein bhaichare aur madad ki nayi misaal qayam hui.',
        captions: () => ['Madinah mein Bhaichare aur', 'Ekta ki Azim Misaal'],
        visualKey: 'madinah_palms',
      },
      {
        title: 'Trust in Allah',
        captionText: () => 'Kam wasail ke bawajood sacche tawakkul aur dua ne dilon ko nayi taaqat di.',
        captions: () => ['Saccha Tawakkul aur Dua', 'Dilon ki Sabse Badi Taaqat'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'The Journey',
        captionText: () => 'Registani raaston aur lambe safar ne discipline aur ittehad ko mazboot banaya.',
        captions: () => ['Safar aur Sangharsh ne', 'Ittehad ko Mazboot Banaya'],
        visualKey: 'desert_oasis',
      },
      {
        title: 'Justice & Mercy',
        captionText: () => 'Islamic leadership ki pehchan hamesha insaaf, rahmadili aur zimmedari se hui.',
        captions: () => ['Insaaf aur Rahmadili', 'Sacchi Leadership ki Pehchan'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'Age of Knowledge',
        captionText: () => 'Ilm aur tehqeeq ki is riwayat ne poori duniya ke liye gyan ke darwaze khole.',
        captions: () => ['Ilm aur Tehqeeq ki Roshni', 'Poori Duniya ke Liye'],
        visualKey: 'house_of_wisdom',
      },
      {
        title: 'Stars & Discovery',
        captionText: () => 'Islamic scholars ne astronomy, math aur medicine mein yaadgaar khidmat ki.',
        captions: () => ['Astronomy aur Science mein', 'Scholars ka Yaadgaar Yogdan'],
        visualKey: 'observatory_dome',
      },
      {
        title: 'Civilization & Grace',
        captionText: () => 'Masjidon aur aanganon ne har daur mein sukoon aur tehzeeb ka paigham diya.',
        captions: () => ['Sukoon aur Tehzeeb ki', 'Sunehri Virasat'],
        visualKey: 'andalusia_arches',
      },
      {
        title: 'Honest Trade',
        captionText: () => 'Samundari aur zameeni raaston par imaandari ne duniya bhar mein bharosa jeeta.',
        captions: () => ['Imaandari aur Sachai se', 'Duniya Bhar mein Bharosa'],
        visualKey: 'historic_harbor',
      },
      {
        title: 'Human Dignity',
        captionText: () => 'Rang aur nasl se upar uthkar insaniyat aur acche akhlaq ko izzat di gayi.',
        captions: () => ['Insaniyat aur Acche Akhlaq', 'Sabse Badi Izzat'],
        visualKey: 'emerald_arch',
      },
      {
        title: 'Turning Point',
        captionText: (t) => `${t} ne aane wali naslon ko dikhaya ki haq hamesha qayam rehta hai.`,
        captions: () => ['Turning Point ka Sabaq', 'Haq Hamesha Qayam Rehta Hai'],
        visualKey: 'golden_citadel',
      },
      {
        title: 'Forgiveness & Strength',
        captionText: () => 'Taaqat milne ke baad bhi maafi aur narmi chunna sabse badi bulandi hai.',
        captions: () => ['Taaqat ke Baad bhi Maafi', 'Sabse Badi Bulandi'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'Noble Character',
        captionText: () => 'Wada nibhana, sach bolna aur kamzoron ki madad karna har daur ki jeet hai.',
        captions: () => ['Wada Nibhana aur Sachai', 'Har Daur ki Sabse Badi Jeet'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'Preserving Truth',
        captionText: () => 'Authentic history ko bina milawat aage badhana hum sabki zimmedari hai.',
        captions: () => ['Authentic History ki Amanat', 'Agli Peedhi tak Saccha Paigham'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'Reflection',
        captionText: () => 'History sirf padhne ki kahani nahi balki apna kirdaar sanwarne ka aaina hai.',
        captions: () => ['History Sirf Kahani Nahi', 'Kirdaar Sanwarne ka Aaina'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'Prayer & Hope',
        captionText: () => 'Allah humein saccha ilm, sabr, insaaf aur behtareen akhlaq ata farmaye.',
        captions: () => ['Saccha Ilm, Sabr aur Insaaf', 'Dil se Dua aur Sankalp'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'Timeless Lesson',
        captionText: () => 'Aaiye ilm, insaaf aur behtareen akhlaq ko apni roz ki zindagi mein laayein.',
        captions: () => ['Ilm, Insaaf aur Behtareen Akhlaq', 'Share Authentic Islamic History'],
        visualKey: 'golden_citadel',
      },
    ];
  }

  return [
    {
      title: 'Dawn of History',
      captionText: (t) => `In Islamic history, ${t} stands as a timeless witness to patience and faith.`,
      captions: (t) => [t.slice(0, 38), 'A Timeless Witness to Patience & Faith'],
      visualKey: 'mountain_dawn',
    },
    {
      title: 'The Historical Context',
      captionText: () => 'In an era of severe trials, conviction, restraint, and courage were tested deeply.',
      captions: () => ['Severe Trials Tested', 'Conviction, Restraint & Courage'],
      visualKey: 'caravan_dunes',
    },
    {
      title: 'Verified Record',
      captionText: () => 'Authentic scholarship separates primary Quran and Sahih Hadith accounts from classical Seerah works.',
      captions: () => ['Quran, Sahih Hadith & Seerah', 'Preserved With Scholarly Care'],
      visualKey: 'manuscript_desk',
    },
    {
      title: 'Counsel & Wisdom',
      captionText: () => 'Before every decisive step, consultation, integrity, and calm foresight guided the community.',
      captions: () => ['Consultation & Calm Foresight', 'Guided Every Decisive Step'],
      visualKey: 'courtyard_sanctuary',
    },
    {
      title: 'Brotherhood in Madinah',
      captionText: () => 'Among the date palms of Madinah, hospitality and brotherhood built an enduring society.',
      captions: () => ['Hospitality & Brotherhood', 'Built an Enduring Society'],
      visualKey: 'madinah_palms',
    },
    {
      title: 'Reliance on Allah',
      captionText: () => 'Even with modest means, sincere prayer and steadfast trust strengthened every heart.',
      captions: () => ['Sincere Prayer & Steadfast Trust', 'Strengthened Every Heart'],
      visualKey: 'lantern_hall',
    },
    {
      title: 'Across the Horizons',
      captionText: () => 'Long desert journeys forged discipline, sacrifice, and unity across generations.',
      captions: () => ['Long Desert Journeys Forged', 'Discipline & Unity'],
      visualKey: 'desert_oasis',
    },
    {
      title: 'Justice & Mercy',
      captionText: () => 'True leadership in Islamic heritage is measured by fairness, mercy, and accountability.',
      captions: () => ['Fairness, Mercy & Accountability', 'The Measure of Leadership'],
      visualKey: 'turquoise_dome',
    },
    {
      title: 'Beacons of Knowledge',
      captionText: () => 'A devotion to authentic learning opened libraries and centers of discovery for the world.',
      captions: () => ['Devotion to Authentic Learning', 'Illuminated the World'],
      visualKey: 'house_of_wisdom',
    },
    {
      title: 'Observation & Science',
      captionText: () => 'Classical scholars studied the heavens, mathematics, and medicine with disciplined precision.',
      captions: () => ['Astronomy, Math & Medicine', 'Studied With Precision'],
      visualKey: 'observatory_dome',
    },
    {
      title: 'Harmony & Architecture',
      captionText: () => 'Serene courtyards and geometric arches reflected balance, beauty, and spiritual reflection.',
      captions: () => ['Serene Courtyards Reflected', 'Balance, Beauty & Peace'],
      visualKey: 'andalusia_arches',
    },
    {
      title: 'Trust in Trade',
      captionText: () => 'Across sea harbors and trade routes, truthfulness earned lasting respect among distant peoples.',
      captions: () => ['Truthfulness Across Trade Routes', 'Earned Lasting Respect'],
      visualKey: 'historic_harbor',
    },
    {
      title: 'Human Dignity',
      captionText: () => 'Beyond lineage or wealth, noble character and righteousness defined true honor.',
      captions: () => ['Noble Character & Righteousness', 'Defined True Human Honor'],
      visualKey: 'emerald_arch',
    },
    {
      title: 'Turning Point',
      captionText: (t) => `${t} proved to future generations that patience and sincerity outlast hardship.`,
      captions: () => ['A Decisive Turning Point', 'Patience Outlasts Hardship'],
      visualKey: 'golden_citadel',
    },
    {
      title: 'Mercy in Victory',
      captionText: () => 'Choosing forgiveness and restraint from a position of strength remained the highest virtue.',
      captions: () => ['Forgiveness From Strength', 'The Highest Virtue'],
      visualKey: 'courtyard_sanctuary',
    },
    {
      title: 'Keeping Every Trust',
      captionText: () => 'Honoring covenants, speaking truth, and caring for the vulnerable defined lasting success.',
      captions: () => ['Honoring Covenants & Truth', 'Defined Lasting Success'],
      visualKey: 'lantern_hall',
    },
    {
      title: 'Guarding Authenticity',
      captionText: () => 'Passing down verified history without exaggeration is an amanah for every generation.',
      captions: () => ['Verified History Without Exaggeration', 'A Shared Responsibility'],
      visualKey: 'manuscript_desk',
    },
    {
      title: 'Mirror of Reflection',
      captionText: () => 'History is not merely remembered; it serves as a mirror to refine our character today.',
      captions: () => ['History Serves as a Mirror', 'To Refine Our Character'],
      visualKey: 'mountain_dawn',
    },
    {
      title: 'Prayer for Guidance',
      captionText: () => 'May we be granted beneficial knowledge, steady patience, and fairness in all we do.',
      captions: () => ['Beneficial Knowledge & Patience', 'A Prayer for Guidance'],
      visualKey: 'turquoise_dome',
    },
    {
      title: 'Enduring Lesson',
      captionText: () => 'Carry this legacy forward through knowledge, justice, and noble character every day.',
      captions: () => ['Knowledge, Justice & Noble Character', 'Share Authentic Islamic History'],
      visualKey: 'golden_citadel',
    },
  ];
}

function getDemoQuoteBank(language: OutputLangCode): DemoBeatTemplate[] {
  if (language === 'hi') {
    return [
      {
        title: 'हकीम लुकमान की पहली नसीहत',
        captionText: () => 'ऐ मेरे बेटे! अल्लाह के साथ किसी को शरीक न ठहराना, और हर हाल में उसी का शुक्र अदा करना।',
        captions: () => ['अल्लाह के साथ किसी को शरीक न करो', 'और हर नेमत पर उसी का शुक्र अदा करो'],
        attribution: 'सूरह लुकमान (31:12–13) · हकीम लुकमान की नसीहत',
        urduCaptionText: 'اے میرے بیٹے! اللہ کے ساتھ کسی کو شریک نہ ٹھہرانا، اور ہر حال میں اسی کا شکر ادا کرنا۔',
        urduAttribution: 'سورہ لقمان (31:12–13) · حکیم لقمان کی نصیحت',
        visualKey: 'makkah_kaaba_video',
        tags: ['luqman', 'quran', 'shukr'],
      },
      {
        title: 'माँ-बाप की क़द्र और ख़िदमत',
        captionText: () => 'अपने माता-पिता के साथ नरमी और एहसान से पेश आओ; उनकी दुआ ज़िंदगी की सबसे बड़ी दौलत है।',
        captions: () => ['माँ-बाप से नरमी और एहसान करो', 'उनकी दुआ सबसे बड़ी दौलत है'],
        attribution: 'सूरह लुकमान (31:14) · क़ुरआनी पैग़ाम',
        urduCaptionText: 'اپنے والدین کے ساتھ نرمی اور احسان سے پیش آؤ؛ ان کی دعا زندگی کی سب سے بڑی دولت ہے۔',
        urduAttribution: 'سورہ لقمان (31:14) · قرآنی پیغام',
        visualKey: 'madinah_sunset_dome',
        tags: ['luqman', 'parents', 'quran'],
      },
      {
        title: 'नमाज़ और दिल का सुकून',
        captionText: () => 'नमाज़ क़ायम रखो, भलाई का हुक्म दो और जो मुसीबत आए उस पर मज़बूती से सब्र करो।',
        captions: () => ['नमाज़ क़ायम रखो और भलाई फैलाओ', 'हर आज़माइश में मज़बूती से सब्र करो'],
        attribution: 'सूरह लुकमान (31:17) · हकीम लुकमान की नसीहत',
        urduCaptionText: 'نماز قائم رکھو، نیکی کا حکم دو اور جو مصیبت آئے اس پر استقامت سے صبر کرو۔',
        urduAttribution: 'سورہ لقمان (31:17) · حکیم لقمان کی نصیحت',
        visualKey: 'madinah_nabawi_video',
        tags: ['luqman', 'namaz', 'sabr'],
      },
      {
        title: 'विनम्रता और अहंकार से बचाव',
        captionText: () => 'ज़मीन पर अकड़कर न चलो और लोगों से अपना चेहरा न फेरो; अल्लाह घमंड करने वालों को पसंद नहीं करता।',
        captions: () => ['ज़मीन पर अकड़कर न चलो', 'विनम्रता ही सच्ची महानता है'],
        attribution: 'सूरह लुकमान (31:18) · हकीम लुकमान की नसीहत',
        urduCaptionText: 'زمین پر اکڑ کر نہ چلو اور لوگوں سے اپنا چہرہ نہ پھیرو؛ اللہ غرور کرنے والوں کو پسند نہیں فرماتا۔',
        urduAttribution: 'سورہ لقمان (31:18) · حکیم لقمان کی نصیحت',
        visualKey: 'green_dome_video',
        tags: ['luqman', 'akhlaq'],
      },
      {
        title: 'धीमी और सलीक़ेदार आवाज़',
        captionText: () => 'अपनी चाल में संतुलन रखो और अपनी आवाज़ धीमी रखो; नरम लहजा दिलों को जोड़ देता है।',
        captions: () => ['चाल में संतुलन और आवाज़ में नरमी', 'सलीक़ेदार लहजा दिलों को जोड़ता है'],
        attribution: 'सूरह लुकमान (31:19) · हकीम लुकमान की नसीहत',
        urduCaptionText: 'اپنی چال میں اعتدال رکھو اور اپنی آواز پست رکھو؛ نرم لہجہ دلوں کو جوڑ دیتا ہے۔',
        urduAttribution: 'سورہ لقمان (31:19) · حکیم لقمان کی نصیحت',
        visualKey: 'makkah_kaaba_night',
        tags: ['luqman', 'akhlaq'],
      },
      {
        title: 'नियत की सच्चाई',
        captionText: () => 'हर अमल का दारोमदार दिल की नियत पर है; ख़ालिस नियत छोटे काम को भी अज़ीम बना देती है।',
        captions: () => ['हर अमल का दारोमदार नियत पर है', 'ख़ालिस नियत से अमल क़बूल होता है'],
        attribution: 'सहीह अल-बुखारी · नियत का प्रामाणिक उसूल',
        urduCaptionText: 'ہر عمل کا دارومدار دل کی نیت پر ہے؛ خالص نیت چھوٹے عمل کو بھی عظیم بنا دیتی ہے۔',
        urduAttribution: 'صحیح البخاری · نیت کا مستند اصول',
        visualKey: 'madinah_nabawi_courtyard',
        tags: ['hadith', 'akhlaq'],
      },
      {
        title: 'सब्र की ताक़त',
        captionText: () => 'हर मुश्किल के साथ आसानी जुड़ी है; सब्र करने वालों के साथ अल्लाह की मदद हमेशा रहती है।',
        captions: () => ['हर मुश्किल के साथ आसानी है', 'सब्र करने वालों के साथ अल्लाह है'],
        attribution: 'क़ुरआनी तदाब्बुर · सूरह अश-शरह व सूरह अल-बक़रह',
        urduCaptionText: 'بے شک ہر مشکل کے ساتھ آسانی جڑی ہے؛ صبر کرنے والوں کے ساتھ اللہ کی مدد ہمیشہ رہتی ہے۔',
        urduAttribution: 'قرآنی تدبر · سورہ الشرح و سورہ البقرہ',
        visualKey: 'makkah_sunrise_video',
        tags: ['sabr', 'quran'],
      },
      {
        title: 'शुक्र से बरकत',
        captionText: () => 'जो थोड़ी नेमत पर भी दिल से शुक्र अदा करता है, अल्लाह उसके लिए बरकत के नए दरवाज़े खोल देता है।',
        captions: () => ['दिल से शुक्र अदा करो', 'शुक्र से नेमतों में बरकत बढ़ती है'],
        attribution: 'क़ुरआनी पैग़ाम · सूरह इब्राहीम (14:7)',
        urduCaptionText: 'جو تھوڑی نعمت پر بھی دل سے شکر ادا کرتا ہے، اللہ اس کے لیے برکت کے نئے دروازے کھول دیتا ہے۔',
        urduAttribution: 'قرآنی پیغام · سورہ ابراہیم (14:7)',
        visualKey: 'madinah_green_dome',
        tags: ['shukr', 'quran'],
      },
      {
        title: 'अल्लाह के ज़िक्र से इत्मीनान',
        captionText: () => 'दुनिया की भागदौड़ में दिल को सच्चा सुकून सिर्फ़ अल्लाह के ज़िक्र और नमाज़ से मिलता है।',
        captions: () => ['सच्चा सुकून अल्लाह के ज़िक्र में है', 'नमाज़ दिल को गहरा इत्मीनान देती है'],
        attribution: 'क़ुरआनी पैग़ाम · सूरह अर-रअद (13:28)',
        urduCaptionText: 'دنیا کی بھاگ دوڑ میں دل کو حقیقی سکون صرف اللہ کے ذکر اور نماز سے ملتا ہے۔',
        urduAttribution: 'قرآنی پیغام · سورہ الرعد (13:28)',
        visualKey: 'ramadan_jummah_night',
        tags: ['namaz', 'quran'],
      },
      {
        title: 'ग़ुस्से पर क़ाबू',
        captionText: () => 'असली ताक़तवर वह नहीं जो दूसरों को पछाड़ दे, बल्कि वह है जो ग़ुस्से के वक़्त ख़ुद पर क़ाबू रखे।',
        captions: () => ['असली ताक़त ग़ुस्से पर क़ाबू है', 'संयम ही सबसे बड़ी बहादुरी है'],
        attribution: 'सहीह अल-बुखारी · अख़लाक़ की तालीम',
        urduCaptionText: 'اصل طاقتور وہ نہیں جو دوسروں کو پچھاڑ دے، بلکہ وہ ہے جو غصے کے وقت خود پر قابو رکھے۔',
        urduAttribution: 'صحیح البخاری · حسنِ اخلاق کی تعلیم',
        visualKey: 'masjid_al_aqsa_gold',
        tags: ['hadith', 'akhlaq', 'sabr'],
      },
      {
        title: 'मीठी ज़बान और ख़ामोशी',
        captionText: () => 'जब बोलो तो भलाई और सच्चाई की बात बोलो, वरना सम्मान के साथ ख़ामोश रहो।',
        captions: () => ['भलाई की बात बोलो या ख़ामोश रहो', 'ज़बान की हिफ़ाज़त ईमान की निशानी है'],
        attribution: 'सहीह अल-बुखारी व सहीह मुस्लिम · प्रामाणिक तालीम',
        urduCaptionText: 'جب بولو تو بھلائی اور سچائی کی بات بولو، ورنہ وقار کے ساتھ خاموش رہو۔',
        urduAttribution: 'صحیح البخاری و صحیح مسلم · مستند تعلیم',
        visualKey: 'makkah_haram_sunrise',
        tags: ['hadith', 'akhlaq'],
      },
      {
        title: 'माँ का बुलंद मक़ाम',
        captionText: () => 'माँ-बाप की ख़िदमत और उनके लिए दुआ करना दुनिया और आख़िरत दोनों की कामयाबी का ज़रिया है।',
        captions: () => ['माँ-बाप की ख़िदमत जन्नत का रास्ता है', 'उनके लिए हर नमाज़ में दुआ करें'],
        attribution: 'सहीह अल-बुखारी व सूरह अल-इसरा · माँ-बाप के हुक़ूक़',
        urduCaptionText: 'والدین کی خدمت اور ان کے لیے دعا کرنا دنیا اور آخرت دونوں کی کامیابی کا ذریعہ ہے۔',
        urduAttribution: 'صحیح البخاری و سورہ الاسراء · حقوقِ والدین',
        visualKey: 'madinah_sunset_dome',
        tags: ['parents', 'hadith'],
      },
      {
        title: 'वक़्त की क़द्र और आख़िरत',
        captionText: () => 'दुनिया एक सफ़र है और आख़िरत असल मंज़िल; आज के नेक अमल कल के लिए रोशनी बनेंगे।',
        captions: () => ['दुनिया एक सफ़र, आख़िरत असल मंज़िल', 'आज की नेकी कल की रोशनी है'],
        attribution: 'इस्लामी हिकमत व नसीहत · ज़िंदगी और आख़िरत',
        urduCaptionText: 'دنیا ایک سفر ہے اور آخرت اصل منزل؛ آج کے نیک اعمال کل کے لیے روشنی بنیں گے۔',
        urduAttribution: 'اسلامی حکمت و نصیحت · زندگی اور آخرت',
        visualKey: 'courtyard_sanctuary',
        tags: ['akhirah', 'life'],
      },
      {
        title: 'माफ़ करने की ख़ूबी',
        captionText: () => 'लोगों की ग़लतियों को दरगुज़र करने से इज़्ज़त घटती नहीं, बल्कि अल्लाह के यहाँ और बुलंद होती है।',
        captions: () => ['माफ़ करने से इज़्ज़त और बढ़ती है', 'दरगुज़र करना बड़े दिल की निशानी है'],
        attribution: 'इस्लामी अख़लाक़ व नसीहत',
        urduCaptionText: 'لوگوں کی غلطیوں کو درگزر کرنے سے عزت کم نہیں ہوتی، بلکہ اللہ کے ہاں مزید بلند ہوتی ہے۔',
        urduAttribution: 'اسلامی اخلاق و نصیحت',
        visualKey: 'andalusia_arches',
        tags: ['akhlaq', 'hadith'],
      },
      {
        title: 'इल्म की तलाश',
        captionText: () => 'सच्चा इल्म इंसान को घमंडी नहीं, बल्कि और ज़्यादा विनम्र और रहमदिल बनाता है।',
        captions: () => ['सच्चा इल्म इंसान को विनम्र बनाता है', 'हिकमत और रहमदिली ही असली ज्ञान है'],
        attribution: 'इस्लामी हिकमत व नसीहत',
        urduCaptionText: 'حقیقی علم انسان کو مغرور نہیں، بلکہ مزید عاجز اور رحم دل بناتا ہے۔',
        urduAttribution: 'اسلامی حکمت و نصیحت',
        visualKey: 'lantern_hall',
        tags: ['luqman', 'akhlaq'],
      },
      {
        title: 'तवक्कुल और दुआ',
        captionText: () => 'अपनी पूरी कोशिश करो और नतीजा अल्लाह पर छोड़ दो; वह अपने बंदों के लिए सबसे बेहतर चुनता है।',
        captions: () => ['पूरी मेहनत करो और अल्लाह पर भरोसा रखो', 'दुआ हर बंद दरवाज़ा खोल सकती है'],
        attribution: 'इस्लामी नसीहत · सब्र व तवक्कुल',
        urduCaptionText: 'اپنی پوری کوشش کرو اور نتیجہ اللہ پر چھوڑ دو؛ وہ اپنے بندوں کے لیے سب سے بہتر فیصلہ فرماتا ہے۔',
        urduAttribution: 'اسلامی نصیحت · صبر و توکل',
        visualKey: 'makkah_kaaba_night',
        tags: ['sabr', 'akhirah'],
      },
    ];
  }

  if (language === 'ur') {
    return [
      {
        title: 'حکیم لقمان کی پہلی نصیحت',
        captionText: () => 'اے میرے بیٹے! اللہ کے ساتھ کسی کو شریک نہ ٹھہرانا، اور ہر حال میں اسی کا شکر ادا کرنا۔',
        captions: () => ['اللہ کے ساتھ کسی کو شریک نہ کرو', 'ہر نعمت پر اسی کا شکر ادا کرو'],
        attribution: 'سورہ لقمان (31:12–13) · حکیم لقمان کی نصیحت',
        visualKey: 'lantern_hall',
        tags: ['luqman', 'quran', 'shukr'],
      },
      {
        title: 'والدین کی خدمت اور احترام',
        captionText: () => 'اپنے والدین کے ساتھ نرمی اور احسان سے پیش آؤ؛ ان کی دعا زندگی کی سب سے بڑی دولت ہے۔',
        captions: () => ['والدین سے نرمی اور احسان کرو', 'ان کی دعا سب سے بڑی دولت ہے'],
        attribution: 'سورہ لقمان (31:14) · قرآنی پیغام',
        visualKey: 'madinah_palms',
        tags: ['luqman', 'parents', 'quran'],
      },
      {
        title: 'نماز اور صبر کی وصیت',
        captionText: () => 'نماز قائم رکھو، نیکی کی تلقین کرو اور جو تکلیف پہنچے اس پر استقامت سے صبر کرو۔',
        captions: () => ['نماز قائم رکھو اور نیکی پھیلاؤ', 'ہر آزمائش پر استقامت سے صبر کرو'],
        attribution: 'سورہ لقمان (31:17) · حکیم لقمان کی نصیحت',
        visualKey: 'courtyard_sanctuary',
        tags: ['luqman', 'namaz', 'sabr'],
      },
      {
        title: 'عاجزی اور تکبر سے بچاؤ',
        captionText: () => 'زمین پر اکڑ کر نہ چلو اور لوگوں سے رخ نہ پھیرو؛ اللہ غرور کرنے والوں کو پسند نہیں فرماتا۔',
        captions: () => ['زمین پر اکڑ کر نہ چلو', 'عاجزی ہی حقیقی بلندی ہے'],
        attribution: 'سورہ لقمان (31:18) · حکیم لقمان کی نصیحت',
        visualKey: 'andalusia_arches',
        tags: ['luqman', 'akhlaq'],
      },
      {
        title: 'میانہ روی اور نرم آواز',
        captionText: () => 'اپنی چال میں اعتدال رکھو اور اپنی آواز پست رکھو؛ نرم لہجہ دلوں کو جوڑ دیتا ہے۔',
        captions: () => ['چال میں اعتدال اور آواز میں نرمی', 'نرم لہجہ دلوں کو جوڑ دیتا ہے'],
        attribution: 'سورہ لقمان (31:19) · حکیم لقمان کی نصیحت',
        visualKey: 'emerald_arch',
        tags: ['luqman', 'akhlaq'],
      },
      {
        title: 'نیت کا اخلاص',
        captionText: () => 'اعمال کا دارومدار نیتوں پر ہے؛ خالص نیت معمولی عمل کو بھی عظیم بنا دیتی ہے۔',
        captions: () => ['اعمال کا دارومدار نیتوں پر ہے', 'خالص نیت کامیابی کی کنجی ہے'],
        attribution: 'صحیح البخاری · نیت کا مستند اصول',
        visualKey: 'manuscript_desk',
        tags: ['hadith', 'akhlaq'],
      },
      {
        title: 'صبر اور آسانی',
        captionText: () => 'بے شک ہر مشکل کے ساتھ آسانی ہے؛ صبر کرنے والوں کے ساتھ اللہ کی مدد رہتی ہے۔',
        captions: () => ['ہر مشکل کے ساتھ آسانی ہے', 'صبر کرنے والوں کے ساتھ اللہ ہے'],
        attribution: 'قرآنی تدبر · سورہ الشرح و سورہ البقرہ',
        visualKey: 'mountain_dawn',
        tags: ['sabr', 'quran'],
      },
      {
        title: 'شکر سے برکت',
        captionText: () => 'جو تھوڑی نعمت پر بھی دل سے شکر ادا کرے، اللہ اس کے لیے برکت کے مزید دروازے کھول دیتا ہے۔',
        captions: () => ['دل سے شکر ادا کرو', 'شکر سے نعمتوں میں اضافہ ہوتا ہے'],
        attribution: 'قرآنی پیغام · سورہ ابراہیم (14:7)',
        visualKey: 'desert_oasis',
        tags: ['shukr', 'quran'],
      },
      {
        title: 'ذکرِ الٰہی اور دل کا سکون',
        captionText: () => 'آگاہ رہو! دلوں کا حقیقی اطمینان صرف اللہ کے ذکر اور نماز کی پابندی میں ہے۔',
        captions: () => ['دلوں کا سکون اللہ کے ذکر میں ہے', 'نماز روح کو حقیقی اطمینان دیتی ہے'],
        attribution: 'قرآنی پیغام · سورہ الرعد (13:28)',
        visualKey: 'turquoise_dome',
        tags: ['namaz', 'quran'],
      },
      {
        title: 'غصے پر قابو',
        captionText: () => 'اصل طاقتور وہ نہیں جو مقابل کو پچھاڑ دے، بلکہ وہ ہے جو غصے کے وقت اپنے نفس پر قابو رکھے۔',
        captions: () => ['اصل طاقت غصے پر قابو ہے', 'بردباری سب سے بڑی بہادری ہے'],
        attribution: 'صحیح البخاری · حسنِ اخلاق کی تعلیم',
        visualKey: 'golden_citadel',
        tags: ['hadith', 'akhlaq', 'sabr'],
      },
      {
        title: 'بھلی بات یا خاموشی',
        captionText: () => 'جب بولو تو خیر اور سچائی کی بات کہو، ورنہ وقار کے ساتھ خاموش رہو۔',
        captions: () => ['بھلی بات کہو یا خاموش رہو', 'زبان کی حفاظت ایمان کی علامت ہے'],
        attribution: 'صحیح البخاری و صحیح مسلم · مستند تعلیم',
        visualKey: 'house_of_wisdom',
        tags: ['hadith', 'akhlaq'],
      },
      {
        title: 'والدین کے لیے دعا',
        captionText: () => 'ماں باپ کی خدمت اور ان کے لیے دعا کرنا دنیا اور آخرت کی کامیابی کا ذریعہ ہے۔',
        captions: () => ['والدین کی خدمت جنت کا راستہ ہے', 'ہر نماز میں ان کے لیے دعا کریں'],
        attribution: 'صحیح البخاری و سورہ الاسراء · حقوقِ والدین',
        visualKey: 'caravan_dunes',
        tags: ['parents', 'hadith'],
      },
      {
        title: 'زندگی اور آخرت',
        captionText: () => 'دنیا ایک مختصر سفر ہے اور آخرت اصل منزل؛ آج کے نیک اعمال کل کا نور بنیں گے۔',
        captions: () => ['دنیا ایک سفر، آخرت اصل منزل', 'آج کی نیکی کل کا نور ہے'],
        attribution: 'اسلامی حکمت و نصیحت · زندگی اور آخرت',
        visualKey: 'observatory_dome',
        tags: ['akhirah', 'life'],
      },
      {
        title: 'معافی اور درگزر',
        captionText: () => 'لوگوں کی غلطیوں کو معاف کرنے سے عزت کم نہیں ہوتی بلکہ اللہ کے ہاں مزید بلند ہوتی ہے۔',
        captions: () => ['معاف کرنے سے عزت بڑھتی ہے', 'درگزر بڑے ظرف کی علامت ہے'],
        attribution: 'اسلامی اخلاق و نصیحت',
        visualKey: 'historic_harbor',
        tags: ['akhlaq', 'hadith'],
      },
    ];
  }

  if (language === 'hinglish') {
    return [
      {
        title: 'Hakim Luqman ki Pehli Naseehat',
        captionText: () => 'Aye mere bete! Allah ke saath kisi ko shareek na karo, aur har haal mein usi ka shukr ada karo.',
        captions: () => ['Allah ke saath kisi ko shareek na karo', 'Har nemat par usi ka shukr ada karo'],
        attribution: 'Surah Luqman (31:12–13) · Hakim Luqman ki Naseehat',
        visualKey: 'lantern_hall',
        tags: ['luqman', 'quran', 'shukr'],
      },
      {
        title: 'Maa-Baap ki Qadr aur Khidmat',
        captionText: () => 'Apne maa-baap ke saath narmi aur ehsaan se pesh aao; unki dua zindagi ki sabse badi daulat hai.',
        captions: () => ['Maa-Baap se narmi aur ehsaan karo', 'Unki dua sabse badi daulat hai'],
        attribution: 'Surah Luqman (31:14) · Quranic Guidance',
        visualKey: 'madinah_palms',
        tags: ['luqman', 'parents', 'quran'],
      },
      {
        title: 'Namaz aur Sabr ki Wasiyat',
        captionText: () => 'Namaz qayam rakho, bhalai ki baat failao aur har mushkil par mazbooti se sabr karo.',
        captions: () => ['Namaz qayam rakho aur bhalai failao', 'Har aazmaish par mazbooti se sabr karo'],
        attribution: 'Surah Luqman (31:17) · Hakim Luqman ki Naseehat',
        visualKey: 'courtyard_sanctuary',
        tags: ['luqman', 'namaz', 'sabr'],
      },
      {
        title: 'Ghamand se Bachao',
        captionText: () => 'Zameen par akad kar na chalo; Allah takabbur aur ghamand karne walon ko pasand nahi karta.',
        captions: () => ['Zameen par akad kar na chalo', 'Aajizi hi sacchi bulandi hai'],
        attribution: 'Surah Luqman (31:18) · Hakim Luqman ki Naseehat',
        visualKey: 'andalusia_arches',
        tags: ['luqman', 'akhlaq'],
      },
      {
        title: 'Narm Lehja aur Aawaz',
        captionText: () => 'Apni chaal mein santulan rakho aur aawaz dheemi rakho; narm lehja dilon ko jod deta hai.',
        captions: () => ['Chaal mein santulan, aawaz mein narmi', 'Narm lehja dilon ko jod deta hai'],
        attribution: 'Surah Luqman (31:19) · Hakim Luqman ki Naseehat',
        visualKey: 'emerald_arch',
        tags: ['luqman', 'akhlaq'],
      },
      {
        title: 'Niyyat ki Sachai',
        captionText: () => 'Har amal ka daromadar niyyat par hai; khaalis niyyat chhote kaam ko bhi azeem bana deti hai.',
        captions: () => ['Har amal ka daromadar niyyat par hai', 'Khaalis niyyat se amal qabool hota hai'],
        attribution: 'Sahih al-Bukhari · Authentic Principle',
        visualKey: 'manuscript_desk',
        tags: ['hadith', 'akhlaq'],
      },
      {
        title: 'Sabr ki Taaqat',
        captionText: () => 'Har mushkil ke saath aasani judi hai; sabr karne walon ke saath Allah ki madad hamesha rehti hai.',
        captions: () => ['Har mushkil ke saath aasani hai', 'Sabr karne walon ke saath Allah hai'],
        attribution: 'Quranic Reflection · Surah Ash-Sharh & Al-Baqarah',
        visualKey: 'mountain_dawn',
        tags: ['sabr', 'quran'],
      },
      {
        title: 'Shukr se Barkat',
        captionText: () => 'Jo chhoti nemat par bhi dil se shukr ada karta hai, Allah uske liye barkat ke naye darwaze kholta hai.',
        captions: () => ['Dil se shukr ada karo', 'Shukr se nematon mein barkat badhti hai'],
        attribution: 'Quranic Guidance · Surah Ibrahim (14:7)',
        visualKey: 'desert_oasis',
        tags: ['shukr', 'quran'],
      },
      {
        title: 'Zikr aur Dil ka Sukoon',
        captionText: () => 'Duniya ki bhagdaud mein dil ko saccha sukoon sirf Allah ke zikr aur namaz se milta hai.',
        captions: () => ['Dil ka sukoon Allah ke zikr mein hai', 'Namaz rooh ko gehra itminaan deti hai'],
        attribution: 'Quranic Guidance · Surah Ar-Ra’d (13:28)',
        visualKey: 'turquoise_dome',
        tags: ['namaz', 'quran'],
      },
      {
        title: 'Gusse par Qaabu',
        captionText: () => 'Asli taaqatwar woh nahi jo doosron ko giraye, balki woh hai jo gusse mein khud par qaabu rakhe.',
        captions: () => ['Asli taaqat gusse par qaabu hai', 'Sanyam hi sabse badi bahaduri hai'],
        attribution: 'Sahih al-Bukhari · Character Teaching',
        visualKey: 'golden_citadel',
        tags: ['hadith', 'akhlaq', 'sabr'],
      },
      {
        title: 'Achhi Baat ya Khamoshi',
        captionText: () => 'Jab bolo toh bhalai aur sachai ki baat bolo, warna izzat ke saath khamosh raho.',
        captions: () => ['Bhalai ki baat bolo ya khamosh raho', 'Zabaan ki hifazat imaan ki nishani hai'],
        attribution: 'Sahih al-Bukhari & Sahih Muslim · Authentic Teaching',
        visualKey: 'house_of_wisdom',
        tags: ['hadith', 'akhlaq'],
      },
      {
        title: 'Zindagi aur Akhirah',
        captionText: () => 'Duniya ek safar hai aur Akhirah asal manzil; aaj ke nek amal kal ke liye roshni banenge.',
        captions: () => ['Duniya ek safar, Akhirah asal manzil', 'Aaj ki neki kal ki roshni hai'],
        attribution: 'Islamic Wisdom & Naseehat · Life & Akhirah',
        visualKey: 'observatory_dome',
        tags: ['akhirah', 'life'],
      },
    ];
  }

  return [
    {
      title: 'First Counsel of Luqman',
      captionText: () => 'O my son, never associate partners with Allah, and live with sincere gratitude in every season.',
      captions: () => ['Never associate partners with Allah', 'Live with sincere gratitude always'],
      attribution: 'Surah Luqman (31:12–13) · Wisdom of Luqman al-Hakim',
      visualKey: 'lantern_hall',
      tags: ['luqman', 'quran', 'shukr'],
    },
    {
      title: 'Honoring Mother & Father',
      captionText: () => 'Treat your parents with tenderness, gratitude, and patience; their prayers are a priceless blessing.',
      captions: () => ['Honor your parents with tenderness', 'Their prayers are a priceless blessing'],
      attribution: 'Surah Luqman (31:14) · Quranic Guidance',
      visualKey: 'madinah_palms',
      tags: ['luqman', 'parents', 'quran'],
    },
    {
      title: 'Prayer & Steadfast Patience',
      captionText: () => 'Establish prayer, encourage goodness, and bear every trial with calm, unshakable patience.',
      captions: () => ['Establish prayer and encourage good', 'Bear every trial with calm patience'],
      attribution: 'Surah Luqman (31:17) · Wisdom of Luqman al-Hakim',
      visualKey: 'courtyard_sanctuary',
      tags: ['luqman', 'namaz', 'sabr'],
    },
    {
      title: 'Walk With Humility',
      captionText: () => 'Do not turn your face away in pride or walk arrogantly on earth; true nobility lies in humility.',
      captions: () => ['Do not walk arrogantly on earth', 'True nobility lies in humility'],
      attribution: 'Surah Luqman (31:18) · Wisdom of Luqman al-Hakim',
      visualKey: 'andalusia_arches',
      tags: ['luqman', 'akhlaq'],
    },
    {
      title: 'Moderation & Gentle Speech',
      captionText: () => 'Be moderate in your pace and lower your voice; gentle words heal hearts more than anger ever could.',
      captions: () => ['Be moderate in pace and gentle in voice', 'Kind words heal hearts effortlessly'],
      attribution: 'Surah Luqman (31:19) · Wisdom of Luqman al-Hakim',
      visualKey: 'emerald_arch',
      tags: ['luqman', 'akhlaq'],
    },
    {
      title: 'Purity of Intention',
      captionText: () => 'Every deed is weighed by its intention; a sincere heart turns even a small act into lasting reward.',
      captions: () => ['Every deed is weighed by intention', 'Sincerity elevates the smallest act'],
      attribution: 'Sahih al-Bukhari · Verified Principle',
      visualKey: 'manuscript_desk',
      tags: ['hadith', 'akhlaq'],
    },
    {
      title: 'Ease After Hardship',
      captionText: () => 'With every hardship comes ease; steadfast patience opens doors that haste can never unlock.',
      captions: () => ['With every hardship comes ease', 'Patience opens doors haste cannot'],
      attribution: 'Quranic Reflection · Surah Ash-Sharh & Al-Baqarah',
      visualKey: 'mountain_dawn',
      tags: ['sabr', 'quran'],
    },
    {
      title: 'Blessings of Gratitude',
      captionText: () => 'When you thank Allah sincerely for small blessings, He expands barakah in ways beyond expectation.',
      captions: () => ['Thank Allah for every blessing', 'Gratitude multiplies barakah in life'],
      attribution: 'Quranic Guidance · Surah Ibrahim (14:7)',
      visualKey: 'desert_oasis',
      tags: ['shukr', 'quran'],
    },
    {
      title: 'Peace Through Remembrance',
      captionText: () => 'In a restless world, lasting tranquility enters the heart through prayer and remembrance of Allah.',
      captions: () => ['Tranquility enters through remembrance', 'Prayer restores peace to the heart'],
      attribution: 'Quranic Guidance · Surah Ar-Ra’d (13:28)',
      visualKey: 'turquoise_dome',
      tags: ['namaz', 'quran'],
    },
    {
      title: 'True Strength in Restraint',
      captionText: () => 'True strength is not overpowering others, but mastering your own temper in a moment of anger.',
      captions: () => ['True strength is mastering anger', 'Self-restraint is the highest courage'],
      attribution: 'Sahih al-Bukhari · Teaching on Character',
      visualKey: 'golden_citadel',
      tags: ['hadith', 'akhlaq', 'sabr'],
    },
    {
      title: 'Speak Good or Stay Silent',
      captionText: () => 'Let your tongue speak what is truthful and kind, or choose dignified silence that protects peace.',
      captions: () => ['Speak what is truthful and kind', 'Or choose dignified silence'],
      attribution: 'Sahih al-Bukhari & Sahih Muslim · Verified Teaching',
      visualKey: 'house_of_wisdom',
      tags: ['hadith', 'akhlaq'],
    },
    {
      title: 'Life & Akhirah',
      captionText: () => 'This world is a brief journey and the Akhirah is our eternal home; invest each day in lasting goodness.',
      captions: () => ['This world is a brief journey', 'Invest each day in lasting goodness'],
      attribution: 'Islamic Wisdom & Naseehat · Life & Akhirah',
      visualKey: 'observatory_dome',
      tags: ['akhirah', 'life'],
    },
    {
      title: 'Honor in Forgiveness',
      captionText: () => 'Forgiving faults never diminishes dignity; it elevates a believer’s honor with Allah.',
      captions: () => ['Forgiveness never diminishes dignity', 'Mercy elevates honor with Allah'],
      attribution: 'Islamic Character & Naseehat',
      visualKey: 'historic_harbor',
      tags: ['akhlaq', 'hadith'],
    },
    {
      title: 'Trust & Effort',
      captionText: () => 'Do your best with honesty, then place your trust in Allah—His plan is wiser than our worries.',
      captions: () => ['Strive honestly and trust Allah', 'His wisdom surpasses our worries'],
      attribution: 'Islamic Reflection · Sabr & Tawakkul',
      visualKey: 'caravan_dunes',
      tags: ['sabr', 'akhirah'],
    },
  ];
}

function prioritizeQuoteBank(bank: DemoBeatTemplate[], topic: string): DemoBeatTemplate[] {
  const lower = topic.toLowerCase();
  const matchedTags: string[] = [];
  if (lower.includes('luqman') || lower.includes('लुकमान') || lower.includes('لقمان')) matchedTags.push('luqman');
  if (lower.includes('parent') || lower.includes('mother') || lower.includes('माँ') || lower.includes('والدین')) matchedTags.push('parents');
  if (lower.includes('sabr') || lower.includes('patience') || lower.includes('सब्र') || lower.includes('صبر')) matchedTags.push('sabr');
  if (lower.includes('shukr') || lower.includes('gratitude') || lower.includes('शुक्र') || lower.includes('شکر')) matchedTags.push('shukr');
  if (lower.includes('namaz') || lower.includes('salah') || lower.includes('नमाज़') || lower.includes('نماز')) matchedTags.push('namaz');
  if (lower.includes('akhlaq') || lower.includes('character') || lower.includes('अख़लाक़') || lower.includes('اخلاق')) matchedTags.push('akhlaq');
  if (lower.includes('akhirah') || lower.includes('life') || lower.includes('आख़िरत') || lower.includes('آخرت')) matchedTags.push('akhirah');
  if (lower.includes('hadith') || lower.includes('हदीस') || lower.includes('حدیث')) matchedTags.push('hadith');
  if (lower.includes('quran') || lower.includes('क़ुरआन') || lower.includes('قرآن')) matchedTags.push('quran');

  if (matchedTags.length === 0) return bank;
  const prioritized = bank.filter((item) => item.tags?.some((t) => matchedTags.includes(t)));
  const rest = bank.filter((item) => !item.tags?.some((t) => matchedTags.includes(t)));
  return [...prioritized, ...rest];
}

function buildDemoAnimatedContent(
  contentMode: ContentMode,
  topic: string,
  language: OutputLangCode,
  mood: (typeof VALID_MUSIC_MOODS)[number],
  sceneCount: number,
  bilingualHindiUrdu = false,
  customQuoteDurationSec?: number
) {
  const cleanTopic = topic.trim();
  const effectiveBilingual = contentMode === 'quotes' && bilingualHindiUrdu;
  const effectiveLang: OutputLangCode = effectiveBilingual ? 'hi' : language;
  const sceneDurationSec =
    contentMode === 'quotes'
      ? Math.max(5, Math.min(7, Math.round(customQuoteDurationSec || 6)))
      : 5;
  const totalDurationSec = sceneCount * sceneDurationSec;

  const demoNotice =
    effectiveLang === 'hi'
      ? contentMode === 'quotes'
        ? effectiveBilingual
          ? `बिल्ट-इन प्रामाणिक मोड: बिना किसी गढ़ी हुई आयत या हदीस के ${sceneCount} हिंदी + उर्दू (Bilingual) इस्लामी कोट्स व नसीहतें (${totalDurationSec} सेकंड · केवल शांत बैकग्राउंड संगीत) तैयार की गई हैं।`
          : `बिल्ट-इन प्रामाणिक मोड: बिना किसी गढ़ी हुई आयत या हदीस के ${sceneCount} इस्लामी कोट्स व नसीहतें (${totalDurationSec} सेकंड · केवल शांत बैकग्राउंड संगीत) तैयार की गई हैं।`
        : `डेमो मोड सक्रिय: सर्वर पर GEMINI_API_KEY कॉन्फ़िगर नहीं है। बिना किसी गढ़ी हुई आयत या हदीस के ${sceneCount} एनिमेटेड सीन (${totalDurationSec} सेकंड · केवल शांत बैकग्राउंड संगीत) तैयार किए गए हैं।`
      : contentMode === 'quotes'
        ? `Built-in Authentic Mode: Displaying ${sceneCount} authentic Islamic Quotes & Naseehat (${totalDurationSec}s · background music only, zero invented citations).`
        : `Demo Mode active: GEMINI_API_KEY is not configured. Displaying a verified ${sceneCount}-scene (${totalDurationSec}s · background music only) animated story without invented Quran verses or Hadith numbers.`;

  const bank =
    contentMode === 'quotes'
      ? prioritizeQuoteBank(getDemoQuoteBank(effectiveLang), cleanTopic)
      : getDemoStoryBank(effectiveLang);

  const quotesPriorityPool: VisualKey[] = [
    'makkah_kaaba_video',
    'quran_sunbeams_video',
    'green_dome_video',
    'rain_courtyard_video',
    'madinah_nabawi_video',
    'masjid_aqsa_video',
    'makkah_sunrise_video',
    'arabian_night_moonlight',
    'geometric_lantern_arch',
    'madinah_sunset_dome',
    'quran_rehal_closeup',
    'rain_mosque_courtyard',
    'ramadan_jummah_night',
    'makkah_kaaba_night',
    'madinah_green_dome',
    'masjid_al_aqsa_gold',
    'madinah_nabawi_courtyard',
    'makkah_haram_sunrise',
    'courtyard_sanctuary',
    'andalusia_arches',
    'lantern_hall',
    'turquoise_dome',
    'emerald_arch',
    'madinah_palms',
    'manuscript_desk',
    'mountain_dawn',
    'desert_oasis',
    'caravan_dunes',
    'house_of_wisdom',
    'observatory_dome',
  ];

  // Historically appropriate pre-modern environments + real 1080p video clips for Documentary Stories
  const historyPriorityPool: VisualKey[] = [
    'ancient_city_video',
    'caravan_dunes',
    'masjid_aqsa_video',
    'arabian_night_moonlight',
    'quran_sunbeams_video',
    'geometric_lantern_arch',
    'rain_courtyard_video',
    'ancient_islamic_city_dawn',
    'mountain_dawn',
    'madinah_palms',
    'house_of_wisdom',
    'manuscript_desk',
    'observatory_dome',
    'andalusia_arches',
    'historic_harbor',
    'desert_oasis',
    'golden_citadel',
    'turquoise_dome',
    'courtyard_sanctuary',
    'emerald_arch',
    'lantern_hall',
    'quran_rehal_closeup',
    'rain_mosque_courtyard',
    'masjid_al_aqsa_gold',
    'makkah_sunrise_video',
    'green_dome_video',
    'makkah_kaaba_video',
    'madinah_nabawi_video',
    'ramadan_jummah_night',
    'madinah_sunset_dome',
  ];

  const activePool = contentMode === 'quotes' ? quotesPriorityPool : historyPriorityPool;
  const usedInDemo = new Set<VisualKey>();

  const scenes = Array.from({ length: sceneCount }, (_, idx) => {
    let templateIndex: number;
    if (contentMode === 'quotes') {
      templateIndex = idx % bank.length;
    } else if (idx === 0) {
      templateIndex = 0;
    } else if (idx === sceneCount - 1) {
      templateIndex = bank.length - 1;
    } else {
      templateIndex = 1 + ((idx - 1) % (bank.length - 2));
    }

    const tpl = bank[templateIndex];
    // Strictly unique background for every scene (no repeated backgrounds across scenes)
    let visualKey: VisualKey = activePool[idx % activePool.length];
    if (usedInDemo.has(visualKey)) {
      const unused = activePool.find((k) => !usedInDemo.has(k)) || VALID_VISUAL_KEYS.find((k) => !usedInDemo.has(k));
      if (unused) visualKey = unused;
    }
    usedInDemo.add(visualKey);

    return {
      sceneNumber: idx + 1,
      durationSec: sceneDurationSec,
      title: tpl.title,
      captionText: tpl.captionText(cleanTopic),
      captionLines: tpl.captions(cleanTopic),
      attribution: tpl.attribution,
      urduCaptionText: effectiveBilingual ? tpl.urduCaptionText : undefined,
      urduAttribution: effectiveBilingual ? tpl.urduAttribution : undefined,
      visualKey,
      cameraMotion: VALID_CAMERA_MOTIONS[idx % VALID_CAMERA_MOTIONS.length],
      transition: VALID_TRANSITIONS[idx % VALID_TRANSITIONS.length],
      ambientEffect: VALID_AMBIENT_EFFECTS[idx % VALID_AMBIENT_EFFECTS.length],
      sfxCue: VALID_SFX_CUES[idx % VALID_SFX_CUES.length],
    };
  });

  const titleByLang: Record<OutputLangCode, string> =
    contentMode === 'quotes'
      ? {
          hi: effectiveBilingual
            ? `${cleanTopic.split('—')[0].trim()} — ${sceneCount} हिंदी + اردو इस्लामी नसीहतें`
            : `${cleanTopic.split('—')[0].trim()} — ${sceneCount} अनमोल इस्लामी नसीहतें`,
          ur: `${cleanTopic.split('—')[0].trim()} — ${sceneCount} سنہری اسلامی نصیحتیں`,
          hinglish: `${cleanTopic.split('—')[0].trim()} — ${sceneCount} Islamic Quotes & Naseehat`,
          en: `${cleanTopic.split('—')[0].trim()} — ${sceneCount} Islamic Quotes & Naseehat`,
        }
      : {
          hi: `${cleanTopic} — ${sceneCount} सीन की प्रामाणिक इस्लामी कहानी`,
          ur: `${cleanTopic} — ${sceneCount} مناظر کی مستند اسلامی تاریخ`,
          hinglish: `${cleanTopic} — ${sceneCount}-Scene Authentic Islamic Story`,
          en: `${cleanTopic} — ${sceneCount}-Scene Authentic Islamic History`,
        };

  const sourceNoteByLang: Record<OutputLangCode, string> =
    contentMode === 'quotes'
      ? {
          hi: effectiveBilingual
            ? 'प्रामाणिकता नियम (हिंदी + اردو): क़ुरआन की आयत या हदीस का नंबर कभी गढ़ा नहीं जाता। हर कोट में हिंदी और सटीक उर्दू अनुवाद प्रामाणिक सूरह व सहीह हदीस के संदर्भों पर आधारित हैं।'
            : 'प्रामाणिकता नियम: क़ुरआन की आयत या हदीस का नंबर कभी गढ़ा नहीं जाता। हर कोट प्रामाणिक इस्लामी सिद्धांतों और सूरह/सहीह हदीस के संदर्भों पर आधारित है।',
          ur: 'مستند اصول: کوئی من گھڑت آیت یا حدیث نمبر شامل نہیں۔ تمام نصیحتیں قرآن، صحیح احادیث اور مستند اسلامی حکمت پر مبنی ہیں۔',
          hinglish:
            'Authenticity Standard: Zero fabricated Quran verses or Hadith numbers. Every quote reflects authentic Quranic guidance, Sahih Hadith principles, or classical Islamic Naseehat.',
          en: 'Authenticity Standard: Zero fabricated Quran verses or Hadith numbers. Every slide is grounded in verified Surah references, Sahih Hadith principles, or respected Islamic Naseehat.',
        }
      : {
          hi: 'प्रामाणिक स्रोत नियम: क़ुरआन, सहीह बुखारी और क्लासिकल सीरत (इब्न हिशाम / इब्न कसीर) के हवालों को अलग पहचानें। वीडियो के सभी सिनेमैटिक दृश्य केवल प्रतीकात्मक ऐतिहासिक बैकड्रॉप हैं, वास्तविक ऐतिहासिक फ़ोटोग्राफ़ नहीं। पैग़म्बरों का कोई चित्रण नहीं।',
          ur: 'مستند حوالہ اصول: قرآنِ مجید، صحیح بخاری اور کتبِ سیرت (ابنِ ہشام، ابنِ کثیر) کو الگ پہچانیں۔ تمام سنیما مناظر محض تمثیلی تاریخی پس منظر ہیں، اصل تاریخی تصاویر نہیں۔ انبیاء کرام کی کوئی تصویر کشی نہیں۔',
          hinglish:
            'Authenticity Rule: Distinguish Quran & Sahih al-Bukhari from classical Seerah works (Ibn Hisham, Ibn Kathir). Cinematic visuals are illustrative historical backdrops, not authentic historical photographs. Zero depiction of Prophets.',
          en: 'Source Framework: Separates Noble Quran & Sahih al-Bukhari from classical Seerah/History works (Ibn Hisham, Ibn Kathir). All cinematic visuals are illustrative atmospheric backdrops—not authentic historical photographs—with zero depiction of Prophets.',
        };

  const unverifiedNoteByLang: Record<OutputLangCode, string> = {
    hi: 'प्रकाशित करने से पहले किसी भी विशिष्ट आयत, हदीस नंबर या ऐतिहासिक तारीख़ की जाँच प्रमाणित पुस्तकों से अवश्य करें। सिनेमैटिक विज़ुअल्स केवल प्रस्तुति के लिए हैं।',
    ur: 'اشاعت سے پہلے کسی بھی مخصوص آیت، حدیث نمبر یا تاریخ کی تصدیق مستند کتب سے ضرور کریں۔ سنیما مناظر صرف تمثیلی پیشکش کے لیے ہیں۔',
    hinglish:
      'Cross-check any specific Ayah, Hadith number, or historical date in printed authenticated books before publishing. Visual scenes are illustrative cinematic backdrops only.',
    en: 'Verify any exact Ayah, Hadith number, or Hijri date against printed authenticated sources before publishing. Cinematic scenes are illustrative backdrops, not historical photographs.',
  };

  return {
    demoMode: true,
    demoNotice,
    contentMode,
    topic: cleanTopic,
    language: effectiveLang,
    bilingualHindiUrdu: effectiveBilingual,
    title: titleByLang[effectiveLang],
    sceneCount,
    sceneDurationSec,
    totalDurationSec,
    musicMood: mood,
    sourceNote: sourceNoteByLang[effectiveLang],
    unverifiedNote: unverifiedNoteByLang[effectiveLang],
    scenes,
  };
}

const VISUAL_CATALOG_GUIDE = `AVAILABLE 34 PREMIUM NON-FIGURATIVE ISLAMIC visualKey VALUES (mix 1080p cinematic video clips AND photorealistic DSLR scenes; STRICTLY NEVER repeat the same visualKey in different scenes):
1080p FULL HD CINEMATIC VIDEO CLIPS (prioritize mixing real motion clips into every video!):
- "makkah_kaaba_video": 1080p Cinematic Motion Clip of Sacred Kaaba & Masjid al-Haram at peaceful night
- "makkah_sunrise_video": 1080p Aerial Motion Clip of Makkah Haram golden sunrise
- "madinah_nabawi_video": 1080p Aerial Motion Clip of Masjid-e-Nabawi grand courtyard & canopies at dusk
- "green_dome_video": 1080p Sunset Motion Clip of the iconic Green Dome (Gumbad-e-Khazra) in Madinah
- "masjid_aqsa_video": 1080p Aerial Motion Clip of Masjid al-Aqsa & Golden Dome at golden hour
- "rain_courtyard_video": 1080p Cinematic Motion Clip of gentle evening rain & lantern reflections on marble mosque courtyard
- "quran_sunbeams_video": 1080p Macro Motion Clip of open Holy Quran on carved walnut rehal with golden morning sunbeams
- "ancient_city_video": 1080p Documentary Aerial Clip of an ancient pre-modern sandstone Islamic city, minarets & date palm oasis at sunrise

HIGH-RESOLUTION DSLR PHOTOGRAPHY SCENES:
- "madinah_sunset_dome": HD DSLR Golden Sunset Photograph of Masjid-e-Nabawi minarets and Green Dome (Gumbad-e-Khazra)
- "quran_rehal_closeup": HD Macro DSLR Photograph of open Holy Quran on carved wooden rehal bathed in diagonal golden sunbeams
- "rain_mosque_courtyard": HD Twilight DSLR Photograph of gentle rain ripples & golden brass lantern reflections on white marble courtyard
- "arabian_night_moonlight": HD Night Landscape DSLR Photograph of Arabian desert dunes under silver crescent moon & starry sky
- "geometric_lantern_arch": HD Architectural DSLR Photograph of carved stone Islamic arcade, mashrabiya lattice shadows & glowing brass lanterns
- "ancient_islamic_city_dawn": HD Documentary Aerial Photograph of ancient pre-modern sandstone Islamic city, palm groves & desert hills at dawn
- "makkah_kaaba_night": HD Photograph of Sacred Kaaba & Masjid al-Haram illuminated at night
- "makkah_haram_sunrise": HD Photograph of Makkah Sharif & Masjid al-Haram at golden sunrise
- "madinah_nabawi_courtyard": HD Photograph of Masjid-e-Nabawi courtyard canopies in Madinah
- "madinah_green_dome": HD Photograph of Green Dome (Gumbad-e-Khazra) & twilight crescent
- "masjid_al_aqsa_gold": HD Photograph of Masjid al-Aqsa & golden Dome of the Rock at golden hour
- "ramadan_jummah_night": HD Photograph of Ramadan & Jummah night prayer hall with brass lanterns & crescent
- "mountain_dawn": Pre-dawn Hijaz desert mountain pass & crescent moon
- "caravan_dunes": Sunlit Hijaz desert canyon & winding ancient caravan road at sunset
- "madinah_palms": Serene ancient Madinah date palm oasis & gentle stone spring at dawn
- "desert_oasis": Golden-hour Arabian desert valley & palms
- "manuscript_desk": Antique Islamic scholar desk, parchment scrolls, brass inkwell & lantern
- "house_of_wisdom": Grand Abbasid Bayt al-Hikmah library, arches & sunlight shafts
- "observatory_dome": Golden Age Islamic astronomy observatory with brass astrolabe & starry arch
- "courtyard_sanctuary": Sunlit marble mosque courtyard & geometric colonnades
- "turquoise_dome": Grand turquoise & antique gold classical mosque dome with morning sunbeams
- "andalusia_arches": Classical Andalusian horseshoe marble arches & serene reflecting pool
- "historic_harbor": Medieval Islamic coastal stone fortress harbor & traditional wooden dhows at twilight
- "emerald_arch": Ornate emerald and antique gold archway
- "lantern_hall": Warm glowing antique brass lanterns inside emerald sanctuary
- "golden_citadel": Starlit Golden Age Islamic fortress courtyard & fountain`;

export async function handleShortsStory(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const contentMode: ContentMode = body.contentMode === 'quotes' ? 'quotes' : 'story';
    const rawTopic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const rawLang: OutputLangCode =
      body.language === 'hi' || body.language === 'ur' || body.language === 'hinglish'
        ? body.language
        : 'en';
    const bilingualHindiUrdu =
      contentMode === 'quotes' &&
      (body.bilingualHindiUrdu === true ||
        (body.bilingualHindiUrdu !== false && rawLang === 'hi'));
    const language: OutputLangCode = bilingualHindiUrdu ? 'hi' : rawLang;
    const mood: (typeof VALID_MUSIC_MOODS)[number] =
      body.mood === 'desert_oud' || body.mood === 'epic_percussion'
        ? body.mood
        : 'sanctuary_ambient';
    const sceneCount = normalizeSceneCount(body.sceneCount);
    const rawQuoteDur =
      typeof body.sceneDurationSec === 'number'
        ? Math.round(body.sceneDurationSec)
        : Number(body.sceneDurationSec);
    const sceneDurationSec =
      contentMode === 'quotes'
        ? Number.isFinite(rawQuoteDur) && rawQuoteDur >= 5 && rawQuoteDur <= 7
          ? rawQuoteDur
          : 6
        : 5;

    if (rawTopic.length < 2) {
      return {
        status: 400,
        body: {
          error:
            contentMode === 'quotes'
              ? 'Please enter or select an Islamic Quotes & Naseehat topic (at least 2 characters).'
              : 'Please enter or select an Islamic History topic (at least 2 characters).',
        },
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
        body: buildDemoAnimatedContent(
          contentMode,
          rawTopic,
          language,
          mood,
          sceneCount,
          bilingualHindiUrdu,
          sceneDurationSec
        ),
      };
    }

    const totalDurationSec = sceneCount * sceneDurationSec;
    const langLabel = bilingualHindiUrdu
      ? 'Bilingual Hindi (Devanagari हिंदी) + Accurate Urdu (Nastaliq اردو)'
      : resolveLanguageLabel(language);
    const strictScriptRule = bilingualHindiUrdu
      ? `MANDATORY BILINGUAL SCRIPT RULE:
- Write "title", "captionText", "captionLines", "attribution", "sourceNote", and "unverifiedNote" strictly in 100% pure Devanagari Hindi script (हिंदी, e.g., "हकीम लुकमान की नसीहत", "ज़ुल्म", "सब्र"). NEVER write any Arabic/Urdu script word (like ظلم or صبر) inside Hindi Devanagari fields (only the single ﷺ symbol is permitted).
- For EVERY single slide, write "urduCaptionText" as the EXACT, 1-to-1, faithful, grammatically correct Urdu (اردو Nastaliq/Arabic script) translation of that slide's Hindi "captionText" — BOTH captions MUST express the EXACT same sentence and meaning, word-for-word in spirit. NEVER output random, generic, or different Urdu text, and NEVER mix any Devanagari/Hindi letters inside Urdu fields!
- For EVERY single slide, write "urduAttribution" strictly in 100% pure Urdu script (اردو) translating that exact slide's "attribution" (e.g., "سورہ لقمان (31:17) · حکیم لقمان کی نصیحت" or "صحیح البخاری · مستند اصول") with ZERO Devanagari characters.`
      : language === 'hi'
        ? 'MANDATORY SCRIPT RULE: Write 100% of title, captionText, captionLines, attribution, sourceNote, and unverifiedNote strictly in pure Devanagari Hindi script (हिंदी, e.g., "हकीम लुकमान की नसीहत", "ज़ुल्म"). NEVER leak Urdu/Arabic letters or English sentences into Hindi fields.'
        : language === 'ur'
          ? 'MANDATORY SCRIPT RULE: Write 100% of title, captionText, captionLines, attribution, sourceNote, and unverifiedNote strictly in Urdu Nastaliq/Arabic script (اردو).'
          : language === 'hinglish'
            ? 'MANDATORY SCRIPT RULE: Write 100% of title, captionText, captionLines, and attribution in natural Hinglish using English/Latin letters only.'
            : 'MANDATORY SCRIPT RULE: Write 100% of title, captionText, captionLines, and attribution in clear, natural English.';

    const prompt =
      contentMode === 'quotes'
        ? `Create a deeply inspiring, authentic ${totalDurationSec}-second (${sceneCount} quote slides × ${sceneDurationSec} seconds each) visual Islamic Quotes & Naseehat video deck (SILENT / BACKGROUND MUSIC ONLY — NO voiceover script!).

Topic / Theme: "${rawTopic}"
Output Language: ${langLabel}
${strictScriptRule}
Preferred Background Music Mood: ${mood}
Exact Number of Quote Slides Required: ${sceneCount}

STRICT ISLAMIC AUTHENTICITY RULES:
1. NEVER invent Quran verses, Arabic Ayah text, or fake Hadith numbers.
2. When reflecting on Quranic guidance (e.g., Surah Luqman 31:13–19, Sabr, Shukr, Parents, Namaz) or Sahih Hadith principles (e.g., Sahih al-Bukhari / Sahih Muslim), present accurate, faithful meaning/naseehat and cite ONLY real Surah names/verses or honest collection/principle labels inside "attribution" (e.g. "सूरह लुकमान (31:17)" / "Surah Luqman (31:17)", "सहीह अल-बुखारी · प्रामाणिक उसूल", "हकीम लुकमान की नसीहत").
3. Be deeply respectful of Prophet Muhammad ﷺ, all Prophets (عليه السلام), and Companions (رضي الله عنهم).
4. NEVER depict Prophets or human faces visually — choose ONLY from the 25 non-figurative Islamic visualKey values below (prefer Kaaba Shareef, Madinah Masjid-e-Nabawi, Green Dome Sunset, and Ramadan/Islamic sanctuary visuals).
5. Write clean, poetic, high-impact viewer-facing quote text ONLY — NEVER include image prompts, coding words, or voiceover instructions.

${VISUAL_CATALOG_GUIDE}

SLIDE STRUCTURE & TIMING RULES (CRITICAL):
- Return EXACTLY ${sceneCount} distinct, non-repetitive quote slides (sceneNumber 1 through ${sceneCount}).
- Every slide displays for ${sceneDurationSec} seconds with soft background music only.
- "title": short golden heading (2–5 words).
- "captionText": ONE memorable, heart-touching Islamic quote or naseehat (10–20 concise, high-impact words) that reads clearly on a vertical 9:16 or widescreen 16:9 golden quote card.
- "captionLines": 2–3 short balanced display lines matching captionText.
- "attribution": honest, authentic short reference/attribution label.${
            bilingualHindiUrdu
              ? `
- "urduCaptionText": MANDATORY exact, graceful, grammatically correct Urdu Nastaliq translation (اردو) of "captionText" (10–22 words), preserving the exact meaning of the Hindi quote & Quranic/Hadith teaching.
- "urduAttribution": MANDATORY Urdu script translation of "attribution" with authentic Surah/Hadith reference.`
              : `
- "urduCaptionText": empty string "".
- "urduAttribution": empty string "".`
          }
- NEVER repeat the same visualKey across different slides — every slide MUST have a distinct visualKey, mixing 1080p cinematic video clips (*_video) with DSLR photography!
- Rotate cameraMotion ("drone_aerial", "zoom_in", "pan_right", "pan_left", "zoom_out_parallax").`
        : `Create a complete, historically authentic ${totalDurationSec}-second (${sceneCount} scenes × ${sceneDurationSec} seconds each) visual animated Islamic History documentary video (SILENT TEXT-CAPTION VISUAL STORY with soft background music ONLY — NO voiceover!).

Topic: "${rawTopic}"
Output Language: ${langLabel}
${strictScriptRule}
Preferred Background Music Mood: ${mood}
Exact Number of Scenes Required: ${sceneCount}

STRICT ISLAMIC AUTHENTICITY RULES:
1. NEVER invent Quran verses, Arabic Ayahs, Hadith text, or Hadith reference numbers.
2. Be historically accurate and deeply respectful of Prophet Muhammad ﷺ, all Prophets (عليه السلام), and Companions (رضي الله عنهم).
3. Clearly distinguish primary sources (Noble Quran, Sahih al-Bukhari, Sahih Muslim) from classical Seerah/History books (Ibn Hisham, Ibn Kathir, Al-Tabari, Ar-Raheeq Al-Makhtum) in sourceNote, AND clearly state that cinematic visuals are illustrative historical-style backdrops, NOT authentic historical photographs.
4. Note any debated or unverified historical details honestly in unverifiedNote.
5. NEVER depict Prophets or human faces visually — choose ONLY historically appropriate non-figurative environments from the 34 valid visualKey values below (prefer ancient_city_video, ancient_islamic_city_dawn, caravan_dunes, arabian_night_moonlight, mountain_dawn, madinah_palms, manuscript_desk, house_of_wisdom, observatory_dome, geometric_lantern_arch, masjid_aqsa_video, rain_courtyard_video, quran_sunbeams_video, historic_harbor, andalusia_arches).
6. Write viewer-facing visual captions ONLY — NEVER include image prompts, voiceover directions, or coding text.

${VISUAL_CATALOG_GUIDE}

STORY STRUCTURE & TIMING RULES (CRITICAL):
- Return EXACTLY ${sceneCount} sequential scenes (sceneNumber 1 through ${sceneCount}) forming one continuous, compelling historical arc (Opening Hook -> Historical Setting -> Key Events & Turning Points -> Moral Wisdom -> Lasting Legacy).
- Every scene displays for strictly ${sceneDurationSec} seconds.
- Each scene's "captionText" MUST be 10–16 crisp, high-impact readable words in ${langLabel} designed to be read smoothly on screen in 5 seconds.
- Each scene's "captionLines" MUST have EXACTLY 2 short, crisp lines (3–6 words per line) in ${langLabel}.
- Set "attribution" to a brief historical era/chapter tag or empty string "".
- Set "urduCaptionText" and "urduAttribution" to empty string "".
- NEVER repeat the same visualKey in different scenes — every scene MUST use a unique visualKey, blending 1080p video clips (*_video) with DSLR photography!
- Rotate cameraMotion ("drone_aerial", "zoom_in", "pan_right", "pan_left", "zoom_out_parallax"), transition ("crossfade", "gold_wipe", "zoom_dissolve", "lantern_glow"), ambientEffect ("golden_dust", "crescent_stars", "warm_embers", "light_rays"), and sfxCue ("deep_drum", "page_turn", "whoosh", "chime").`;

    const responseSchema = {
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
              captionText: { type: Type.STRING },
              captionLines: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              attribution: { type: Type.STRING },
              urduCaptionText: { type: Type.STRING },
              urduAttribution: { type: Type.STRING },
              visualKey: { type: Type.STRING },
              cameraMotion: { type: Type.STRING },
              transition: { type: Type.STRING },
              ambientEffect: { type: Type.STRING },
              sfxCue: { type: Type.STRING },
            },
            required: [
              'sceneNumber',
              'title',
              'captionText',
              'captionLines',
              'attribution',
              'urduCaptionText',
              'urduAttribution',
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
    };

    const response = await generateWithRetry(ai, {
      model: GEMINI_MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          contentMode === 'quotes'
            ? bilingualHindiUrdu
              ? 'You are an authentic, respectful Islamic scholar-translator crafting bilingual Hindi (Devanagari) + Urdu (Nastaliq) Islamic Quotes & Naseehat slides. Every Urdu translation must faithfully and grammatically match its paired Hindi quote while preserving the exact meaning of Quranic verses and Sahih Hadith. Never invent verses or Hadith numbers. Never depict Prophets.'
              : 'You are an authentic, respectful Islamic scholar-editor crafting visual Islamic Quotes & Naseehat slides in Hindi, Urdu, English, and Hinglish. Never invent Quran verses or Hadith numbers. Never depict Prophets. Return exact requested quote count with short, deeply impactful visual text.'
            : 'You are an authentic Islamic historian crafting visual documentary story scenes in Hindi, Urdu, English, and Hinglish. Never invent Quran verses, Hadith, or historical events. Never depict Prophets. Return exact requested scene count with concise, impactful on-screen captions.',
        responseMimeType: 'application/json',
        responseSchema,
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text);
    let rawScenes: Record<string, unknown>[] = Array.isArray(parsed.scenes)
      ? parsed.scenes
          .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
          .slice(0, sceneCount)
      : [];

    // Continuation call for large 20-30 scene/quote decks if the first call returned fewer items
    if (rawScenes.length > 0 && rawScenes.length < sceneCount) {
      const remaining = sceneCount - rawScenes.length;
      const lastScene = rawScenes[rawScenes.length - 1];
      const lastCaption =
        typeof lastScene.captionText === 'string' ? lastScene.captionText : '';
      try {
        const contRes = await generateWithRetry(ai, {
          model: GEMINI_MODEL_NAME,
          contents: `Continue this authentic ${contentMode === 'quotes' ? 'Islamic Quotes & Naseehat deck' : 'Islamic History animated story'} on "${rawTopic}" in ${langLabel}.
Already generated items 1 to ${rawScenes.length}. The last item was: "${lastCaption}".
Generate EXACTLY ${remaining} unique continuation items numbered ${rawScenes.length + 1} through ${sceneCount}.
${bilingualHindiUrdu ? 'MANDATORY: Include both Devanagari Hindi "captionText" AND its exact, faithful Urdu Nastaliq translation in "urduCaptionText" + Urdu reference in "urduAttribution" for every item.' : ''}
Keep every caption concise, impactful, strictly non-figurative visualKey from the 25 valid keys, zero invented Quran verses/Hadith numbers.
${VISUAL_CATALOG_GUIDE}`,
          config: {
            systemInstruction:
              'Continue seamlessly with exact item count and strict Islamic authenticity.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                scenes: responseSchema.properties.scenes,
              },
              required: ['scenes'],
            },
          },
        });
        const contParsed = parseModelJson<Record<string, unknown>>(contRes.text);
        if (Array.isArray(contParsed.scenes)) {
          const extra = contParsed.scenes.filter(
            (s): s is Record<string, unknown> => Boolean(s && typeof s === 'object')
          );
          rawScenes = [...rawScenes, ...extra].slice(0, sceneCount);
        }
      } catch (contErr) {
        logGeminiHandlerError('handleShortsStory:continuation', contErr);
      }
    }

    if (rawScenes.length === 0) {
      throw new Error(
        'Gemini returned an empty scene list. Please retry generating this Islamic video.'
      );
    }

    const fallbackDemo = buildDemoAnimatedContent(
      contentMode,
      rawTopic,
      language,
      mood,
      sceneCount,
      bilingualHindiUrdu,
      sceneDurationSec
    );
    const usedVisualsForShort = new Set<VisualKey>();
    let prevVisual: VisualKey | null = null;

    // Script purity validators:
    // - Pure Urdu requires genuine Arabic/Urdu letters and ZERO Devanagari or other Indic characters (e.g. Bengali দ/ি).
    // - Pure Hindi requires Devanagari letters and ZERO Arabic/Urdu letters (ﷺ ligature U+FDFA is allowed).
    const isPureUrduScript = (text: string, minLetters = 6) => {
      if (!text || /[\u0900-\u0DFF]/.test(text)) return false;
      const letters = text.match(/[\u0621-\u064A\u0671-\u06D3]/g);
      return Boolean(letters && letters.length >= minLetters);
    };
    const isPureHindiDevanagari = (text: string, minLetters = 4) => {
      if (!text || /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text)) return false;
      const letters = text.match(/[\u0900-\u097F]/g);
      return Boolean(letters && letters.length >= minLetters);
    };
    const splitCaptionIntoLines = (text: string): string[] => {
      const words = text.trim().split(/\s+/).filter(Boolean);
      if (words.length <= 4) return [text.trim()];
      const mid = Math.ceil(words.length / 2);
      return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')].filter(Boolean);
    };

    const normalizedScenes = Array.from({ length: sceneCount }, (_, idx) => {
      const candidate = rawScenes[idx] || null;
      const demoScene = fallbackDemo.scenes[idx];

      let visualKey: VisualKey =
        candidate &&
        typeof candidate.visualKey === 'string' &&
        (VALID_VISUAL_KEYS as readonly string[]).includes(candidate.visualKey)
          ? (candidate.visualKey as VisualKey)
          : (demoScene.visualKey as VisualKey);

      if (sceneCount <= VALID_VISUAL_KEYS.length && usedVisualsForShort.has(visualKey)) {
        const nextUnused = VALID_VISUAL_KEYS.find((k) => !usedVisualsForShort.has(k));
        if (nextUnused) visualKey = nextUnused;
      } else if (visualKey === prevVisual) {
        const alt = VALID_VISUAL_KEYS.find((k) => k !== prevVisual);
        if (alt) visualKey = alt;
      }
      usedVisualsForShort.add(visualKey);
      prevVisual = visualKey;

      const cameraMotion =
        candidate &&
        typeof candidate.cameraMotion === 'string' &&
        (VALID_CAMERA_MOTIONS as readonly string[]).includes(candidate.cameraMotion)
          ? candidate.cameraMotion
          : VALID_CAMERA_MOTIONS[idx % VALID_CAMERA_MOTIONS.length];

      const transition =
        candidate &&
        typeof candidate.transition === 'string' &&
        (VALID_TRANSITIONS as readonly string[]).includes(candidate.transition)
          ? candidate.transition
          : VALID_TRANSITIONS[idx % VALID_TRANSITIONS.length];

      const ambientEffect =
        candidate &&
        typeof candidate.ambientEffect === 'string' &&
        (VALID_AMBIENT_EFFECTS as readonly string[]).includes(candidate.ambientEffect)
          ? candidate.ambientEffect
          : VALID_AMBIENT_EFFECTS[idx % VALID_AMBIENT_EFFECTS.length];

      const sfxCue =
        candidate &&
        typeof candidate.sfxCue === 'string' &&
        (VALID_SFX_CUES as readonly string[]).includes(candidate.sfxCue)
          ? candidate.sfxCue
          : VALID_SFX_CUES[idx % VALID_SFX_CUES.length];

      const hasLiveCaption = Boolean(
        candidate &&
          typeof candidate.captionText === 'string' &&
          candidate.captionText.trim().length > 4
      );

      // CRITICAL: Never combine a live AI Hindi caption with an unrelated demo Urdu caption!
      const captionText = hasLiveCaption
        ? (candidate!.captionText as string).trim()
        : demoScene.captionText;

      const rawCaps =
        hasLiveCaption && candidate && Array.isArray(candidate.captionLines)
          ? candidate.captionLines
              .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
              .map((c) => c.trim())
          : [];

      const captionLines = hasLiveCaption
        ? rawCaps.length >= 2
          ? rawCaps.slice(0, 3)
          : splitCaptionIntoLines(captionText)
        : demoScene.captionLines;

      const rawAttribution = hasLiveCaption
        ? candidate && typeof candidate.attribution === 'string' && candidate.attribution.trim()
          ? candidate.attribution.trim()
          : ''
        : demoScene.attribution || '';

      let rawUrduCaption: string | undefined;
      let rawUrduAttr: string | undefined;
      if (bilingualHindiUrdu) {
        if (hasLiveCaption) {
          const candidateUrdu =
            candidate && typeof candidate.urduCaptionText === 'string'
              ? candidate.urduCaptionText.trim()
              : '';
          rawUrduCaption = isPureUrduScript(candidateUrdu, 6) ? candidateUrdu : '';

          const candidateUrduAttr =
            candidate && typeof candidate.urduAttribution === 'string'
              ? candidate.urduAttribution.trim()
              : '';
          rawUrduAttr = isPureUrduScript(candidateUrduAttr, 3) ? candidateUrduAttr : '';
        } else {
          // Only when the ENTIRE slide fell back to demo do we use the matching demo Urdu pair
          rawUrduCaption = demoScene.urduCaptionText;
          rawUrduAttr = demoScene.urduAttribution;
        }
      }

      return {
        sceneNumber: idx + 1,
        durationSec: sceneDurationSec,
        title:
          hasLiveCaption && candidate && typeof candidate.title === 'string' && candidate.title.trim()
            ? candidate.title.trim()
            : demoScene.title,
        captionText,
        captionLines,
        attribution: rawAttribution || undefined,
        urduCaptionText: rawUrduCaption || undefined,
        urduAttribution: rawUrduAttr || undefined,
        visualKey,
        cameraMotion,
        transition,
        ambientEffect,
        sfxCue,
      };
    });

    // Repair pass for live bilingual Hindi + Urdu quotes (and pure Hindi story/quotes script hygiene):
    // If ANY slide leaked Urdu letters inside Devanagari Hindi OR is missing/impure in its paired Urdu translation,
    // ask Gemini to strictly clean the Hindi script and produce an exact 1:1 Urdu translation for those exact slides.
    if (bilingualHindiUrdu) {
      const slidesNeedingRepair = normalizedScenes.filter((sc) => {
        const hindiImpure =
          !isPureHindiDevanagari(sc.captionText, 4) ||
          Boolean(sc.attribution && /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(sc.attribution));
        const urduMissingOrImpure = !sc.urduCaptionText || !isPureUrduScript(sc.urduCaptionText, 6);
        const urduAttrMissingOrImpure =
          Boolean(sc.attribution) &&
          (!sc.urduAttribution || !isPureUrduScript(sc.urduAttribution, 3));
        return hindiImpure || urduMissingOrImpure || urduAttrMissingOrImpure;
      });

      if (slidesNeedingRepair.length > 0) {
        const repairPayload = slidesNeedingRepair.map((sc) => ({
          sceneNumber: sc.sceneNumber,
          hindiCaption: sc.captionText,
          hindiAttribution: sc.attribution || '',
          currentUrduCaption: sc.urduCaptionText || '',
          currentUrduAttribution: sc.urduAttribution || '',
        }));

        const repairRes = await generateWithRetry(ai, {
          model: GEMINI_MODEL_NAME,
          contents: `Repair and align these bilingual Islamic quote slides so that Hindi (Devanagari) and Urdu (Nastaliq) communicate 100% the EXACT SAME meaning with strict script purity.
Rules:
1. "hindiCaption": Rewrite/preserve the exact quote in 100% pure Devanagari Hindi (हिंदी). Replace ANY leaked Urdu/Arabic/non-Devanagari script word (such as ظلم -> ज़ुल्म, صبر -> सब्र) with proper Devanagari Hindi. ZERO Arabic/Urdu/Bengali letters allowed (only ﷺ is permitted).
2. "urduCaption": Write the EXACT 1-to-1 faithful Urdu Nastaliq translation (اردو) of "hindiCaption" expressing the exact same sentence and meaning. ONLY Arabic/Urdu script + punctuation + digits — ZERO Devanagari, Bengali, or any other Indic characters allowed.
3. "hindiAttribution": Pure Devanagari Hindi reference matching the slide (or "" if empty). ZERO Arabic/Urdu letters.
4. "urduAttribution": Exact 1-to-1 pure Urdu script translation of "hindiAttribution" (or "" if empty). ZERO Devanagari/Indic letters.

Slides to repair:
${JSON.stringify(repairPayload)}`,
          config: {
            systemInstruction:
              'You are a strict bilingual Hindi-Urdu Islamic translator. Both captions must express the exact same meaning with zero script leakage.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      sceneNumber: { type: Type.INTEGER },
                      hindiCaption: { type: Type.STRING },
                      urduCaption: { type: Type.STRING },
                      hindiAttribution: { type: Type.STRING },
                      urduAttribution: { type: Type.STRING },
                    },
                    required: [
                      'sceneNumber',
                      'hindiCaption',
                      'urduCaption',
                      'hindiAttribution',
                      'urduAttribution',
                    ],
                  },
                },
              },
              required: ['items'],
            },
          },
        });

        interface RepairedBilingualItem {
          sceneNumber: number;
          hindiCaption: string;
          urduCaption: string;
          hindiAttribution: string;
          urduAttribution: string;
        }
        const repaired = parseModelJson<{ items?: RepairedBilingualItem[] }>(repairRes.text);

        const byScene = new Map<number, RepairedBilingualItem>();
        for (const item of repaired.items || []) {
          if (typeof item.sceneNumber === 'number') {
            byScene.set(item.sceneNumber, item);
          }
        }

        for (const sc of normalizedScenes) {
          const fix = byScene.get(sc.sceneNumber);
          if (!fix) continue;
          if (isPureHindiDevanagari(fix.hindiCaption, 4)) {
            sc.captionText = fix.hindiCaption.trim();
            sc.captionLines = splitCaptionIntoLines(sc.captionText);
          }
          if (isPureUrduScript(fix.urduCaption, 6)) {
            sc.urduCaptionText = fix.urduCaption.trim();
          }
          if (fix.hindiAttribution && !/[\u0600-\u06FF]/.test(fix.hindiAttribution)) {
            sc.attribution = fix.hindiAttribution.trim();
          }
          if (fix.urduAttribution && isPureUrduScript(fix.urduAttribution, 3)) {
            sc.urduAttribution = fix.urduAttribution.trim();
          }
        }
      }

      // Final strict parity guard: never ship a live bilingual quote missing pure Urdu or leaking scripts
      for (const sc of normalizedScenes) {
        if (!sc.urduCaptionText || !isPureUrduScript(sc.urduCaptionText, 6)) {
          throw new Error(
            `Bilingual Urdu translation could not be verified for quote slide ${sc.sceneNumber}. Please retry so Hindi and Urdu captions match accurately.`
          );
        }
        if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(sc.captionText)) {
          throw new Error(
            `Hindi script validation detected mixed Arabic/Urdu letters in quote slide ${sc.sceneNumber}. Please retry.`
          );
        }
      }
    }

    const resolvedMood =
      typeof parsed.musicMood === 'string' &&
      (VALID_MUSIC_MOODS as readonly string[]).includes(parsed.musicMood)
        ? parsed.musicMood
        : mood;

    return {
      status: 200,
      body: {
        demoMode: false,
        contentMode,
        topic: rawTopic,
        language,
        bilingualHindiUrdu,
        title:
          typeof parsed.title === 'string' && parsed.title.trim()
            ? parsed.title.trim()
            : fallbackDemo.title,
        sceneCount,
        sceneDurationSec,
        totalDurationSec,
        musicMood: resolvedMood,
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
