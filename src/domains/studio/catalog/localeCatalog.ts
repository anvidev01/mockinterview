import type { PracticeLocale } from '@/domains/interview/types/interview.types';

export type BilingualEvalMode = 'bilingual-coaching' | 'strict-english';

export interface LocaleCatalogEntry {
  id: PracticeLocale;
  label: string;
  nativeLabel: string;
  speechRecognitionLang: string;
  alternateSpeechLang?: string;
  ttsLang: string;
  bilingualComprehensionHint: string;
  coachingPhrases: {
    opening: string;
    metricNudge: string;
    wrapUp: string;
  };
}

export const LOCALE_CATALOG: readonly LocaleCatalogEntry[] = [
  {
    id: 'en-IN',
    label: 'English (India)',
    nativeLabel: 'English (IN)',
    speechRecognitionLang: 'en-IN',
    ttsLang: 'en-IN',
    bilingualComprehensionHint:
      'Speak naturally at a steady pace. Anchor technical nouns and measurable deltas clearly.',
    coachingPhrases: {
      opening: 'Start with the problem scope, then state your exact engineering action.',
      metricNudge: 'Add one before-and-after metric (latency, error rate, or throughput).',
      wrapUp: 'Close with the verified outcome and what you would improve next time.',
    },
  },
  {
    id: 'hi-IN',
    label: 'Hindi (India)',
    nativeLabel: 'हिन्दी',
    speechRecognitionLang: 'hi-IN',
    alternateSpeechLang: 'en-IN',
    ttsLang: 'hi-IN',
    bilingualComprehensionHint:
      'Hindi coaching hint: Apne role, liye gaye decision, aur measurable result (jaise latency ya accuracy %) ko clearly batayein.',
    coachingPhrases: {
      opening: 'Pehle situation aur apni exact responsibility clear karein.',
      metricNudge: 'Ek concrete number zaroor jodein (before vs after impact).',
      wrapUp: 'Aakhir mein trade-off aur final result crisp rakhein.',
    },
  },
  {
    id: 'hinglish',
    label: 'Hinglish (Code-Mixed)',
    nativeLabel: 'Hinglish',
    speechRecognitionLang: 'en-IN',
    alternateSpeechLang: 'hi-IN',
    ttsLang: 'en-IN',
    bilingualComprehensionHint:
      'Hinglish coaching hint: Explain concepts comfortably in Hinglish, keeping technical terms and numbers in clear English.',
    coachingPhrases: {
      opening: 'Context short rakhein aur seedha batayein aapne kya build ya fix kiya.',
      metricNudge: 'Impact quantify karein: kitna time, cost, ya error rate kam hua?',
      wrapUp: 'Ek rejected alternative aur uska reason zaroor mention karein.',
    },
  },
  {
    id: 'ta-IN',
    label: 'Tamil (India)',
    nativeLabel: 'தமிழ்',
    speechRecognitionLang: 'ta-IN',
    alternateSpeechLang: 'en-IN',
    ttsLang: 'ta-IN',
    bilingualComprehensionHint:
      'Tamil coaching hint: Ungal personal responsibility, technical trade-off, matrum measurable result-ai thelivaga sollungal.',
    coachingPhrases: {
      opening: 'Mudhalil problem context matrum ungal pangu enna endru sollungal.',
      metricNudge: 'Oru concrete before-after metric (ms, %, users) serkkavum.',
      wrapUp: 'Mudivil verified outcome matrum maatra vazhiyai sollungal.',
    },
  },
  {
    id: 'te-IN',
    label: 'Telugu (India)',
    nativeLabel: 'తెలుగు',
    speechRecognitionLang: 'te-IN',
    alternateSpeechLang: 'en-IN',
    ttsLang: 'te-IN',
    bilingualComprehensionHint:
      'Telugu coaching hint: Mee personal action, teesukunna technical trade-off, mariyu measured result spastanga cheppandi.',
    coachingPhrases: {
      opening: 'Munduga problem scope mariyu mee responsibility cheppandi.',
      metricNudge: 'Before vs after metric okati tappakunda add cheyandi.',
      wrapUp: 'Chivarilo verified outcome mariyu trade-off summarize cheyandi.',
    },
  },
  {
    id: 'mr-IN',
    label: 'Marathi (India)',
    nativeLabel: 'मराठी',
    speechRecognitionLang: 'mr-IN',
    alternateSpeechLang: 'en-IN',
    ttsLang: 'mr-IN',
    bilingualComprehensionHint:
      'Marathi coaching hint: Tumchi swatahchi bhumika, ghetlela technical nirnay, ani mojtayenara parinam spastapane sanga.',
    coachingPhrases: {
      opening: 'Pratham samasya ani tumchi nischit jababdari sanga.',
      metricNudge: 'Ek concrete before-after aakda (latency, %, scale) joda.',
      wrapUp: 'Shevati nirnayacha trade-off ani verified parinam sanga.',
    },
  },
  {
    id: 'bn-IN',
    label: 'Bengali (India)',
    nativeLabel: 'বাংলা',
    speechRecognitionLang: 'bn-IN',
    alternateSpeechLang: 'en-IN',
    ttsLang: 'bn-IN',
    bilingualComprehensionHint:
      'Bengali coaching hint: Apnar nijer bhumika, technical trade-off ebong measurable result porishkar bhabe bolun.',
    coachingPhrases: {
      opening: 'Prothome problem context ebong apnar nijer dayitto bolun.',
      metricNudge: 'Ekti concrete before-after metric oboshshoi jog korun.',
      wrapUp: 'Sheshe verified outcome ebong bikalpo poth somporke bolun.',
    },
  },
  {
    id: 'kn-IN',
    label: 'Kannada (India)',
    nativeLabel: 'ಕನ್ನಡ',
    speechRecognitionLang: 'kn-IN',
    alternateSpeechLang: 'en-IN',
    ttsLang: 'kn-IN',
    bilingualComprehensionHint:
      'Kannada coaching hint: Nimma vaiyaktika javaabdaari, technical trade-off mattu measured result sphashtavaagi heli.',
    coachingPhrases: {
      opening: 'Modalu samasye mattu nimma nirdishta paatravannu vivarisi.',
      metricNudge: 'Ondu concrete before-after sankhye (ms, %, throughput) serisi.',
      wrapUp: 'Koneyalli verified phalitaamsha mattu trade-off tilisi.',
    },
  },
] as const;

export function getLocaleConfig(locale: PracticeLocale): LocaleCatalogEntry {
  return LOCALE_CATALOG.find((item) => item.id === locale) ?? LOCALE_CATALOG[0]!;
}

export function getSpeechRecognitionLang(
  locale: PracticeLocale,
  useAlternate = false
): string {
  const entry = getLocaleConfig(locale);
  if (useAlternate && entry.alternateSpeechLang) {
    return entry.alternateSpeechLang;
  }
  return entry.speechRecognitionLang;
}

export function getLocaleCoachingDisplay(
  locale: PracticeLocale,
  bilingualEvalMode: BilingualEvalMode
): {
  modeLabel: string;
  comprehensionHint: string | null;
  coachingNote: string;
} {
  const entry = getLocaleConfig(locale);
  if (bilingualEvalMode === 'strict-english') {
    return {
      modeLabel: 'Strict English Evaluation',
      comprehensionHint: null,
      coachingNote:
        'Strict English mode: keep technical phrasing, transitions, and quantified outcomes in formal English.',
    };
  }
  return {
    modeLabel: `Bilingual Coaching (${entry.label})`,
    comprehensionHint: entry.bilingualComprehensionHint,
    coachingNote: entry.coachingPhrases.metricNudge,
  };
}
