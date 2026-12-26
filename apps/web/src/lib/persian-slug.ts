const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

const PHRASE_MAP: Array<[string, string]> = [
  ['تاج المسرور', 'taj-al-masroor'],
  ['ندا بویینگ', 'neda-boeing'],
  ['ندا بووینگ', 'neda-boeing'],
  ['ندا بوئینگ', 'neda-boeing'],
  ['کرپ مات', 'crepe-matte'],
  ['کرپ حریر', 'crepe-harir'],
  ['کرپ کن کن', 'crepe-ken-ken'],
  ['کن کن', 'ken-ken'],
  ['بدون مچ', 'no-cuff'],
  ['مچ دار', 'cuffed'],
  ['جیب دار', 'pocket'],
  ['دکمه دار', 'buttoned'],
  ['کلاه دار', 'hooded'],
  ['آستین مچ دار', 'cuffed-sleeve'],
  ['چادر مشکی', 'black-chador'],
  ['چادر رنگی', 'colored-chador'],
  ['چادر نماز', 'prayer-chador'],
  ['مانتو عبایی', 'abaya-manteau'],
  ['روسری نخی', 'cotton-scarf'],
  ['شال مجلسی', 'formal-shawl'],
  ['قواره بلند', 'long'],
  ['قواره دار', 'wide'],
  ['ضد چروک', 'wrinkle-free'],
  ['اچ پی', 'hp'],
  ['اماراتی', 'emirati'],
];

const WORD_MAP: Record<string, string> = {
  // Categories & product types
  چادر: 'chador',
  عبا: 'abaya',
  عبایی: 'abaya',
  عبای: 'abaya',
  مانتو: 'manteau',
  روسری: 'scarf',
  شال: 'shawl',
  مقنعه: 'maghnaeh',
  ساق: 'arm-cover',
  ساق‌دست: 'arm-cover',
  ساق‌یقه: 'neck-cover',
  پوشیه: 'niqab',
  گیفت: 'gift',
  اکسسوری: 'accessory',
  کیف: 'bag',
  کفش: 'shoes',
  شلوار: 'pants',
  گیره: 'pin',
  سنجاق: 'pin',
  بند: 'strap',
  جانماز: 'prayer-mat',

  // Chador & abaya models
  دانشجویی: 'daneshjooi',
  بحرینی: 'bahraini',
  عربی: 'arabi',
  جده: 'jeddah',
  لبنانی: 'lobnani',
  قجری: 'ghajari',
  حسنا: 'hosna',
  صدف: 'sadaf',
  ملی: 'melli',
  ساده: 'simple',
  جلوبسته: 'closed-front',
  جلوباز: 'open-front',
  شالدار: 'shawl',
  آستین: 'sleeve',
  مچ: 'cuff',
  مچدار: 'cuffed',
  کیمونو: 'kimono',
  کلوش: 'cloche',
  پانچو: 'poncho',
  مجلسی: 'formal',
  روزمره: 'casual',
  دخترانه: 'girls',
  زنانه: 'women',
  بچگانه: 'kids',
  عروس: 'bridal',
  عروسی: 'bridal',
  عقد: 'wedding',
  دورهمی: 'party',
  مناسبتی: 'event',
  اداری: 'office',

  // Fabrics
  ندا: 'neda',
  بویینگ: 'boeing',
  بووینگ: 'boeing',
  بوئینگ: 'boeing',
  ژرژت: 'georgette',
  کرپ: 'crepe',
  کن‌کن: 'ken-ken',
  کنکن: 'ken-ken',
  حریر: 'harir',
  ابروبادی: 'abrobadi',
  لینن: 'linen',
  لنین: 'linen',
  نخی: 'cotton',
  پنبه: 'cotton',
  ساتن: 'satin',
  مخمل: 'velvet',
  ژاکارد: 'jacquard',
  گیپور: 'guipure',
  دانتل: 'lace',
  مهاراجه: 'maharaja',
  الماس: 'almas',
  سوپر: 'super',
  اصیل: 'asil',
  درجه: 'grade',
  مات: 'matte',
  براق: 'glossy',
  ژاپن: 'japan',
  ژاپنی: 'japanese',
  کره: 'korea',
  کره‌ای: 'korean',
  امارات: 'emirates',
  دبی: 'dubai',
  کویتی: 'kuwaiti',
  قطری: 'qatari',
  المان: 'german',

  // Colors
  مشکی: 'black',
  سیاه: 'black',
  سفید: 'white',
  کرم: 'cream',
  بژ: 'beige',
  نسکافه‌ای: 'nescafe',
  قهوه‌ای: 'brown',
  شکلاتی: 'chocolate',
  سرمه‌ای: 'navy',
  آبی: 'blue',
  فیروزه‌ای: 'turquoise',
  سبز: 'green',
  زیتونی: 'olive',
  یشمی: 'jade',
  طوسی: 'gray',
  خاکستری: 'gray',
  نقره‌ای: 'silver',
  صورتی: 'pink',
  کالباسی: 'dusty-pink',
  زرشکی: 'burgundy',
  قرمز: 'red',
  عنابی: 'maroon',
  بنفش: 'purple',
  یاسی: 'lilac',
  بادمجانی: 'plum',
  زرد: 'yellow',
  خردلی: 'mustard',
  طلایی: 'gold',
  نارنجی: 'orange',
  آجری: 'brick',
  رنگی: 'colored',
  طرحدار: 'patterned',

  // Features & details
  نگین: 'negin',
  نگیندار: 'negin',
  نگین‌دار: 'negin',
  مروارید: 'pearl',
  گلدوزی: 'embroidered',
  پلیسه: 'pleated',
  تور: 'lace',
  یراق: 'trim',
  سنگدوزی: 'beaded',
  اپلیکه: 'applique',
  جدید: 'new',
  اقتصادی: 'eco',
  ویژه: 'special',
  اصل: 'original',
  مناسب: 'classic',
};

const STOP_WORDS = new Set([
  'مدل',
  'طرح',
  'و',
  'با',
  'از',
  'در',
  'به',
  'برای',
  'رنگ',
  'جنس',
  'نوع',
  'سایز',
  'قد',
  'کد',
  'مجموعه',
  'کالکشن',
  'فوق',
  'العاده',
  'فوق‌العاده',
]);

const CHAR_MAP: Record<string, string> = {
  ا: 'a',
  آ: 'a',
  أ: 'a',
  إ: 'e',
  ب: 'b',
  پ: 'p',
  ت: 't',
  ط: 't',
  ث: 's',
  س: 's',
  ص: 's',
  ج: 'j',
  چ: 'ch',
  ح: 'h',
  ه: 'h',
  ة: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'z',
  ز: 'z',
  ض: 'z',
  ظ: 'z',
  ر: 'r',
  ژ: 'zh',
  ش: 'sh',
  ع: 'a',
  غ: 'gh',
  ق: 'gh',
  ف: 'f',
  ک: 'k',
  ك: 'k',
  گ: 'g',
  ل: 'l',
  م: 'm',
  ن: 'n',
  و: 'o',
  ؤ: 'o',
  ی: 'i',
  ي: 'i',
  ئ: 'i',
  ء: '',
};

function normalizeDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (ch) => String(PERSIAN_DIGITS.indexOf(ch)))
    .replace(/[٠-٩]/g, (ch) => String(ARABIC_DIGITS.indexOf(ch)));
}

function transliterateWord(word: string): string {
  let out = '';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (/[a-z0-9]/.test(ch)) {
      out += ch;
      continue;
    }
    if (ch === 'ی' && i === word.length - 1 && word.length > 2) {
      out += 'i';
      continue;
    }
    if (ch === 'و' && i === 0) {
      out += 'v';
      continue;
    }
    if (ch === 'ه' && i === word.length - 1 && word.length > 2) {
      out += 'eh';
      continue;
    }
    out += CHAR_MAP[ch] ?? '';
  }
  return out;
}

/**
 * Converts a Persian or mixed product title into a clean, SEO-friendly English/Finglish slug.
 * Uses a curated hijab/chador dictionary first, then falls back to Finglish transliteration.
 */
export function toEnglishSlug(raw: string): string {
  if (!raw || !raw.trim()) return '';

  let text = normalizeDigits(raw.trim().toLowerCase())
    // Normalize Arabic Yeh/Kaf & remove diacritics
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    // Replace punctuation/parentheses with spaces
    .replace(/[()[\]{}«»"'`،؛:,./\\|_+?!*#@&~^=$%]/g, ' ')
    // Preserve half-space as hyphen/space for matching
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Apply multi-word phrases first (longest phrases win)
  for (const [phrase, replacement] of PHRASE_MAP) {
    const safePhrase = phrase.replace(/\u200c/g, ' ');
    if (text.includes(safePhrase)) {
      text = text.split(safePhrase).join(` ${replacement} `);
    }
  }

  const tokens = text
    .split(/[\s-]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const mapped: string[] = [];
  for (const token of tokens) {
    if (STOP_WORDS.has(token)) continue;
    if (/^[a-z0-9]+$/.test(token)) {
      mapped.push(token);
      continue;
    }
    if (WORD_MAP[token]) {
      mapped.push(WORD_MAP[token]);
      continue;
    }
    const translit = transliterateWord(token);
    if (translit) mapped.push(translit);
  }

  return mapped
    .join('-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}
