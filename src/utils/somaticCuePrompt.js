import { loadVocabularyCategory } from "../data/vocabularyLoader";

const CATEGORY_KEYS = ["ANATOMY", "SENSORY", "ACTIONS", "RESPONSE"];
let somaticVocabularyPoolPromise = null;

const FALLBACK_SUGGESTIONS = {
  fear: ["ลมหายใจหอบ", "ตัวสั่นระริก", "จังหวะชีพจรที่เต้นระรัวตรงซอกคอ"],
  anger: ["กระตุกเกร็ง", "จิกเกร็ง", "ร่างกายสั่นสะท้าน"],
  sadness: ["กลืนเข้าไปให้หมด", "หัวใจเต้นช้าลง", "ร่างกายสั่นสะท้าน"],
  shame: ["ลมหายใจที่ถูกกักขัง", "อะดรีนาลีนที่ฉีดพล่านจนมือสั่น", "กลืนเข้าไปให้หมด"],
  shock: ["เย็นเยือกจนสั่นสะท้าน", "ตัวสั่นระริก", "จังหวะชีพจรที่เต้นระรัวตรงซอกคอ"],
  desire: ["หายใจถี่", "จังหวะชีพจรที่เต้นระรัวตรงซอกคอ", "เหงื่อซึมไหล"],
};

export const SOMATIC_INTENT_DEFINITIONS = [
  {
    key: "fear",
    label: "Fear",
    prompt:
      "ประโยคนี้ยังบอกว่ากลัวตรงเกินไป ลองให้ร่างกายแสดงความกลัวแทนคำอธิบายตรงๆ",
    tellWords: ["กลัว", "หวาด", "หวาดกลัว", "หวั่น", "หวาดหวั่น", "กังวล", "ประหม่า", "afraid", "fear", "anxious", "nervous"],
    tags: ["breath", "pulse", "sweat", "tremble", "overwhelm", "shock", "physical"],
  },
  {
    key: "anger",
    label: "Anger",
    prompt:
      "ถ้าอยากให้ความโกรธแรงขึ้น ลองเปลี่ยนจากบอกตรงๆ ไปเป็นแรงตึง กล้ามเนื้อ หรือลมหายใจแทน",
    tellWords: ["โกรธ", "ฉุน", "เดือด", "เดือดดาล", "กรุ่น", "หงุดหงิด", "angry", "mad", "furious"],
    tags: ["grip", "pulse", "physical", "breath", "exertion", "tension"],
  },
  {
    key: "sadness",
    label: "Sadness",
    prompt:
      "ฉากนี้ยังเล่าว่าเศร้าตรงเกินไป ลองให้ความเศร้ารั่วผ่านการกลืน การหายใจ หรือแรงทรุดของร่างกาย",
    tellWords: ["เศร้า", "เสียใจ", "หดหู่", "สลด", "sad", "sorrow", "hurt"],
    tags: ["breath", "emotional", "aftermath", "physical", "collapse", "pulse"],
  },
  {
    key: "shame",
    label: "Shame",
    prompt:
      "ประโยคนี้ยังบอกความอายตรงเกินไป ลองให้มันออกผ่านการกลืน ลมหายใจ หรือการเกร็งของร่างกาย",
    tellWords: ["อาย", "ละอาย", "อับอาย", "เขิน", "shame", "ashamed", "embarrassed"],
    tags: ["breath", "physical", "pulse", "sweat", "tremble", "overwhelm"],
  },
  {
    key: "shock",
    label: "Shock",
    prompt:
      "ลองเปลี่ยนความตกใจจากคำอธิบายตรงๆ ไปเป็น freeze, ชีพจร หรือจังหวะลมหายใจที่ผิดไป",
    tellWords: ["ตกใจ", "อึ้ง", "ชะงัก", "สะดุ้ง", "shock", "shocked", "stunned"],
    tags: ["shock", "pulse", "breath", "tremble", "overwhelm", "physical"],
  },
  {
    key: "desire",
    label: "Desire",
    prompt:
      "ถ้าอยากให้แรงปรารถนาลื่นขึ้น ลองให้มันออกผ่านชีพจร ลมหายใจ หรือการตอบสนองทางกาย",
    tellWords: ["อยาก", "ปรารถนา", "กระหาย", "ต้องการ", "desire", "want", "crave", "yearn"],
    tags: ["arousal", "pulse", "breath", "physical", "reflex", "body_betrayal"],
  },
];

const SOMATIC_INTENT_KEYS = SOMATIC_INTENT_DEFINITIONS.map((intent) => intent.key);

export const SOMATIC_MARKER_WORDS = [
  "หายใจ",
  "ลมหายใจ",
  "ชีพจร",
  "หัวใจ",
  "เหงื่อ",
  "สั่น",
  "เกร็ง",
  "กระตุก",
  "กลืน",
  "ลำคอ",
  "ซอกคอ",
  "มือสั่น",
  "กำมือ",
  "ปลายนิ้ว",
  "แน่นอก",
  "ท้องไส้",
  "ไหล่เกร็ง",
  "ริมฝีปาก",
  "ชะงัก",
  "freeze",
  "pulse",
  "breath",
  "sweat",
  "trembl",
  "gulp",
  "throat",
  "heartbeat",
];

export const normalizeSomaticCueCustomSuggestions = (value = {}) =>
  SOMATIC_INTENT_KEYS.reduce((normalized, intentKey) => {
    const source = Array.isArray(value?.[intentKey]) ? value[intentKey] : [];
    const seen = new Set();

    normalized[intentKey] = source.reduce((list, entry) => {
      const word = String(entry || "").trim();
      if (!word) return list;
      const dedupeKey = word.toLowerCase();
      if (seen.has(dedupeKey)) return list;
      seen.add(dedupeKey);
      list.push(word);
      return list;
    }, []);

    return normalized;
  }, {});

const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildIntentPattern = (tellWords = []) => {
  const sorted = [...tellWords]
    .filter(Boolean)
    .map((word) => String(word).trim())
    .sort((a, b) => b.length - a.length);

  return new RegExp(sorted.map(escapeRegex).join("|"), "gi");
};

const INTENT_PATTERNS = new Map(
  SOMATIC_INTENT_DEFINITIONS.map((intent) => [
    intent.key,
    buildIntentPattern(intent.tellWords),
  ]),
);

const ALL_TELL_WORDS = SOMATIC_INTENT_DEFINITIONS.flatMap((intent) => intent.tellWords);

export const createSomaticTellPattern = () =>
  new RegExp(
    [...ALL_TELL_WORDS]
      .filter(Boolean)
      .map((word) => String(word).trim())
      .sort((a, b) => b.length - a.length)
      .map(escapeRegex)
      .join("|"),
    "gi",
  );

const collectIntentMatches = (text = "") => {
  const source = String(text || "");
  const matches = [];
  const seen = new Set();

  SOMATIC_INTENT_DEFINITIONS.forEach((intent) => {
    const pattern = INTENT_PATTERNS.get(intent.key);
    if (!pattern) return;

    for (const match of source.matchAll(pattern)) {
      const value = String(match[0] || "").trim();
      const index = Number(match.index || 0);
      if (!value) continue;

      const dedupeKey = `${index}:${value.toLowerCase()}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      matches.push({
        intentKey: intent.key,
        intentLabel: intent.label,
        word: value,
        index,
        length: value.length,
      });
    }
  });

  return matches.sort((left, right) => left.index - right.index);
};

const collectSomaticMarkers = (text = "") => {
  const source = String(text || "").toLowerCase();
  return SOMATIC_MARKER_WORDS.filter((marker) =>
    source.includes(String(marker).toLowerCase()),
  );
};

const getPrimaryIntentKey = (matches = []) => {
  const counts = matches.reduce((summary, match) => {
    summary[match.intentKey] = (summary[match.intentKey] || 0) + 1;
    return summary;
  }, {});

  return Object.entries(counts).sort((left, right) => right[1] - left[1])[0]?.[0] || null;
};

export const analyzeSomaticCueText = (text = "") => {
  const cleanText = String(text || "").trim();
  if (!cleanText) {
    return {
      text: "",
      matches: [],
      markers: [],
      hasPrompt: false,
      hasSomaticMarkers: false,
      primaryIntentKey: null,
      primaryIntent: null,
    };
  }

  const matches = collectIntentMatches(cleanText);
  const markers = collectSomaticMarkers(cleanText);
  const primaryIntentKey = getPrimaryIntentKey(matches);
  const primaryIntent =
    SOMATIC_INTENT_DEFINITIONS.find((intent) => intent.key === primaryIntentKey) ||
    null;

  return {
    text: cleanText,
    matches,
    markers,
    hasPrompt: matches.length > 0 && markers.length === 0,
    hasSomaticMarkers: markers.length > 0,
    primaryIntentKey,
    primaryIntent,
  };
};

const flattenVocabularyCategory = (categoryKey, categoryData = {}) =>
  Object.entries(categoryData || {}).flatMap(([subType, items]) =>
    (Array.isArray(items) ? items : []).map((item) => ({
      ...item,
      category: categoryKey,
      subType,
    })),
  );

export const loadSomaticCueSuggestions = async (
  intentKey,
  { limit = 5, customSuggestions = {} } = {},
) => {
  const intent = SOMATIC_INTENT_DEFINITIONS.find((entry) => entry.key === intentKey);
  if (!intent) return [];

  if (!somaticVocabularyPoolPromise) {
    somaticVocabularyPoolPromise = Promise.all(
      CATEGORY_KEYS.map(async (categoryKey) => ({
        categoryKey,
        data: await loadVocabularyCategory(categoryKey),
      })),
    ).then((categoryData) =>
      categoryData.flatMap(({ categoryKey, data }) =>
        flattenVocabularyCategory(categoryKey, data),
      ),
    );
  }

  const flattened = await somaticVocabularyPoolPromise;

  const ranked = flattened
    .map((item) => {
      const tags = Array.isArray(item.tags) ? item.tags : [];
      const tagMatches = tags.filter((tag) => intent.tags.includes(tag)).length;
      if (tagMatches === 0) return null;

      return {
        word: String(item.word || "").trim(),
        category: item.category,
        subType: item.subType,
        intensity: item.intensity || 0,
        tags,
        score: tagMatches * 4 + Math.max(0, 5 - Number(item.intensity || 0)),
      };
    })
    .filter((entry) => entry?.word)
    .sort((left, right) => right.score - left.score || left.intensity - right.intensity);

  const unique = [];
  const seen = new Set();
  const normalizedCustomSuggestions =
    normalizeSomaticCueCustomSuggestions(customSuggestions);

  normalizedCustomSuggestions[intentKey]?.forEach((word) => {
    const key = word.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    unique.push({
      word,
      category: "CUSTOM",
      subType: intentKey,
      intensity: 0,
      tags: intent.tags,
      score: 999,
    });
  });

  ranked.forEach((entry) => {
    const key = entry.word.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    unique.push(entry);
  });

  if (unique.length >= limit) return unique.slice(0, limit);

  const fallback = (FALLBACK_SUGGESTIONS[intentKey] || [])
    .filter(Boolean)
    .map((word) => ({
      word,
      category: "FALLBACK",
      subType: intentKey,
      intensity: 2,
      tags: intent.tags,
      score: 1,
    }))
    .filter((entry) => !seen.has(entry.word.toLowerCase()));

  return [...unique, ...fallback].slice(0, limit);
};
