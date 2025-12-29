/**
 * ╔═══════════════════════════════════════════════════════════════════════════╗
 * ║           RAVEN VOCABULARY DATA - THE ALCHEMIST'S LEXICON                 ║
 * ║                   Based on Crow Gem's Curriculum                          ║
 * ╚═══════════════════════════════════════════════════════════════════════════╝
 *
 * โครงสร้างนี้ออกแบบมาเพื่อรองรับ:
 * 1. Lazy Loading - โหลดเฉพาะหมวดที่ต้องการ
 * 2. Tone System - แยกระหว่าง Gold (สละสลวย) และ Iron (ดิบเถื่อน)
 * 3. Intensity Levels - ระดับความรุนแรง 1-5
 * 4. Auto-Tagging - แท็กอัตโนมัติสำหรับ AI/Search
 *
 * Usage:
 *   import { getCategory, searchVocab, getByIntensity } from './data/vocabularyData';
 *
 * @format
 */

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTS & ENUMS
// ═══════════════════════════════════════════════════════════════════════════

export const TONE_TYPES = {
  GOLD: "gold", // สละสลวย, โรแมนติก, สุภาพ
  IRON: "iron", // ดิบเถื่อน, รุนแรง, explicit
  NEUTRAL: "neutral", // ใช้ได้ทั้งสองแบบ
};

export const INTENSITY_LEVELS = {
  SUBTLE: 1, // แนบเนียน, ซ่อนเร้น
  MILD: 2, // อ่อนโยน
  MODERATE: 3, // ปานกลาง
  INTENSE: 4, // เข้มข้น
  EXTREME: 5, // รุนแรงสุด
};

// ═══════════════════════════════════════════════════════════════════════════
// CATEGORY DEFINITIONS (The Alchemist's Framework)
// ═══════════════════════════════════════════════════════════════════════════

export const CATEGORY_DEFINITIONS = {
  ANATOMY: {
    id: "anatomy",
    label: "สรีระ",
    icon: "🫀",
    description: "อวัยวะและส่วนต่างๆ ของร่างกาย",
    subTypes: ["general", "explicit", "symbolic"],
  },
  SENSORY: {
    id: "sensory",
    label: "ผัสสะ",
    icon: "👂",
    description: "เสียง กลิ่น สัมผัส รสชาติ",
    subTypes: ["sound", "scent", "texture", "taste"],
  },
  ACTIONS: {
    id: "actions",
    label: "การกระทำ",
    icon: "⚡",
    description: "การเคลื่อนไหว การกระทำทางกาย",
    subTypes: ["movement", "gentle", "aggressive", "erotic"],
  },
  DIALOGUE: {
    id: "dialogue",
    label: "บทสนทนา",
    icon: "💬",
    description: "คำพูด คำสั่ง เสียงคราง",
    subTypes: ["command", "pleading", "endearment", "dirty_talk"],
  },
  ATMOSPHERE: {
    id: "atmosphere",
    label: "บรรยากาศ",
    icon: "🌙",
    description: "แสง เงา อากาศ สถานที่",
    subTypes: ["light", "shadow", "weather", "mood", "setting"],
  },
  RESPONSE: {
    id: "response",
    label: "ปฏิกิริยา",
    icon: "💫",
    description: "อาการตอบสนองทางกายและใจ",
    subTypes: ["involuntary", "psychological", "aftermath"],
  },
  POWER_DYNAMICS: {
    id: "power_dynamics",
    label: "พลวัตอำนาจ",
    icon: "👑",
    description: "ความสัมพันธ์เชิงอำนาจระหว่างตัวละคร",
    subTypes: ["dominant", "submissive", "switch", "negotiation"],
  },
  KINKS: {
    id: "kinks",
    label: "รสนิยม",
    icon: "🔞",
    description: "ธีมเฉพาะทางและความปรารถนา",
    subTypes: [
      "bondage",
      "voyeurism",
      "cnc",
      "breeding",
      "exhibitionism",
      "masochism",
      "degradation",
      "corruption",
    ],
  },
  METAPHORS: {
    id: "metaphors",
    label: "อุปมา",
    icon: "🖋️",
    description: "การเปรียบเทียบที่ยกระดับอารมณ์",
    subTypes: ["metaphor", "imagery"],
  },
  TOOLS: {
    id: "tools",
    label: "เครื่องมือ",
    icon: "🛠️",
    description: "อุปกรณ์และวัตถุแห่งปรารถนา",
    subTypes: [
      "soft_bondage",
      "hard_bondage",
      "aid",
      "toy",
      "impact",
      "sensory_deprivation",
      "ownership",
      "setting_object",
    ],
  },
  EXTREME_DEGRADATION: {
    id: "extreme_degradation",
    label: "การลดทอน",
    icon: "⛓️",
    description: "การลดทอนคุณค่าขั้นสูงสุด (The Breaking Point)",
    subTypes: ["objectification", "animalization", "verbal_abuse"],
  },
  VISCERAL_CARNALITY: {
    id: "visceral_carnality",
    label: "ดิบเถื่อน",
    icon: "🔥",
    description: "ความดิบเถื่อนทางสรีระที่ทำลายความศักดิ์สิทธิ์",
    subTypes: ["sound", "penetration", "aftermath", "aggression"],
  },
  MIND_BREAK: {
    id: "mind_break",
    label: "จุดแตกหัก",
    icon: "🧠",
    description: "จุดแตกหักทางจิตวิญญาณ",
    subTypes: ["power_play", "body_betrayal", "corruption", "submission"],
  },
  BODY_TREASON: {
    id: "body_treason",
    label: "กายทรยศ",
    icon: "💔",
    description: "ความขัดแย้งระหว่างสำนึกและสัญชาตญาณ",
    subTypes: ["conflict", "betrayal", "paradox"],
  },
  SENSORY_OVERLOAD: {
    id: "sensory_overload",
    label: "ผัสสะล้น",
    icon: "🌊",
    description: "ประสาทสัมผัสถูกกระตุ้นจนรับไม่ไหว",
    subTypes: ["sound", "imagery", "texture", "taste"],
  },
  SACRED_PROFANITY: {
    id: "sacred_profanity",
    label: "แปดเปื้อน",
    icon: "🌑",
    description: "ความแปดเปื้อนที่ศักดิ์สิทธิ์ (Paradox)",
    subTypes: ["corruption", "imagery", "symbolic", "metaphor"],
  },
  UNVEILING: {
    id: "unveiling",
    label: "เปิดเปลือย",
    icon: "👗",
    description: "ศิลปะแห่งการถอดที่เย้ายวนกว่าความเปลือย",
    subTypes: ["sound", "texture", "command", "action"],
  },
  CHEMICAL_SIGNALS: {
    id: "chemical_signals",
    label: "สัญญาณเคมี",
    icon: "🧪",
    description: "ปฏิกิริยาทางชีวภาพที่ควบคุมไม่ได้",
    subTypes: ["scent", "involuntary", "physical"],
  },
  AFTERCARE: {
    id: "aftercare",
    label: "หลังพายุ",
    icon: "❤️",
    description: "พิธีกรรมแห่งการปลอบประโลมหลังความรุนแรง",
    subTypes: ["aftermath", "endearment", "mood", "command"],
  },
  TABOO_NUANCE: {
    id: "taboo_nuance",
    label: "ความบาป",
    icon: "🥀",
    description: "เฉดสีแห่งศีลธรรมที่พังทลายอย่างมีชั้นเชิง",
    subTypes: ["psychological", "metaphor", "taste", "teasing"],
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// VOCABULARY DATABASE (The Alchemist's Lexicon)
// ═══════════════════════════════════════════════════════════════════════════

export const VOCABULARY_DATABASE = {
  // ─────────────────────────────────────────────────────────────────────────
  // ANATOMY - สรีระ (Expanded from Crow Gem's Curriculum)
  // Sub-Types: general (ทั่วไป), explicit (ดิบตรง), symbolic (เปรียบเทียบ)
  // ─────────────────────────────────────────────────────────────────────────
  anatomy: {
    // === GENERAL: คำทั่วไป สุภาพ ใช้ได้กว้าง ===
    general: [
      {
        word: "ร่องรัก",
        tone: "gold",
        intensity: 2,
        tags: ["female", "sensual"],
      },
      {
        word: "แก่นกาย",
        tone: "gold",
        intensity: 2,
        tags: ["male", "sensual"],
      },
      { word: "ยอดอก", tone: "gold", intensity: 1, tags: ["nipple", "sfw"] },
      {
        word: "ทางรัก",
        tone: "gold",
        intensity: 2,
        tags: ["vagina", "internal"],
      },
      {
        word: "หน้าอก",
        tone: "neutral",
        intensity: 1,
        tags: ["chest", "neutral"],
      },
      {
        word: "ริมฝีปาก",
        tone: "neutral",
        intensity: 1,
        tags: ["lips", "neutral"],
      },
      {
        word: "ผิวเนียน",
        tone: "neutral",
        intensity: 1,
        tags: ["skin", "texture"],
      },
      {
        word: "กลีบปากบาง",
        tone: "neutral",
        intensity: 1,
        tags: ["face", "lips"],
      },
      {
        word: "ไรผมเปียกชื้น",
        tone: "neutral",
        intensity: 1,
        tags: ["hair", "sweat"],
      },
      {
        word: "ยอดอกแข็งชัน",
        tone: "neutral",
        intensity: 2,
        tags: ["nipple", "arousal"],
      },
      {
        word: "หน้าท้องแบนราบ",
        tone: "neutral",
        intensity: 1,
        tags: ["stomach", "body"],
      },
      {
        word: "บั้นท้ายกลมมน",
        tone: "gold",
        intensity: 2,
        tags: ["butt", "description"],
      },
      {
        word: "แก้มก้นนุ่ม",
        tone: "neutral",
        intensity: 2,
        tags: ["butt", "touch"],
      },
      {
        word: "ร่องก้น",
        tone: "neutral",
        intensity: 2,
        tags: ["butt", "anatomy"],
      },
      {
        word: "รูทวาร",
        tone: "neutral",
        intensity: 3,
        tags: ["anus", "anatomy"],
      },
      {
        word: "เส้นเลือดที่ปูดนูน",
        tone: "neutral",
        intensity: 3,
        tags: ["penis", "vein", "arousal"],
      },
      {
        word: "เพดานปาก",
        tone: "neutral",
        intensity: 2,
        tags: ["mouth", "oral"],
      },
      {
        word: "มดลูก",
        tone: "neutral",
        intensity: 4,
        tags: ["internal", "deep"],
      },
      {
        word: "โคนขาหนีบ",
        tone: "neutral",
        intensity: 2,
        tags: ["thigh", "sensitive"],
      },
      // === EXPANSION: Micro-Details (Close-up Impact) ===
      {
        word: "รูม่านตาที่หดเกร็ง",
        tone: "neutral",
        intensity: 2,
        tags: ["eye", "reaction", "shock"],
      },
      {
        word: "ไรขนที่ลุกชัน",
        tone: "neutral",
        intensity: 1,
        tags: ["skin", "goosebumps"],
      },
      {
        word: "กล้ามเนื้อหูรูด",
        tone: "neutral",
        intensity: 4,
        tags: ["anus", "internal", "penetration"],
      },
    ],

    // === EXPLICIT: ดิบ ตรง Iron Tone ===
    explicit: [
      {
        word: "หี",
        tone: "iron",
        intensity: 5,
        tags: ["female", "explicit", "raw"],
      },
      {
        word: "รูร่าน",
        tone: "iron",
        intensity: 5,
        tags: ["penetration", "degradation", "explicit"],
      },
      {
        word: "ควย",
        tone: "iron",
        intensity: 5,
        tags: ["male", "explicit", "raw"],
      },
      {
        word: "ท่อนเอ็นใหญ่โต",
        tone: "iron",
        intensity: 4,
        tags: ["male", "size", "explicit"],
      },
      {
        word: "ติ่งเสียว",
        tone: "iron",
        intensity: 4,
        tags: ["clitoris", "arousal"],
      },
      {
        word: "รูจีบ",
        tone: "iron",
        intensity: 4,
        tags: ["anus", "penetration", "explicit"],
      },
      {
        word: "หัวเห็ด",
        tone: "iron",
        intensity: 5,
        tags: ["male", "explicit"],
      },
      {
        word: "ร่องแฉะ",
        tone: "iron",
        intensity: 5,
        tags: ["female", "wet", "explicit"],
      },
      {
        word: "ปากมดลูก",
        tone: "iron",
        intensity: 5,
        tags: ["internal", "deep", "extreme"],
      },
      {
        word: "กลีบเนื้อบวมเป่ง",
        tone: "iron",
        intensity: 5,
        tags: ["female", "aroused", "explicit"],
      },
      {
        word: "น้ำเงี่ยน",
        tone: "iron",
        intensity: 5,
        tags: ["fluid", "explicit"],
      },
      {
        word: "หลืบเสียว",
        tone: "iron",
        intensity: 5,
        tags: ["female", "explicit"],
      },
      {
        word: "ผนังมดลูก",
        tone: "iron",
        intensity: 5,
        tags: ["female", "deep", "explicit"],
      },
      {
        word: "เต้าเงี่ยน",
        tone: "iron",
        intensity: 5,
        tags: ["chest", "explicit"],
      },
      {
        word: "หัวนม",
        tone: "iron",
        intensity: 4,
        tags: ["chest", "explicit"],
      },
      {
        word: "เต้าทรงโต",
        tone: "iron",
        intensity: 3,
        tags: ["breast", "size", "explicit"],
      },
      { word: "ตูด", tone: "iron", intensity: 4, tags: ["butt", "raw"] },
      {
        word: "ร่องที่เปียกแฉะ",
        tone: "iron",
        intensity: 4,
        tags: ["female", "fluid", "explicit"],
      },
      {
        word: "รูรัด",
        tone: "iron",
        intensity: 5,
        tags: ["clench", "penetration", "explicit"],
      },
      {
        word: "ลำควย",
        tone: "iron",
        intensity: 5,
        tags: ["male", "penis", "raw"],
      },
      {
        word: "พวงไข่",
        tone: "iron",
        intensity: 4,
        tags: ["testicles", "explicit"],
      },
      {
        word: "ติ่งเสียวสีสด",
        tone: "iron",
        intensity: 5,
        tags: ["clitoris", "arousal", "explicit"],
      },
      // === EXPANSION: Micro-Details (Explicit Close-up) ===
      {
        word: "ติ่งเนื้อที่บวมเป่ง",
        tone: "iron",
        intensity: 5,
        tags: ["clitoris", "arousal", "explicit"],
      },
      {
        word: "รอยแยกที่แฉะชื้น",
        tone: "iron",
        intensity: 4,
        tags: ["female", "wet", "explicit"],
      },
    ],

    // === SYMBOLIC: เปรียบเทียบ บทกวี Gold Tone ===
    symbolic: [
      {
        word: "กลีบเนื้อนุ่ม",
        tone: "gold",
        intensity: 2,
        tags: ["female", "description"],
      },
      {
        word: "เม็ดทับทิม",
        tone: "gold",
        intensity: 2,
        tags: ["nipple", "poetic"],
      },
      {
        word: "พวงสวรรค์",
        tone: "gold",
        intensity: 3,
        tags: ["testicles", "erotic"],
      },
      {
        word: "นวลนาง",
        tone: "gold",
        intensity: 1,
        tags: ["body", "female", "poetic"],
      },
      {
        word: "จุดตาย",
        tone: "gold",
        intensity: 3,
        tags: ["sensitive_spot", "arousal"],
      },
      {
        word: "กลีบเนื้อ",
        tone: "gold",
        intensity: 3,
        tags: ["female", "metaphor"],
      },
      { word: "ลำรัก", tone: "gold", intensity: 3, tags: ["male", "metaphor"] },
      {
        word: "ช่องทางนุ่ม",
        tone: "gold",
        intensity: 3,
        tags: ["female", "metaphor"],
      },
      {
        word: "ความเป็นสาว",
        tone: "gold",
        intensity: 2,
        tags: ["female", "virginity"],
      },
      {
        word: "ถ้ำลึกลับ",
        tone: "gold",
        intensity: 3,
        tags: ["female", "metaphor"],
      },
      {
        word: "น้ำหวาน",
        tone: "gold",
        intensity: 3,
        tags: ["fluid", "metaphor"],
      },
      {
        word: "เกสร",
        tone: "gold",
        intensity: 2,
        tags: ["female", "metaphor", "flower"],
      },
      { word: "กายสาว", tone: "gold", intensity: 2, tags: ["body", "female"] },
      {
        word: "บัวงาม",
        tone: "gold",
        intensity: 2,
        tags: ["female", "metaphor", "flower"],
      },
      {
        word: "ริมฝีปากฉ่ำวาว",
        tone: "gold",
        intensity: 1,
        tags: ["face", "lips", "allure"],
      },
      {
        word: "ซอกคอหอมกรุ่น",
        tone: "gold",
        intensity: 1,
        tags: ["neck", "scent", "sensual"],
      },
      {
        word: "ยอดปทุมถัน",
        tone: "gold",
        intensity: 2,
        tags: ["nipple", "female", "poetic"],
      },
      {
        word: "เอวคอดกิ่ว",
        tone: "gold",
        intensity: 1,
        tags: ["waist", "female"],
      },
      {
        word: "ผนังเนื้อนุ่ม",
        tone: "gold",
        intensity: 3,
        tags: ["internal", "penetration"],
      },
      {
        word: "ท่อนเนื้อร้อน",
        tone: "gold",
        intensity: 3,
        tags: ["male", "penis", "sensual"],
      },
      {
        word: "เรียวลิ้น",
        tone: "gold",
        intensity: 2,
        tags: ["tongue", "kiss"],
      },
      // === EXPANSION: Micro-Details (Symbolic) ===
      {
        word: "เส้นเลือดที่เต้นตุบ",
        tone: "gold",
        intensity: 3,
        tags: ["vein", "arousal", "neck"],
      },
      {
        word: "ปมประสาทที่ถูกขยี้",
        tone: "iron",
        intensity: 4,
        tags: ["nerve", "sensation", "overload"],
      },
      {
        word: "หยาดน้ำใสที่ปลายยอด",
        tone: "gold",
        intensity: 3,
        tags: ["pre_cum", "male", "sensual"],
      },
    ],

    // === LEGACY: Gold/Iron for backward compatibility ===
    gold: [
      { word: "กลีบเนื้อ", intensity: 3, tags: ["female", "metaphor"] },
      { word: "ลำรัก", intensity: 3, tags: ["male", "metaphor"] },
      { word: "ช่องทางนุ่ม", intensity: 3, tags: ["female", "metaphor"] },
      { word: "ยอดอก", intensity: 2, tags: ["chest", "female"] },
      { word: "ความเป็นสาว", intensity: 2, tags: ["female", "virginity"] },
      { word: "ถ้ำลึกลับ", intensity: 3, tags: ["female", "metaphor"] },
      { word: "น้ำหวาน", intensity: 3, tags: ["fluid", "metaphor"] },
      { word: "เกสร", intensity: 2, tags: ["female", "metaphor", "flower"] },
      { word: "กายสาว", intensity: 2, tags: ["body", "female"] },
      { word: "บัวงาม", intensity: 2, tags: ["female", "metaphor", "flower"] },
      { word: "หน้าอก", intensity: 1, tags: ["chest", "neutral"] },
      { word: "ริมฝีปาก", intensity: 1, tags: ["lips", "neutral"] },
      { word: "ผิวเนียน", intensity: 1, tags: ["skin", "texture"] },
      { word: "ร่องรัก", intensity: 2, tags: ["female", "sensual"] },
      { word: "แก่นกาย", intensity: 2, tags: ["male", "sensual"] },
      { word: "ทางรัก", intensity: 2, tags: ["vagina", "internal"] },
      { word: "เม็ดทับทิม", intensity: 2, tags: ["nipple", "poetic"] },
      { word: "พวงสวรรค์", intensity: 3, tags: ["testicles", "erotic"] },
      { word: "นวลนาง", intensity: 1, tags: ["body", "female", "poetic"] },
      { word: "จุดตาย", intensity: 3, tags: ["sensitive_spot", "arousal"] },
    ],
    iron: [
      {
        word: "รูร่าน",
        intensity: 5,
        tags: ["female", "explicit", "degradation"],
      },
      { word: "หี", intensity: 5, tags: ["female", "explicit", "vulgar"] },
      { word: "ควย", intensity: 5, tags: ["male", "explicit", "vulgar"] },
      { word: "หัวเห็ด", intensity: 5, tags: ["male", "explicit"] },
      { word: "ร่องแฉะ", intensity: 5, tags: ["female", "wet", "explicit"] },
      { word: "ปากมดลูก", intensity: 5, tags: ["female", "deep", "explicit"] },
      {
        word: "กลีบเนื้อบวมเป่ง",
        intensity: 5,
        tags: ["female", "aroused", "explicit"],
      },
      { word: "น้ำเงี่ยน", intensity: 5, tags: ["fluid", "explicit"] },
      { word: "หลืบเสียว", intensity: 5, tags: ["female", "explicit"] },
      { word: "ผนังมดลูก", intensity: 5, tags: ["female", "deep", "explicit"] },
      { word: "เต้าเงี่ยน", intensity: 5, tags: ["chest", "explicit"] },
      { word: "หัวนม", intensity: 4, tags: ["chest", "explicit"] },
      {
        word: "ท่อนเอ็นใหญ่โต",
        intensity: 4,
        tags: ["male", "size", "explicit"],
      },
      { word: "ติ่งเสียว", intensity: 4, tags: ["clitoris", "arousal"] },
      {
        word: "รูจีบ",
        intensity: 4,
        tags: ["anus", "penetration", "explicit"],
      },
      { word: "เต้าทรงโต", intensity: 3, tags: ["breast", "size", "explicit"] },
      { word: "ตูด", intensity: 4, tags: ["butt", "raw"] },
      {
        word: "รูรัด",
        intensity: 5,
        tags: ["clench", "penetration", "explicit"],
      },
      { word: "ลำควย", intensity: 5, tags: ["male", "penis", "raw"] },
      { word: "พวงไข่", intensity: 4, tags: ["testicles", "explicit"] },
      {
        word: "ติ่งเสียวสีสด",
        intensity: 5,
        tags: ["clitoris", "arousal", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // SENSORY - ผัสสะ (เสียง กลิ่น สัมผัส)
  // ─────────────────────────────────────────────────────────────────────────
  sensory: {
    sound: [
      {
        word: "เสียงเฉอะแฉะ",
        tone: "iron",
        intensity: 4,
        tags: ["wet", "explicit"],
      },
      {
        word: "เสียงเนื้อกระทบกัน",
        tone: "iron",
        intensity: 5,
        tags: ["slapping", "explicit"],
      },
      {
        word: "ลมหายใจหอบ",
        tone: "neutral",
        intensity: 3,
        tags: ["breath", "arousal"],
      },
      {
        word: "เสียงครางแผ่ว",
        tone: "gold",
        intensity: 2,
        tags: ["moan", "subtle"],
      },
      {
        word: "เสียงหอบหายใจ",
        tone: "neutral",
        intensity: 3,
        tags: ["breath"],
      },
      {
        word: "เสียงกระซิบข้างหู",
        tone: "gold",
        intensity: 2,
        tags: ["whisper", "intimate"],
      },
      {
        word: "เสียงสะท้อนจากผนังกระเบื้อง",
        tone: "neutral",
        intensity: 3,
        tags: ["echo", "bathroom"],
      },
      {
        word: "เสียงโหยหวน",
        tone: "iron",
        intensity: 4,
        tags: ["scream", "intense"],
      },
      {
        word: "เสียงร้องครวญคราง",
        tone: "iron",
        intensity: 5,
        tags: ["moan", "explicit"],
      },
      {
        word: "เสียงลมหายใจสั่นเครือ",
        tone: "gold",
        intensity: 3,
        tags: ["breath", "emotional"],
      },
      // === NEW: From Crow Gem's Curriculum ===
      {
        word: "เสียงแจ๊ะ",
        tone: "iron",
        intensity: 5,
        tags: ["wet", "fluid", "explicit"],
      },
      {
        word: "ตับ! ตับ! ตับ!",
        tone: "iron",
        intensity: 5,
        tags: ["heavy_impact", "rhythm", "explicit"],
      },
      {
        word: "เสียงหอบพร่า",
        tone: "gold",
        intensity: 2,
        tags: ["breath", "arousal"],
      },
      {
        word: "เสียงสะอื้นที่ขาดช่วง",
        tone: "gold",
        intensity: 3,
        tags: ["response", "emotional"],
      },
      {
        word: "เสียงลมหายใจที่ถูกกักขัง",
        tone: "gold",
        intensity: 2,
        tags: ["tension", "breath"],
      },
    ],
    scent: [
      {
        word: "กลิ่นมัสก์",
        tone: "neutral",
        intensity: 3,
        tags: ["musk", "arousal"],
      },
      {
        word: "กลิ่นคาวเลือด",
        tone: "iron",
        intensity: 5,
        tags: ["blood", "dark"],
      },
      {
        word: "กลิ่นน้ำหอมราคาถูก",
        tone: "neutral",
        intensity: 2,
        tags: ["perfume", "setting"],
      },
      {
        word: "กลิ่นบุหรี่จางๆ",
        tone: "neutral",
        intensity: 2,
        tags: ["smoke", "setting"],
      },
      {
        word: "กลิ่นเหงื่อผสมน้ำหอม",
        tone: "neutral",
        intensity: 3,
        tags: ["sweat", "mix"],
      },
      {
        word: "กลิ่นคาวคลุ้งของความต้องการ",
        tone: "iron",
        intensity: 4,
        tags: ["arousal", "explicit"],
      },
      {
        word: "กลิ่นหอมอ่อนจากผม",
        tone: "gold",
        intensity: 1,
        tags: ["hair", "gentle"],
      },
      {
        word: "กลิ่นดอกไม้ป่า",
        tone: "gold",
        intensity: 1,
        tags: ["flower", "setting"],
      },
      {
        word: "กลิ่นฟีโรโมน",
        tone: "neutral",
        intensity: 3,
        tags: ["pheromone", "science"],
      },
      // === NEW: From Crow Gem's Curriculum ===
      {
        word: "กลิ่นมัสก์จางๆ",
        tone: "gold",
        intensity: 2,
        tags: ["scent", "allure"],
      },
      {
        word: "กลิ่นคาวน้ำรัก",
        tone: "iron",
        intensity: 4,
        tags: ["fluid", "scent", "explicit"],
      },
      {
        word: "กลิ่นเหงื่อกาฬ",
        tone: "iron",
        intensity: 3,
        tags: ["scent", "heat", "raw"],
      },
      {
        word: "กลิ่นเหล็กจางๆ (เลือด)",
        tone: "iron",
        intensity: 4,
        tags: ["pain", "scent", "dark"],
      },
      // === EXPANSION: Visceral Scent ===
      {
        word: "กลิ่นคาวคลุ้งเหมือนสัตว์ป่า",
        tone: "iron",
        intensity: 5,
        tags: ["scent", "raw", "animalistic"],
      },
      {
        word: "กลิ่นแป้งเด็กที่ถูกทำลาย",
        tone: "gold",
        intensity: 4,
        tags: ["scent", "contrast", "corruption"],
      },
    ],

    // === TASTE: รสชาติ (Expansion Pack) ===
    taste: [
      {
        word: "รสฝาดของคราบเหงื่อ",
        tone: "iron",
        intensity: 3,
        tags: ["taste", "visceral", "skin"],
      },
      {
        word: "ความหวานที่ปนความคาว",
        tone: "gold",
        intensity: 3,
        tags: ["taste", "fluid", "erotic"],
      },
      {
        word: "รสโลหะจางๆ",
        tone: "iron",
        intensity: 4,
        tags: ["taste", "blood", "pain"],
      },
    ],
    texture: [
      {
        word: "ผิวเรียบลื่น",
        tone: "gold",
        intensity: 1,
        tags: ["smooth", "skin"],
      },
      {
        word: "เนื้อนุ่มหยุ่น",
        tone: "gold",
        intensity: 2,
        tags: ["soft", "flesh"],
      },
      {
        word: "ผิวหยาบกร้าน",
        tone: "neutral",
        intensity: 2,
        tags: ["rough", "skin"],
      },
      { word: "เปียกชุ่ม", tone: "neutral", intensity: 3, tags: ["wet"] },
      {
        word: "หนืดข้น",
        tone: "iron",
        intensity: 4,
        tags: ["viscous", "fluid"],
      },
      {
        word: "ใสแจ๋ว",
        tone: "neutral",
        intensity: 2,
        tags: ["clear", "fluid"],
      },
      {
        word: "อุ่นจัด",
        tone: "neutral",
        intensity: 3,
        tags: ["warm", "temperature"],
      },
      {
        word: "เย็นเฉียบ",
        tone: "neutral",
        intensity: 2,
        tags: ["cold", "temperature"],
      },
      {
        word: "แข็งขืน",
        tone: "iron",
        intensity: 4,
        tags: ["hard", "arousal"],
      },
      // === NEW: From Crow Gem's Curriculum ===
      {
        word: "ความหนืดข้น",
        tone: "neutral",
        intensity: 3,
        tags: ["fluid", "touch"],
      },
      {
        word: "ร้อนผ่าวเหมือนไฟลวก",
        tone: "gold",
        intensity: 2,
        tags: ["temperature", "sensual"],
      },
      {
        word: "เย็นเฉียบจากแผ่นกระเบื้อง",
        tone: "neutral",
        intensity: 2,
        tags: ["temperature", "setting"],
      },
      {
        word: "ความเหนียวเหนอะหนะ",
        tone: "iron",
        intensity: 3,
        tags: ["fluid", "aftermath"],
      },
      {
        word: "สัมผัสหนึบหนับ",
        tone: "iron",
        intensity: 4,
        tags: ["fluid", "wet"],
      },
      // === EXPANSION: Temperature Extremes ===
      {
        word: "ร้อนระอุเหมือนลาวา",
        tone: "gold",
        intensity: 3,
        tags: ["temperature", "internal"],
      },
      {
        word: "เย็นเยือกจนสั่นสะท้าน",
        tone: "neutral",
        intensity: 2,
        tags: ["temperature", "contrast"],
      },
      {
        word: "ความเหนียวหนึบที่น่ารำคาญ",
        tone: "iron",
        intensity: 3,
        tags: ["fluid", "aftermath"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // ACTIONS - การกระทำ (Expanded from Crow Gem's Curriculum)
  // Sub-Types: gentle (อ่อนโยน), aggressive (รุนแรง), erotic (เร้าอารมณ์)
  // ─────────────────────────────────────────────────────────────────────────
  actions: {
    // === GENTLE: นุ่มนวล โรแมนติก ===
    gentle: [
      {
        word: "โลมเลีย",
        tone: "gold",
        intensity: 2,
        tags: ["tongue", "foreplay"],
      },
      {
        word: "ขบเม้ม",
        tone: "neutral",
        intensity: 2,
        tags: ["bite", "teasing"],
      },
      {
        word: "สอดแทรก",
        tone: "gold",
        intensity: 2,
        tags: ["penetration", "sensual"],
      },
      {
        word: "นวดเฟ้น",
        tone: "gold",
        intensity: 2,
        tags: ["touch", "breast"],
      },
      {
        word: "เล้าโลม",
        tone: "gold",
        intensity: 1,
        tags: ["foreplay", "sfw"],
      },
      {
        word: "สอดใส่",
        tone: "gold",
        intensity: 3,
        tags: ["penetration", "gentle"],
      },
      {
        word: "โอบกอด",
        tone: "gold",
        intensity: 1,
        tags: ["embrace", "gentle"],
      },
      {
        word: "จุมพิต",
        tone: "gold",
        intensity: 2,
        tags: ["kiss", "romantic"],
      },
      {
        word: "คลอเคลีย",
        tone: "gold",
        intensity: 2,
        tags: ["caress", "gentle"],
      },
      {
        word: "ประทับจูบ",
        tone: "gold",
        intensity: 2,
        tags: ["kiss", "romantic"],
      },
      {
        word: "สัมผัสแผ่ว",
        tone: "gold",
        intensity: 1,
        tags: ["touch", "gentle"],
      },
      {
        word: "ลูบไล้",
        tone: "gold",
        intensity: 2,
        tags: ["stroke", "gentle"],
      },
    ],

    // === AGGRESSIVE: รุนแรง ดิบเถื่อน ===
    aggressive: [
      {
        word: "กระแทกกระทั้น",
        tone: "iron",
        intensity: 5,
        tags: ["penetration", "power", "explicit"],
      },
      {
        word: "จิกทึ้ง",
        tone: "iron",
        intensity: 4,
        tags: ["pain", "arousal", "raw"],
      },
      {
        word: "ตอกอัด",
        tone: "iron",
        intensity: 5,
        tags: ["penetration", "heavy", "explicit"],
      },
      { word: "บดขยี้", tone: "iron", intensity: 4, tags: ["impact", "heavy"] },
      {
        word: "กระชากผม",
        tone: "iron",
        intensity: 4,
        tags: ["dominance", "pain"],
      },
      {
        word: "ฟาดฝ่ามือ",
        tone: "iron",
        intensity: 4,
        tags: ["spanking", "pain", "bdsm"],
      },
      {
        word: "กระทุ้งจุดตาย",
        tone: "iron",
        intensity: 5,
        tags: ["penetration", "deep", "explicit"],
      },
      {
        word: "กระทุ้ง",
        tone: "iron",
        intensity: 5,
        tags: ["thrust", "aggressive"],
      },
      { word: "จิกเกร็ง", tone: "iron", intensity: 4, tags: ["grip", "nails"] },
      {
        word: "รัดคอ",
        tone: "iron",
        intensity: 5,
        tags: ["choke", "bdsm", "dark"],
      },
      {
        word: "กระแทกสวน",
        tone: "iron",
        intensity: 5,
        tags: ["thrust", "aggressive"],
      },
      {
        word: "ฝังเขี้ยว",
        tone: "iron",
        intensity: 5,
        tags: ["bite", "aggressive"],
      },
      {
        word: "แหกขา",
        tone: "iron",
        intensity: 5,
        tags: ["spread", "explicit"],
      },
    ],

    // === EROTIC: เร้าอารมณ์ กึ่งดิบกึ่งสละสลวย ===
    erotic: [
      {
        word: "ร่อนเอวสวน",
        tone: "gold",
        intensity: 3,
        tags: ["movement", "active"],
      },
      {
        word: "สาวรูด",
        tone: "iron",
        intensity: 4,
        tags: ["handjob", "explicit"],
      },
      {
        word: "รัวจังหวะ",
        tone: "neutral",
        intensity: 4,
        tags: ["speed", "climax"],
      },
      {
        word: "รุกราน",
        tone: "gold",
        intensity: 3,
        tags: ["advance", "metaphor"],
      },
      {
        word: "แทรกซึม",
        tone: "gold",
        intensity: 3,
        tags: ["penetration", "metaphor"],
      },
      {
        word: "ร่ายมนตร์",
        tone: "gold",
        intensity: 2,
        tags: ["seduce", "metaphor"],
      },
      {
        word: "เคล้าคลอ",
        tone: "gold",
        intensity: 2,
        tags: ["entwine", "romantic"],
      },
      {
        word: "ขยี้เม็ดเสียว",
        tone: "iron",
        intensity: 5,
        tags: ["clit", "explicit"],
      },
      {
        word: "บี้ติ่งเสียว",
        tone: "iron",
        intensity: 5,
        tags: ["clit", "explicit", "rough"],
      },
    ],

    // === LEGACY: Gold/Iron for backward compatibility ===
    gold: [
      { word: "สอดใส่", intensity: 3, tags: ["penetration", "gentle"] },
      { word: "รุกราน", intensity: 3, tags: ["advance", "metaphor"] },
      { word: "โอบกอด", intensity: 1, tags: ["embrace", "gentle"] },
      { word: "จุมพิต", intensity: 2, tags: ["kiss", "romantic"] },
      { word: "คลอเคลีย", intensity: 2, tags: ["caress", "gentle"] },
      { word: "แทรกซึม", intensity: 3, tags: ["penetration", "metaphor"] },
      { word: "ร่ายมนตร์", intensity: 2, tags: ["seduce", "metaphor"] },
      { word: "ประทับจูบ", intensity: 2, tags: ["kiss", "romantic"] },
      { word: "สัมผัสแผ่ว", intensity: 1, tags: ["touch", "gentle"] },
      { word: "กระซิบแผ่ว", intensity: 1, tags: ["whisper", "intimate"] },
      { word: "ลูบไล้", intensity: 2, tags: ["stroke", "gentle"] },
      { word: "เคล้าคลอ", intensity: 2, tags: ["entwine", "romantic"] },
      { word: "โลมเลีย", intensity: 2, tags: ["tongue", "foreplay"] },
      { word: "นวดเฟ้น", intensity: 2, tags: ["touch", "breast"] },
      { word: "เล้าโลม", intensity: 1, tags: ["foreplay", "sfw"] },
      { word: "ร่อนเอวสวน", intensity: 3, tags: ["movement", "active"] },
    ],
    iron: [
      { word: "ตอกอัด", intensity: 5, tags: ["thrust", "aggressive"] },
      { word: "กระทุ้ง", intensity: 5, tags: ["thrust", "aggressive"] },
      { word: "บดขยี้", intensity: 5, tags: ["grind", "aggressive"] },
      { word: "จิกเกร็ง", intensity: 4, tags: ["grip", "nails"] },
      { word: "รัดคอ", intensity: 5, tags: ["choke", "bdsm", "dark"] },
      { word: "กระแทกสวน", intensity: 5, tags: ["thrust", "aggressive"] },
      { word: "ขยี้เม็ดเสียว", intensity: 5, tags: ["clit", "explicit"] },
      { word: "กระชากผม", intensity: 4, tags: ["hair", "rough"] },
      { word: "ฝังเขี้ยว", intensity: 5, tags: ["bite", "aggressive"] },
      {
        word: "บี้ติ่งเสียว",
        intensity: 5,
        tags: ["clit", "explicit", "rough"],
      },
      { word: "แหกขา", intensity: 5, tags: ["spread", "explicit"] },
      { word: "ยึดแขน", intensity: 4, tags: ["restrain", "bdsm"] },
      {
        word: "กระแทกกระทั้น",
        intensity: 5,
        tags: ["penetration", "power", "explicit"],
      },
      { word: "จิกทึ้ง", intensity: 4, tags: ["pain", "arousal", "raw"] },
      { word: "ฟาดฝ่ามือ", intensity: 4, tags: ["spanking", "pain", "bdsm"] },
      {
        word: "กระทุ้งจุดตาย",
        intensity: 5,
        tags: ["penetration", "deep", "explicit"],
      },
      { word: "สาวรูด", intensity: 4, tags: ["handjob", "explicit"] },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // DIALOGUE - บทสนทนา (Expanded from Crow Gem's Curriculum)
  // Sub-Types: endearment (คำชม/เสน่หา), command (คำสั่ง), pleading (อ้อนวอน), dirty_talk (หยาบโลน)
  // ─────────────────────────────────────────────────────────────────────────
  dialogue: {
    // === ENDEARMENT: คำชม คำเสน่หา ===
    endearment: [
      {
        word: "เด็กดี",
        tone: "gold",
        intensity: 1,
        tags: ["praise", "soft_dom"],
      },
      {
        word: "คนสวยของผม",
        tone: "gold",
        intensity: 1,
        tags: ["praise", "romance"],
      },
      {
        word: "รักคุณ",
        tone: "gold",
        intensity: 1,
        tags: ["love", "endearment"],
      },
      { word: "ยอดรัก", tone: "gold", intensity: 1, tags: ["endearment"] },
      {
        word: "คนดีของผม",
        tone: "gold",
        intensity: 1,
        tags: ["endearment", "possessive"],
      },
      { word: "งดงาม", tone: "gold", intensity: 1, tags: ["compliment"] },
      { word: "ขอบคุณนะ", tone: "gold", intensity: 1, tags: ["gratitude"] },
    ],

    // === COMMAND: คำสั่ง ===
    command: [
      {
        word: "มองหน้าฉัน",
        tone: "gold",
        intensity: 2,
        tags: ["eye_contact", "authority"],
      },
      {
        word: "เป็นของฉันซะ",
        tone: "gold",
        intensity: 3,
        tags: ["ownership", "romance"],
      },
      {
        word: "อ้าปากกว้างๆ",
        tone: "iron",
        intensity: 4,
        tags: ["oral", "explicit", "instruction"],
      },
      {
        word: "กลืนเข้าไปให้หมด",
        tone: "iron",
        intensity: 5,
        tags: ["oral", "fluid", "explicit"],
      },
      {
        word: "อ้าปาก",
        tone: "iron",
        intensity: 4,
        tags: ["order", "dominant"],
      },
      {
        word: "หมอบลง",
        tone: "iron",
        intensity: 5,
        tags: ["order", "dominant", "bdsm"],
      },
      {
        word: "นิ่งๆ",
        tone: "iron",
        intensity: 3,
        tags: ["order", "restraint"],
      },
      {
        word: "อยู่นิ่งๆ",
        tone: "neutral",
        intensity: 2,
        tags: ["order", "restraint"],
      },
      {
        word: "เชื่อฟัง",
        tone: "iron",
        intensity: 4,
        tags: ["order", "obedience"],
      },
    ],

    // === PLEADING: อ้อนวอน ครางขอ ===
    pleading: [
      {
        word: "ได้โปรด...",
        tone: "gold",
        intensity: 2,
        tags: ["submission", "begging"],
      },
      {
        word: "ไม่ไหวแล้ว...",
        tone: "neutral",
        intensity: 3,
        tags: ["arousal", "climax"],
      },
      {
        word: "ลึกอีก...",
        tone: "iron",
        intensity: 4,
        tags: ["penetration", "explicit"],
      },
      {
        word: "อย่าหยุดนะ",
        tone: "neutral",
        intensity: 3,
        tags: ["active", "rhythm"],
      },
      {
        word: "ยอมแล้ว",
        tone: "neutral",
        intensity: 4,
        tags: ["surrender", "vulnerable"],
      },
      {
        word: "อีกสักหน่อย",
        tone: "neutral",
        intensity: 3,
        tags: ["beg", "more"],
      },
      { word: "หยุดนะ", tone: "neutral", intensity: 3, tags: ["stop", "safe"] },
      {
        word: "ต่อไป",
        tone: "neutral",
        intensity: 3,
        tags: ["continue", "eager"],
      },
      {
        word: "เบาๆ หน่อย",
        tone: "gold",
        intensity: 2,
        tags: ["gentle", "request"],
      },
    ],

    // === DIRTY_TALK: หยาบโลน ลามก ===
    dirty_talk: [
      {
        word: "ร่าน",
        tone: "iron",
        intensity: 5,
        tags: ["degradation", "explicit", "insult"],
      },
      {
        word: "แม่วัวติดสัด",
        tone: "iron",
        intensity: 5,
        tags: ["degradation", "animalistic", "explicit"],
      },
      {
        word: "เงี่ยนขนาดนั้นเลยเหรอ?",
        tone: "iron",
        intensity: 4,
        tags: ["teasing", "explicit"],
      },
      {
        word: "ที่ระบายความเงี่ยน",
        tone: "iron",
        intensity: 5,
        tags: ["degradation", "objectification"],
      },
      {
        word: "ชอบใช่ไหมล่ะ?",
        tone: "gold",
        intensity: 2,
        tags: ["teasing", "psychological"],
      },
      {
        word: "อีร่าน",
        tone: "iron",
        intensity: 5,
        tags: ["slut", "degradation", "vulgar"],
      },
      {
        word: "อมซะ",
        tone: "iron",
        intensity: 5,
        tags: ["command", "oral", "vulgar"],
      },
      {
        word: "ชอบไหม",
        tone: "iron",
        intensity: 3,
        tags: ["taunt", "question"],
      },
      {
        word: "แตกใส่หน้า",
        tone: "iron",
        intensity: 5,
        tags: ["facial", "explicit", "vulgar"],
      },
      {
        word: "เป็นหมาของกู",
        tone: "iron",
        intensity: 5,
        tags: ["degradation", "pet", "vulgar"],
      },
      {
        word: "เลียให้สะอาด",
        tone: "iron",
        intensity: 5,
        tags: ["command", "degradation"],
      },
      {
        word: "อยากโดนอีกเหรอ",
        tone: "iron",
        intensity: 4,
        tags: ["taunt", "consent_play"],
      },
      {
        word: "ร้องออกมาดังๆ",
        tone: "iron",
        intensity: 4,
        tags: ["command", "moan"],
      },
    ],

    // === BRIDGES: Internal Monologue (Crow's Special) ===
    bridges: [
      {
        word: "ในวินาทีนั้น... ศีลธรรมก็ไม่มีความหมาย",
        tone: "gold",
        intensity: 3,
        tags: ["internal", "moral_break", "bridge"],
      },
      {
        word: "ร่างกายแม่งเลือกเอง... โดยไม่ถามสมองสักคำ",
        tone: "iron",
        intensity: 4,
        tags: ["internal", "body_betrayal", "bridge"],
      },
      {
        word: "ยอมแล้ว... จะทำอะไรก็เชิญ",
        tone: "neutral",
        intensity: 4,
        tags: ["internal", "surrender", "bridge"],
      },
      {
        word: "มันผิด... แต่ร่างกายไม่ได้คิดอย่างนั้น",
        tone: "gold",
        intensity: 3,
        tags: ["internal", "conflict", "bridge"],
      },
      {
        word: "ความละอายหายไป... เหลือแต่ความต้องการ",
        tone: "iron",
        intensity: 4,
        tags: ["internal", "shame", "bridge"],
      },
    ],

    // === LEGACY: Gold/Iron for backward compatibility ===
    gold: [
      { word: "รักคุณ", intensity: 1, tags: ["love", "endearment"] },
      { word: "เป็นของฉัน", intensity: 2, tags: ["possessive", "romantic"] },
      { word: "งดงาม", intensity: 1, tags: ["compliment"] },
      { word: "ปรารถนา", intensity: 2, tags: ["desire", "romantic"] },
      { word: "ยอดรัก", intensity: 1, tags: ["endearment"] },
      { word: "ร่วมเป็นหนึ่งเดียว", intensity: 2, tags: ["unity", "romantic"] },
      { word: "คนดีของผม", intensity: 1, tags: ["endearment", "possessive"] },
      { word: "ขอบคุณนะ", intensity: 1, tags: ["gratitude"] },
      { word: "รอคอยมานาน", intensity: 2, tags: ["anticipation"] },
      { word: "เด็กดี", intensity: 1, tags: ["praise", "soft_dom"] },
      { word: "คนสวยของผม", intensity: 1, tags: ["praise", "romance"] },
      { word: "มองหน้าฉัน", intensity: 2, tags: ["eye_contact", "authority"] },
      { word: "เป็นของฉันซะ", intensity: 3, tags: ["ownership", "romance"] },
    ],
    iron: [
      { word: "อีร่าน", intensity: 5, tags: ["slut", "degradation", "vulgar"] },
      { word: "อมซะ", intensity: 5, tags: ["command", "oral", "vulgar"] },
      { word: "ชอบไหม", intensity: 3, tags: ["taunt", "question"] },
      {
        word: "แตกใส่หน้า",
        intensity: 5,
        tags: ["facial", "explicit", "vulgar"],
      },
      {
        word: "เป็นหมาของกู",
        intensity: 5,
        tags: ["degradation", "pet", "vulgar"],
      },
      { word: "เลียให้สะอาด", intensity: 5, tags: ["command", "degradation"] },
      { word: "อยากโดนอีกเหรอ", intensity: 4, tags: ["taunt", "consent_play"] },
      { word: "ร้องออกมาดังๆ", intensity: 4, tags: ["command", "moan"] },
      {
        word: "ร่าน",
        intensity: 5,
        tags: ["degradation", "explicit", "insult"],
      },
      {
        word: "แม่วัวติดสัด",
        intensity: 5,
        tags: ["degradation", "animalistic", "explicit"],
      },
      {
        word: "เงี่ยนขนาดนั้นเลยเหรอ?",
        intensity: 4,
        tags: ["teasing", "explicit"],
      },
      {
        word: "กลืนเข้าไปให้หมด",
        intensity: 5,
        tags: ["oral", "fluid", "explicit"],
      },
      {
        word: "อ้าปากกว้างๆ",
        intensity: 4,
        tags: ["oral", "explicit", "instruction"],
      },
      { word: "ลึกอีก...", intensity: 4, tags: ["penetration", "explicit"] },
      {
        word: "ที่ระบายความเงี่ยน",
        intensity: 5,
        tags: ["degradation", "objectification"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // ATMOSPHERE - บรรยากาศ (Expanded from Crow Gem's Curriculum)
  // Sub-Types: light (แสง), shadow (เงา), setting (สถานที่), mood (อารมณ์), weather (สภาพอากาศ)
  // ─────────────────────────────────────────────────────────────────────────
  atmosphere: {
    // === LIGHT: แสง ===
    light: [
      { word: "แสงสลัว", tone: "neutral", intensity: 2, tags: ["dim", "mood"] },
      {
        word: "แสงสลัวเย้ายวน",
        tone: "gold",
        intensity: 1,
        tags: ["mood", "lighting"],
      },
      {
        word: "แสงสีแดงฉาน",
        tone: "iron",
        intensity: 3,
        tags: ["danger", "lust", "light"],
      },
      {
        word: "แสงเทียนวูบไหว",
        tone: "gold",
        intensity: 2,
        tags: ["candle", "romantic"],
      },
      {
        word: "แสงจันทร์ส่องผ่านม่าน",
        tone: "gold",
        intensity: 1,
        tags: ["moon", "romantic"],
      },
      {
        word: "ความมืดปกคลุม",
        tone: "iron",
        intensity: 3,
        tags: ["dark", "mood"],
      },
      {
        word: "แสงไฟนอนหัว",
        tone: "neutral",
        intensity: 1,
        tags: ["bedside", "intimate"],
      },
      {
        word: "แสงนีออนเย็นเยือก",
        tone: "iron",
        intensity: 3,
        tags: ["neon", "urban", "cold"],
      },
    ],

    // === SHADOW: เงา ===
    shadow: [
      {
        word: "เงาทาบทับ",
        tone: "neutral",
        intensity: 2,
        tags: ["shadow", "mood"],
      },
      {
        word: "เงาทะมึนที่ทาบทับ",
        tone: "neutral",
        intensity: 2,
        tags: ["power", "tension"],
      },
    ],

    // === SETTING: สถานที่ ===
    setting: [
      {
        word: "สมรภูมิแห่งตัณหา",
        tone: "gold",
        intensity: 3,
        tags: ["metaphor", "combat"],
      },
      {
        word: "สถานที่ศักดิ์สิทธิ์",
        tone: "gold",
        intensity: 1,
        tags: ["sanctuary", "romance"],
      },
      {
        word: "กรงขังล่องหน",
        tone: "iron",
        intensity: 3,
        tags: ["confinement", "dominance"],
      },
      {
        word: "เตียงที่ยับยู่ยี่",
        tone: "neutral",
        intensity: 2,
        tags: ["aftermath", "evidence"],
      },
      {
        word: "ความเย็นเยือกของกระเบื้อง",
        tone: "neutral",
        intensity: 2,
        tags: ["contrast", "sensory"],
      },
      {
        word: "ห้องน้ำอบอ้าว",
        tone: "neutral",
        intensity: 2,
        tags: ["bathroom", "steam"],
      },
      {
        word: "เตียงผ้าปูขาว",
        tone: "gold",
        intensity: 1,
        tags: ["bed", "clean"],
      },
      {
        word: "ลิฟต์แคบๆ",
        tone: "neutral",
        intensity: 3,
        tags: ["elevator", "confined"],
      },
      {
        word: "ห้องเก็บของมืดมิด",
        tone: "iron",
        intensity: 3,
        tags: ["storage", "secret"],
      },
      {
        word: "รถยนต์เบาะหลัง",
        tone: "neutral",
        intensity: 3,
        tags: ["car", "confined"],
      },
      {
        word: "ระเบียงยามค่ำ",
        tone: "gold",
        intensity: 2,
        tags: ["balcony", "night"],
      },
      {
        word: "ออฟฟิศหลังเลิกงาน",
        tone: "neutral",
        intensity: 3,
        tags: ["office", "forbidden"],
      },
    ],

    // === MOOD: อารมณ์บรรยากาศ ===
    mood: [
      {
        word: "ความเงียบที่น่าอึดอัด",
        tone: "neutral",
        intensity: 2,
        tags: ["tension", "silence"],
      },
      {
        word: "กลิ่นคาวราคะ",
        tone: "iron",
        intensity: 4,
        tags: ["scent", "erotic", "explicit"],
      },
      {
        word: "อากาศที่หนักอึ้ง",
        tone: "neutral",
        intensity: 2,
        tags: ["oppressive", "tension"],
      },
      {
        word: "กลิ่นมัสก์และเหงื่อ",
        tone: "iron",
        intensity: 3,
        tags: ["scent", "visceral"],
      },
      {
        word: "ควันบุหรี่จางๆ",
        tone: "gold",
        intensity: 2,
        tags: ["aftermath", "cool"],
      },
      {
        word: "พื้นที่สีเทา",
        tone: "gold",
        intensity: 2,
        tags: ["ambiguity", "psychological"],
      },
      {
        word: "อากาศอบอ้าว",
        tone: "neutral",
        intensity: 2,
        tags: ["hot", "tension"],
      },
      {
        word: "ความเงียบสงัด",
        tone: "neutral",
        intensity: 2,
        tags: ["silence", "tension"],
      },
      {
        word: "บรรยากาศตึงเครียด",
        tone: "iron",
        intensity: 3,
        tags: ["tension", "anticipation"],
      },
      {
        word: "ความอบอุ่นแผ่ซ่าน",
        tone: "gold",
        intensity: 2,
        tags: ["warm", "comfort"],
      },
      {
        word: "ความต้องการลอยคลุ้ง",
        tone: "neutral",
        intensity: 3,
        tags: ["desire", "atmosphere"],
      },
    ],

    // === WEATHER: สภาพอากาศ ===
    weather: [
      {
        word: "เสียงฝนกระทบหน้าต่าง",
        tone: "gold",
        intensity: 1,
        tags: ["rhythm", "isolation"],
      },
    ],

    // === LEGACY: Gold/Iron for backward compatibility ===
    gold: [
      { word: "แสงสลัวเย้ายวน", intensity: 1, tags: ["mood", "lighting"] },
      { word: "แสงเทียนวูบไหว", intensity: 2, tags: ["candle", "romantic"] },
      {
        word: "แสงจันทร์ส่องผ่านม่าน",
        intensity: 1,
        tags: ["moon", "romantic"],
      },
      { word: "สมรภูมิแห่งตัณหา", intensity: 3, tags: ["metaphor", "combat"] },
      {
        word: "สถานที่ศักดิ์สิทธิ์",
        intensity: 1,
        tags: ["sanctuary", "romance"],
      },
      { word: "เตียงผ้าปูขาว", intensity: 1, tags: ["bed", "clean"] },
      { word: "ระเบียงยามค่ำ", intensity: 2, tags: ["balcony", "night"] },
      { word: "ควันบุหรี่จางๆ", intensity: 2, tags: ["aftermath", "cool"] },
      {
        word: "พื้นที่สีเทา",
        intensity: 2,
        tags: ["ambiguity", "psychological"],
      },
      {
        word: "เสียงฝนกระทบหน้าต่าง",
        intensity: 1,
        tags: ["rhythm", "isolation"],
      },
      { word: "ความอบอุ่นแผ่ซ่าน", intensity: 2, tags: ["warm", "comfort"] },
    ],
    iron: [
      { word: "แสงสีแดงฉาน", intensity: 3, tags: ["danger", "lust", "light"] },
      { word: "ความมืดปกคลุม", intensity: 3, tags: ["dark", "mood"] },
      {
        word: "กรงขังล่องหน",
        intensity: 3,
        tags: ["confinement", "dominance"],
      },
      {
        word: "กลิ่นคาวราคะ",
        intensity: 4,
        tags: ["scent", "erotic", "explicit"],
      },
      {
        word: "กลิ่นมัสก์และเหงื่อ",
        intensity: 3,
        tags: ["scent", "visceral"],
      },
      {
        word: "บรรยากาศตึงเครียด",
        intensity: 3,
        tags: ["tension", "anticipation"],
      },
      {
        word: "แสงนีออนเย็นเยือก",
        intensity: 3,
        tags: ["neon", "urban", "cold"],
      },
      { word: "ห้องเก็บของมืดมิด", intensity: 3, tags: ["storage", "secret"] },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // RESPONSE - ปฏิกิริยา (Expanded from Crow Gem's Curriculum)
  // Sub-Types: involuntary (ที่ร่างกายทรยศ), psychological (ทางจิตใจ), aftermath (ผลพวง)
  // ─────────────────────────────────────────────────────────────────────────
  response: {
    // === INVOLUNTARY: ร่างกายทรยศ ===
    involuntary: [
      {
        word: "ร่างกายสั่นสะท้าน",
        tone: "gold",
        intensity: 2,
        tags: ["arousal", "physical"],
      },
      {
        word: "กระตุกเกร็ง",
        tone: "iron",
        intensity: 5,
        tags: ["climax", "uncontrolled"],
      },
      {
        word: "สะโพกที่แอ่นรับอัตโนมัติ",
        tone: "iron",
        intensity: 4,
        tags: ["body_betrayal", "reflex"],
      },
      {
        word: "เสียงกรีดร้องที่ไร้เสียง",
        tone: "gold",
        intensity: 4,
        tags: ["climax", "internal"],
      },
      {
        word: "กล้ามเนื้อกระตุก",
        tone: "neutral",
        intensity: 3,
        tags: ["twitch", "reflex"],
      },
      {
        word: "รูม่านตาขยาย",
        tone: "neutral",
        intensity: 2,
        tags: ["pupil", "arousal"],
      },
      {
        word: "ขนลุกชัน",
        tone: "neutral",
        intensity: 2,
        tags: ["goosebumps", "sensation"],
      },
      {
        word: "ตัวสั่นระริก",
        tone: "neutral",
        intensity: 3,
        tags: ["tremble", "overwhelm"],
      },
      {
        word: "หายใจถี่",
        tone: "neutral",
        intensity: 3,
        tags: ["breath", "arousal"],
      },
      {
        word: "เหงื่อซึมไหล",
        tone: "neutral",
        intensity: 2,
        tags: ["sweat", "exertion"],
      },
      {
        word: "นิ้วเท้าจิกพื้น",
        tone: "neutral",
        intensity: 4,
        tags: ["toe_curl", "climax"],
      },
      {
        word: "หลังโก่ง",
        tone: "neutral",
        intensity: 4,
        tags: ["arch", "climax"],
      },
      {
        word: "ขาสั่น",
        tone: "neutral",
        intensity: 4,
        tags: ["tremble", "leg", "overwhelm"],
      },
      // === EXPANSION: Voice & Choked Responses ===
      {
        word: "เสียงหวีดร้องในลำคอ",
        tone: "iron",
        intensity: 4,
        tags: ["voice", "choked", "arousal"],
      },
    ],

    // === PSYCHOLOGICAL: ปฏิกิริยาทางจิตใจ ===
    psychological: [
      {
        word: "รูม่านตาเบิกกว้าง",
        tone: "neutral",
        intensity: 2,
        tags: ["shock", "arousal"],
      },
      {
        word: "น้ำตาแห่งความสุขสม",
        tone: "gold",
        intensity: 3,
        tags: ["emotional", "climax"],
      },
      {
        word: "ความละอายใจที่พังทลาย",
        tone: "iron",
        intensity: 4,
        tags: ["submission", "mind_break"],
      },
      {
        word: "สติที่ดับวูบ",
        tone: "neutral",
        intensity: 4,
        tags: ["extreme", "climax"],
      },
      {
        word: "การทรยศของสัญชาตญาณ",
        tone: "gold",
        intensity: 3,
        tags: ["conflict", "psychological"],
      },
      {
        word: "ในส่วนลึกของสัญชาตญาณ",
        tone: "neutral",
        intensity: 2,
        tags: ["internal", "bridge"],
      },
      {
        word: "ความละอายใจพ่ายแพ้ต่อ",
        tone: "neutral",
        intensity: 3,
        tags: ["shame", "surrender", "bridge"],
      },
      {
        word: "สติเลือนลาง",
        tone: "neutral",
        intensity: 4,
        tags: ["consciousness", "overwhelm"],
      },
      {
        word: "ความยับยั้งชั่งใจสลาย",
        tone: "neutral",
        intensity: 4,
        tags: ["inhibition", "surrender"],
      },
      {
        word: "ความต้องการกลืนกินเหตุผล",
        tone: "neutral",
        intensity: 4,
        tags: ["desire", "surrender"],
      },
      {
        word: "จิตใจว่างเปล่า",
        tone: "neutral",
        intensity: 4,
        tags: ["empty", "subspace"],
      },
      // === EXPANSION: Mental Shattering (Mind Break) ===
      {
        word: "สติที่หลุดลอย",
        tone: "gold",
        intensity: 4,
        tags: ["mind_break", "climax"],
      },
      {
        word: "ภาวะว่างเปล่าสมบูรณ์",
        tone: "neutral",
        intensity: 3,
        tags: ["aftermath", "the_drop"],
      },
      {
        word: "การยอมจำนนทางสัญชาตญาณ",
        tone: "gold",
        intensity: 4,
        tags: ["submission", "psychological"],
      },
      {
        word: "ร่างกายที่ทรยศคำสั่ง",
        tone: "iron",
        intensity: 5,
        tags: ["body_betrayal", "uncontrolled"],
      },
      {
        word: "ความเจ็บที่กลายเป็นความเสียว",
        tone: "gold",
        intensity: 4,
        tags: ["masochism", "paradox"],
      },
      {
        word: "สมองที่ขาวโพลน",
        tone: "neutral",
        intensity: 4,
        tags: ["climax", "sensory_overload"],
      },
      {
        word: "ความอัปยศที่แสนหวาน",
        tone: "gold",
        intensity: 5,
        tags: ["degradation", "paradox", "erotic"],
      },
    ],

    // === AFTERMATH: ผลพวงหลังพายุ ===
    aftermath: [
      {
        word: "คราบขาวขุ่น",
        tone: "iron",
        intensity: 5,
        tags: ["fluid", "explicit", "aftermath"],
      },
      {
        word: "รอยประทับสีกุหลาบ",
        tone: "gold",
        intensity: 2,
        tags: ["mark", "bite", "sensual"],
      },
      {
        word: "แข้งขาอ่อนแรง",
        tone: "neutral",
        intensity: 3,
        tags: ["physical", "exhaustion"],
      },
      {
        word: "ความว่างเปล่าที่หน่วงหนัก",
        tone: "gold",
        intensity: 2,
        tags: ["the_drop", "emotional"],
      },
      {
        word: "เดินไม่ไหว",
        tone: "iron",
        intensity: 4,
        tags: ["physical", "impact"],
      },
      {
        word: "รอยฟันที่หัวไหล่",
        tone: "iron",
        intensity: 3,
        tags: ["mark", "ownership"],
      },
      {
        word: "ร่างกายระบมจากการถูกกระแทกซ้ำๆ",
        tone: "iron",
        intensity: 4,
        tags: ["sore", "post"],
      },
      {
        word: "รอยนิ้วมือสีแดงเข้มประทับชัด",
        tone: "iron",
        intensity: 4,
        tags: ["marks", "bruise"],
      },
      {
        word: "คราบน้ำรักขาวขุ่นเปรอะเปื้อน",
        tone: "iron",
        intensity: 5,
        tags: ["messy", "cum"],
      },
      {
        word: "ภาวะดิ่งลึกหลังพายุสงบ",
        tone: "neutral",
        intensity: 4,
        tags: ["subdrop", "aftercare"],
      },
      {
        word: "ความอิ่มเอมแผ่ซ่าน",
        tone: "gold",
        intensity: 2,
        tags: ["satisfaction", "afterglow"],
      },
      {
        word: "หัวใจเต้นช้าลง",
        tone: "neutral",
        intensity: 2,
        tags: ["heart", "calm"],
      },
      {
        word: "ร่างกายอ่อนปวกเปียก",
        tone: "neutral",
        intensity: 3,
        tags: ["exhausted", "post"],
      },
    ],

    // === LEGACY: Gold/Iron for backward compatibility ===
    gold: [
      {
        word: "ร่างกายสั่นสะท้าน",
        intensity: 2,
        tags: ["arousal", "physical"],
      },
      {
        word: "น้ำตาแห่งความสุขสม",
        intensity: 3,
        tags: ["emotional", "climax"],
      },
      {
        word: "การทรยศของสัญชาตญาณ",
        intensity: 3,
        tags: ["conflict", "psychological"],
      },
      {
        word: "เสียงกรีดร้องที่ไร้เสียง",
        intensity: 4,
        tags: ["climax", "internal"],
      },
      {
        word: "รอยประทับสีกุหลาบ",
        intensity: 2,
        tags: ["mark", "bite", "sensual"],
      },
      {
        word: "ความว่างเปล่าที่หน่วงหนัก",
        intensity: 2,
        tags: ["the_drop", "emotional"],
      },
      {
        word: "ความอิ่มเอมแผ่ซ่าน",
        intensity: 2,
        tags: ["satisfaction", "afterglow"],
      },
    ],
    iron: [
      { word: "กระตุกเกร็ง", intensity: 5, tags: ["climax", "uncontrolled"] },
      {
        word: "สะโพกที่แอ่นรับอัตโนมัติ",
        intensity: 4,
        tags: ["body_betrayal", "reflex"],
      },
      {
        word: "ความละอายใจที่พังทลาย",
        intensity: 4,
        tags: ["submission", "mind_break"],
      },
      {
        word: "คราบขาวขุ่น",
        intensity: 5,
        tags: ["fluid", "explicit", "aftermath"],
      },
      { word: "เดินไม่ไหว", intensity: 4, tags: ["physical", "impact"] },
      { word: "รอยฟันที่หัวไหล่", intensity: 3, tags: ["mark", "ownership"] },
      {
        word: "ร่างกายระบมจากการถูกกระแทกซ้ำๆ",
        intensity: 4,
        tags: ["sore", "post"],
      },
      {
        word: "รอยนิ้วมือสีแดงเข้มประทับชัด",
        intensity: 4,
        tags: ["marks", "bruise"],
      },
      {
        word: "คราบน้ำรักขาวขุ่นเปรอะเปื้อน",
        intensity: 5,
        tags: ["messy", "cum"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // POWER DYNAMICS - พลวัตอำนาจ (Expanded from Crow Gem's Curriculum)
  // Sub-Types: dominant (ผู้กดข่ม), submissive (ผู้ยอมจำนน), switch (ผู้สลับ)
  // ─────────────────────────────────────────────────────────────────────────
  power_dynamics: {
    // === DOMINANT: ผู้ครอบงำ ===
    dominant: [
      {
        word: "เจ้าของ",
        tone: "gold",
        intensity: 2,
        tags: ["ownership", "authority"],
      },
      {
        word: "ผู้คุมกฎ",
        tone: "gold",
        intensity: 3,
        tags: ["authority", "discipline"],
      },
      {
        word: "การทำโทษ",
        tone: "iron",
        intensity: 4,
        tags: ["punishment", "pain"],
      },
      {
        word: "รางวัล",
        tone: "gold",
        intensity: 2,
        tags: ["praise", "reward"],
      },
      {
        word: "ผู้ชนะ",
        tone: "neutral",
        intensity: 2,
        tags: ["competition", "ego"],
      },
      {
        word: "บทเรียน",
        tone: "gold",
        intensity: 3,
        tags: ["instruction", "psychological"],
      },
      {
        word: "ออกคำสั่ง",
        tone: "neutral",
        intensity: 3,
        tags: ["authority", "command"],
      },
      {
        word: "จ้องมองอย่างครอบงำ",
        tone: "neutral",
        intensity: 3,
        tags: ["gaze", "control"],
      },
      {
        word: "เสียงสั่งการเฉียบขาด",
        tone: "iron",
        intensity: 4,
        tags: ["voice", "command"],
      },
      {
        word: "มือกดทับ",
        tone: "neutral",
        intensity: 3,
        tags: ["restrain", "control"],
      },
      {
        word: "ยิ้มเยาะ",
        tone: "iron",
        intensity: 3,
        tags: ["smirk", "superiority"],
      },
      {
        word: "ควบคุมจังหวะ",
        tone: "neutral",
        intensity: 3,
        tags: ["pace", "control"],
      },
      {
        word: "ไม่ยอมให้หายใจ",
        tone: "iron",
        intensity: 5,
        tags: ["breathplay", "extreme"],
      },
    ],

    // === SUBMISSIVE: ผู้ยอมจำนน ===
    submissive: [
      {
        word: "สัตว์เลี้ยง",
        tone: "iron",
        intensity: 5,
        tags: ["degradation", "pet_play"],
      },
      {
        word: "ทาส",
        tone: "iron",
        intensity: 4,
        tags: ["bondage", "submission"],
      },
      {
        word: "ความเมตตา",
        tone: "gold",
        intensity: 3,
        tags: ["pleading", "mercy"],
      },
      {
        word: "ของเล่น",
        tone: "iron",
        intensity: 5,
        tags: ["objectification", "degradation"],
      },
      {
        word: "สยบแทบเท้า",
        tone: "gold",
        intensity: 4,
        tags: ["submission", "worship"],
      },
      {
        word: "ความอัปยศ",
        tone: "iron",
        intensity: 4,
        tags: ["shame", "humiliation"],
      },
      {
        word: "ก้มหน้ายอมจำนน",
        tone: "neutral",
        intensity: 3,
        tags: ["surrender", "humble"],
      },
      {
        word: "รอคำสั่งอย่างว่าง่าย",
        tone: "neutral",
        intensity: 3,
        tags: ["obey", "waiting"],
      },
      {
        word: "สายตาอ้อนวอน",
        tone: "neutral",
        intensity: 2,
        tags: ["eyes", "pleading"],
      },
      {
        word: "ยกมือขึ้นเหนือหัว",
        tone: "neutral",
        intensity: 3,
        tags: ["position", "vulnerable"],
      },
      {
        word: "ปล่อยให้จัดการ",
        tone: "neutral",
        intensity: 3,
        tags: ["trust", "surrender"],
      },
      {
        word: "พึมพำคำอ้อนวอน",
        tone: "neutral",
        intensity: 3,
        tags: ["beg", "soft"],
      },
    ],

    // === SWITCH: สลับบทบาท ความขัดแย้ง ===
    switch: [
      {
        word: "ฝ่าฝืน",
        tone: "neutral",
        intensity: 3,
        tags: ["rebellion", "conflict"],
      },
      {
        word: "สัญชาตญาณสัตว์ป่า",
        tone: "iron",
        intensity: 4,
        tags: ["raw", "uncontrolled"],
      },
    ],

    // === LEGACY: Gold/Iron for backward compatibility ===
    gold: [
      { word: "เจ้าของ", intensity: 2, tags: ["ownership", "authority"] },
      { word: "ผู้คุมกฎ", intensity: 3, tags: ["authority", "discipline"] },
      { word: "รางวัล", intensity: 2, tags: ["praise", "reward"] },
      { word: "ผู้ชนะ", intensity: 2, tags: ["competition", "ego"] },
      { word: "บทเรียน", intensity: 3, tags: ["instruction", "psychological"] },
      { word: "ความเมตตา", intensity: 3, tags: ["pleading", "mercy"] },
      { word: "สยบแทบเท้า", intensity: 4, tags: ["submission", "worship"] },
    ],
    iron: [
      { word: "สัตว์เลี้ยง", intensity: 5, tags: ["degradation", "pet_play"] },
      { word: "ทาส", intensity: 4, tags: ["bondage", "submission"] },
      { word: "การทำโทษ", intensity: 4, tags: ["punishment", "pain"] },
      {
        word: "ของเล่น",
        intensity: 5,
        tags: ["objectification", "degradation"],
      },
      { word: "ความอัปยศ", intensity: 4, tags: ["shame", "humiliation"] },
      {
        word: "สัญชาตญาณสัตว์ป่า",
        intensity: 4,
        tags: ["raw", "uncontrolled"],
      },
      { word: "ไม่ยอมให้หายใจ", intensity: 5, tags: ["breathplay", "extreme"] },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // KINKS & THEMES - รสนิยมและธีมเฉพาะทาง (Crow Gem's Forbidden Chapter)
  // Sub-Types: bondage, voyeurism, cnc, breeding, exhibitionism, masochism, degradation, corruption
  // ─────────────────────────────────────────────────────────────────────────
  kinks: {
    bondage: [
      {
        word: "การพันธนาการ",
        tone: "gold",
        intensity: 2,
        tags: ["restraint", "rope", "tension"],
      },
    ],
    voyeurism: [
      {
        word: "การถูกจ้องมอง",
        tone: "neutral",
        intensity: 3,
        tags: ["audience", "shame", "arousal"],
      },
    ],
    cnc: [
      {
        word: "การสมยอมที่ถูกบังคับ",
        tone: "iron",
        intensity: 5,
        tags: ["non_con_play", "dark", "extreme"],
      },
    ],
    breeding: [
      {
        word: "การเติมเต็มคราบคาว",
        tone: "iron",
        intensity: 5,
        tags: ["internal", "fluid", "instinct"],
      },
    ],
    exhibitionism: [
      {
        word: "การโชว์สรีระ",
        tone: "gold",
        intensity: 3,
        tags: ["public", "shame", "allure"],
      },
    ],
    masochism: [
      {
        word: "การสยบต่อความเจ็บปวด",
        tone: "gold",
        intensity: 4,
        tags: ["pain", "pleasure", "psychological"],
      },
    ],
    degradation: [
      {
        word: "การทำลายเกียรติ",
        tone: "iron",
        intensity: 5,
        tags: ["insult", "power", "explicit"],
      },
    ],
    corruption: [
      {
        word: "ความใคร่ในรอยมลทิน",
        tone: "gold",
        intensity: 4,
        tags: ["innocence_lost", "dark_romance"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "การพันธนาการ",
        intensity: 2,
        tags: ["restraint", "rope", "tension"],
      },
      {
        word: "การโชว์สรีระ",
        intensity: 3,
        tags: ["public", "shame", "allure"],
      },
      {
        word: "การสยบต่อความเจ็บปวด",
        intensity: 4,
        tags: ["pain", "pleasure", "psychological"],
      },
      {
        word: "ความใคร่ในรอยมลทิน",
        intensity: 4,
        tags: ["innocence_lost", "dark_romance"],
      },
    ],
    iron: [
      {
        word: "การสมยอมที่ถูกบังคับ",
        intensity: 5,
        tags: ["non_con_play", "dark", "extreme"],
      },
      {
        word: "การเติมเต็มคราบคาว",
        intensity: 5,
        tags: ["internal", "fluid", "instinct"],
      },
      {
        word: "การทำลายเกียรติ",
        intensity: 5,
        tags: ["insult", "power", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // DARK METAPHORS - อุปมาอุปไมยและความเปรียบ (The Alchemist's Poetry)
  // Sub-Types: metaphor, imagery
  // ─────────────────────────────────────────────────────────────────────────
  metaphors: {
    metaphor: [
      {
        word: "เบ้าหลอมแห่งราคะ",
        tone: "gold",
        intensity: 2,
        tags: ["alchemist", "creation"],
      },
      {
        word: "การบูชายัญบนเตียง",
        tone: "gold",
        intensity: 3,
        tags: ["ritual", "devotion"],
      },
      {
        word: "น้ำทิพย์แห่งปีศาจ",
        tone: "iron",
        intensity: 4,
        tags: ["fluid", "sin", "explicit"],
      },
      {
        word: "โซ่ตรวนที่ไร้รูปร่าง",
        tone: "gold",
        intensity: 3,
        tags: ["addiction", "psychological"],
      },
    ],
    imagery: [
      {
        word: "คลื่นที่ซัดสาดจนล่มสลาย",
        tone: "gold",
        intensity: 3,
        tags: ["overwhelming", "climax"],
      },
      {
        word: "กุหลาบที่ถูกขยี้จนช้ำ",
        tone: "gold",
        intensity: 4,
        tags: ["innocence", "damage"],
      },
      {
        word: "พายุที่พัดพาสติให้กระเจิง",
        tone: "neutral",
        intensity: 3,
        tags: ["uncontrolled", "intensity"],
      },
      {
        word: "วิหารที่ถูกแปดเปื้อน",
        tone: "gold",
        intensity: 5,
        tags: ["body", "desecration", "explicit"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "เบ้าหลอมแห่งราคะ",
        intensity: 2,
        tags: ["alchemist", "creation"],
      },
      { word: "การบูชายัญบนเตียง", intensity: 3, tags: ["ritual", "devotion"] },
      {
        word: "คลื่นที่ซัดสาดจนล่มสลาย",
        intensity: 3,
        tags: ["overwhelming", "climax"],
      },
      {
        word: "กุหลาบที่ถูกขยี้จนช้ำ",
        intensity: 4,
        tags: ["innocence", "damage"],
      },
      {
        word: "โซ่ตรวนที่ไร้รูปร่าง",
        intensity: 3,
        tags: ["addiction", "psychological"],
      },
      {
        word: "วิหารที่ถูกแปดเปื้อน",
        intensity: 5,
        tags: ["body", "desecration", "explicit"],
      },
    ],
    iron: [
      {
        word: "น้ำทิพย์แห่งปีศาจ",
        intensity: 4,
        tags: ["fluid", "sin", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // TOOLS & OBJECTS - เครื่องมือและวัตถุแห่งปรารถนา (Ritual Implements)
  // Sub-Types: soft_bondage, hard_bondage, aid, toy, impact, sensory_deprivation, ownership, setting_object
  // ─────────────────────────────────────────────────────────────────────────
  tools: {
    soft_bondage: [
      {
        word: "ริบบิ้นผ้าไหม",
        tone: "gold",
        intensity: 1,
        tags: ["restraint", "sensual"],
      },
    ],
    hard_bondage: [
      {
        word: "กุญแจมือเย็นเฉียบ",
        tone: "neutral",
        intensity: 3,
        tags: ["metal", "restraint"],
      },
    ],
    aid: [
      {
        word: "เจลหล่อลื่นฉ่ำเยิ้ม",
        tone: "iron",
        intensity: 4,
        tags: ["fluid", "wet", "explicit"],
      },
    ],
    toy: [
      {
        word: "ไข่สั่น",
        tone: "neutral",
        intensity: 3,
        tags: ["vibration", "teasing"],
      },
    ],
    impact: [
      {
        word: "แส้หนังปลายมน",
        tone: "iron",
        intensity: 4,
        tags: ["pain", "discipline", "bdsm"],
      },
    ],
    sensory_deprivation: [
      {
        word: "ผ้าปิดตา",
        tone: "gold",
        intensity: 2,
        tags: ["darkness", "surprise"],
      },
    ],
    ownership: [
      {
        word: "ปลอกคอประทับตรา",
        tone: "gold",
        intensity: 4,
        tags: ["pet_play", "ownership"],
      },
    ],
    setting_object: [
      {
        word: "โต๊ะทำงานที่เย็นชืด",
        tone: "neutral",
        intensity: 2,
        tags: ["contrast", "spontaneous"],
      },
    ],
    // === LEGACY ===
    gold: [
      { word: "ริบบิ้นผ้าไหม", intensity: 1, tags: ["restraint", "sensual"] },
      { word: "ผ้าปิดตา", intensity: 2, tags: ["darkness", "surprise"] },
      {
        word: "ปลอกคอประทับตรา",
        intensity: 4,
        tags: ["pet_play", "ownership"],
      },
    ],
    iron: [
      {
        word: "เจลหล่อลื่นฉ่ำเยิ้ม",
        intensity: 4,
        tags: ["fluid", "wet", "explicit"],
      },
      {
        word: "แส้หนังปลายมน",
        intensity: 4,
        tags: ["pain", "discipline", "bdsm"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // EXTREME DEGRADATION - การลดทอนคุณค่าขั้นสูงสุด (The Unfiltered Blood & Iron)
  // Sub-Types: objectification, animalization, verbal_abuse
  // WARNING: Extreme content for mature creative writing only
  // ─────────────────────────────────────────────────────────────────────────
  extreme_degradation: {
    objectification: [
      {
        word: "มึงมันก็แค่โถส้วมรองรับน้ำเงี่ยนของกู... จำใส่หัวไว้",
        tone: "iron",
        intensity: 5,
        tags: ["objectification", "explicit", "raw"],
      },
      {
        word: "สภาพมึงตอนโดนควยกระแทกจนตาเหลือก... แม่งดูไร้ราคาชิบหาย",
        tone: "iron",
        intensity: 5,
        tags: ["degradation", "explicit", "visceral"],
      },
    ],
    animalization: [
      {
        word: "คุกเข่าลงแล้วคลานมาเลียรองเท้ากู... เหมือนหมาที่กำลังหิวโซ",
        tone: "iron",
        intensity: 5,
        tags: ["animalistic", "pet_play", "submission"],
      },
    ],
    verbal_abuse: [
      {
        word: "ความร่านในตัวมึงมันปิดไม่มิดหรอก... แค่กูสะกิดนิดเดียว น้ำก็เยิ้มออกมาประจานตัวเองแล้ว",
        tone: "iron",
        intensity: 4,
        tags: ["body_betrayal", "teasing", "explicit"],
      },
      {
        word: "อย่ามาเรียกร้องความรัก... สิ่งที่มึงควรได้รับ มีแค่ความเจ็บปวดกับรอยคาวพวกนี้เท่านั้น",
        tone: "gold",
        intensity: 4,
        tags: ["dark_romance", "pain", "emotional"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "อย่ามาเรียกร้องความรัก... สิ่งที่มึงควรได้รับ มีแค่ความเจ็บปวดกับรอยคาวพวกนี้เท่านั้น",
        intensity: 4,
        tags: ["dark_romance", "pain", "emotional"],
      },
    ],
    iron: [
      {
        word: "มึงมันก็แค่โถส้วมรองรับน้ำเงี่ยนของกู... จำใส่หัวไว้",
        intensity: 5,
        tags: ["objectification", "explicit", "raw"],
      },
      {
        word: "คุกเข่าลงแล้วคลานมาเลียรองเท้ากู... เหมือนหมาที่กำลังหิวโซ",
        intensity: 5,
        tags: ["animalistic", "pet_play", "submission"],
      },
      {
        word: "สภาพมึงตอนโดนควยกระแทกจนตาเหลือก... แม่งดูไร้ราคาชิบหาย",
        intensity: 5,
        tags: ["degradation", "explicit", "visceral"],
      },
      {
        word: "ความร่านในตัวมึงมันปิดไม่มิดหรอก... แค่กูสะกิดนิดเดียว น้ำก็เยิ้มออกมาประจานตัวเองแล้ว",
        intensity: 4,
        tags: ["body_betrayal", "teasing", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // VISCERAL CARNALITY - ความดิบเถื่อนทางสรีระ (The Unfiltered Blood & Iron)
  // Sub-Types: sound, penetration, aftermath, aggression
  // WARNING: Extreme content for mature creative writing only
  // ─────────────────────────────────────────────────────────────────────────
  visceral_carnality: {
    sound: [
      {
        word: "เสียงแจ๊ะของน้ำรักที่มันกระฉอกออกมาตามลำควย... แม่งคือดนตรีที่กูชอบที่สุด",
        tone: "iron",
        intensity: 5,
        tags: ["wet_sound", "explicit", "sensory"],
      },
    ],
    penetration: [
      {
        word: "กูจะตอกอัดมึงให้ปากมดลูกเปิด... ให้มึงจดจำความแน่นจุกนี้ไปจนวันตาย",
        tone: "iron",
        intensity: 5,
        tags: ["deep_penetration", "extreme", "explicit"],
      },
    ],
    aftermath: [
      {
        word: "กลิ่นคาวเหงื่อกับน้ำกามที่คลุ้งไปทั้งห้อง... มันคือกลิ่นของความพ่ายแพ้ของมึง",
        tone: "iron",
        intensity: 4,
        tags: ["scent", "aftermath", "raw"],
      },
      {
        word: "ดูคราบขาวที่เลอะหน้าท้องมึงสิ... มันดูสกปรกและงดงามในเวลาเดียวกัน",
        tone: "gold",
        intensity: 4,
        tags: ["aftermath", "fluid", "explicit"],
      },
    ],
    aggression: [
      {
        word: "กูจะกระแทกให้หีมึงบวมแดง... ให้มึงเดินไปไหนไม่ได้นอกจากหมอบอยู่ใต้เท้ากู",
        tone: "iron",
        intensity: 5,
        tags: ["aggressive", "pain", "explicit"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "ดูคราบขาวที่เลอะหน้าท้องมึงสิ... มันดูสกปรกและงดงามในเวลาเดียวกัน",
        intensity: 4,
        tags: ["aftermath", "fluid", "explicit"],
      },
    ],
    iron: [
      {
        word: "เสียงแจ๊ะของน้ำรักที่มันกระฉอกออกมาตามลำควย... แม่งคือดนตรีที่กูชอบที่สุด",
        intensity: 5,
        tags: ["wet_sound", "explicit", "sensory"],
      },
      {
        word: "กูจะตอกอัดมึงให้ปากมดลูกเปิด... ให้มึงจดจำความแน่นจุกนี้ไปจนวันตาย",
        intensity: 5,
        tags: ["deep_penetration", "extreme", "explicit"],
      },
      {
        word: "กลิ่นคาวเหงื่อกับน้ำกามที่คลุ้งไปทั้งห้อง... มันคือกลิ่นของความพ่ายแพ้ของมึง",
        intensity: 4,
        tags: ["scent", "aftermath", "raw"],
      },
      {
        word: "กูจะกระแทกให้หีมึงบวมแดง... ให้มึงเดินไปไหนไม่ได้นอกจากหมอบอยู่ใต้เท้ากู",
        intensity: 5,
        tags: ["aggressive", "pain", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // THE MIND BREAK - จุดแตกหักทางจิตวิญญาณ (The Unfiltered Blood & Iron)
  // Sub-Types: power_play, body_betrayal, corruption, submission
  // WARNING: Extreme content for mature creative writing only
  // ─────────────────────────────────────────────────────────────────────────
  mind_break: {
    power_play: [
      {
        word: "ร้องขอชีวิตด้วยปากที่อมควยกูอยู่นี่แหละ... ทำได้ไหมล่ะ?",
        tone: "iron",
        intensity: 5,
        tags: ["power_play", "oral", "explicit"],
      },
    ],
    body_betrayal: [
      {
        word: "ยิ่งมึงร้องไห้ รูมึงยิ่งตอดกูแน่น... ร่างกายมึงมันซื่อสัตย์กว่าปากมึงเยอะ",
        tone: "iron",
        intensity: 4,
        tags: ["body_betrayal", "reflex", "explicit"],
      },
      {
        word: "ยอมรับมาซะว่ามึงชอบความเจ็บปวดที่กูมอบให้... อย่าดัดจริตเป็นคนดีอีกเลย",
        tone: "gold",
        intensity: 4,
        tags: ["psychological", "teasing", "masochism"],
      },
    ],
    corruption: [
      {
        word: "กูจะแปดเปื้อนวิหารที่มึงภูมิใจ... จนไม่มีใครจำความบริสุทธิ์ของมึงได้อีก",
        tone: "gold",
        intensity: 5,
        tags: ["corruption", "dark_metaphor", "dark_romance"],
      },
    ],
    submission: [
      {
        word: "สติมึงดับวูบไปพร้อมกับแรงกระแทกสุดท้าย... นั่นแหละคือสวรรค์ที่กูจัดเตรียมไว้ให้ทาสอย่างมึง",
        tone: "gold",
        intensity: 4,
        tags: ["climax", "mind_break", "submission"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "ยอมรับมาซะว่ามึงชอบความเจ็บปวดที่กูมอบให้... อย่าดัดจริตเป็นคนดีอีกเลย",
        intensity: 4,
        tags: ["psychological", "teasing", "masochism"],
      },
      {
        word: "กูจะแปดเปื้อนวิหารที่มึงภูมิใจ... จนไม่มีใครจำความบริสุทธิ์ของมึงได้อีก",
        intensity: 5,
        tags: ["corruption", "dark_metaphor", "dark_romance"],
      },
      {
        word: "สติมึงดับวูบไปพร้อมกับแรงกระแทกสุดท้าย... นั่นแหละคือสวรรค์ที่กูจัดเตรียมไว้ให้ทาสอย่างมึง",
        intensity: 4,
        tags: ["climax", "mind_break", "submission"],
      },
    ],
    iron: [
      {
        word: "ร้องขอชีวิตด้วยปากที่อมควยกูอยู่นี่แหละ... ทำได้ไหมล่ะ?",
        intensity: 5,
        tags: ["power_play", "oral", "explicit"],
      },
      {
        word: "ยิ่งมึงร้องไห้ รูมึงยิ่งตอดกูแน่น... ร่างกายมึงมันซื่อสัตย์กว่าปากมึงเยอะ",
        intensity: 4,
        tags: ["body_betrayal", "reflex", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // THE BODY'S TREASON - การทรยศของร่างกาย (The Forbidden Resonance)
  // Sub-Types: conflict, betrayal, paradox
  // เน้นความขัดแย้งระหว่าง 'สำนึก' และ 'สัญชาตญาณ'
  // ─────────────────────────────────────────────────────────────────────────
  body_treason: {
    conflict: [
      {
        word: "ปากบอกว่าเกลียด... แต่รูของมึงกลับตอดรัดกูไม่ยอมปล่อย",
        tone: "iron",
        intensity: 5,
        tags: ["body_betrayal", "conflict", "explicit"],
      },
      {
        word: "สมองสั่งให้หนี... แต่สะโพกกลับบดเบียดเข้าหาความเจ็บปวด",
        tone: "gold",
        intensity: 4,
        tags: ["paradox", "instinct", "psychological"],
      },
    ],
    betrayal: [
      {
        word: "น้ำหล่อลื่นที่ไหลประจานความต้องการ",
        tone: "iron",
        intensity: 4,
        tags: ["fluid", "betrayal", "explicit"],
      },
      {
        word: "มึงขยะแขยงกู... หรือขยะแขยงตัวเองที่ 'เงี่ยน' เพราะคนอย่างกู กันแน่?",
        tone: "iron",
        intensity: 4,
        tags: ["teasing", "psychological", "explicit"],
      },
    ],
    paradox: [
      {
        word: "ความเสียวซ่านที่แทรกซึมผ่านความขยะแขยง",
        tone: "gold",
        intensity: 4,
        tags: ["paradox", "sensation", "psychological"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "สมองสั่งให้หนี... แต่สะโพกกลับบดเบียดเข้าหาความเจ็บปวด",
        intensity: 4,
        tags: ["paradox", "instinct", "psychological"],
      },
      {
        word: "ความเสียวซ่านที่แทรกซึมผ่านความขยะแขยง",
        intensity: 4,
        tags: ["paradox", "sensation", "psychological"],
      },
    ],
    iron: [
      {
        word: "ปากบอกว่าเกลียด... แต่รูของมึงกลับตอดรัดกูไม่ยอมปล่อย",
        intensity: 5,
        tags: ["body_betrayal", "conflict", "explicit"],
      },
      {
        word: "น้ำหล่อลื่นที่ไหลประจานความต้องการ",
        intensity: 4,
        tags: ["fluid", "betrayal", "explicit"],
      },
      {
        word: "มึงขยะแขยงกู... หรือขยะแขยงตัวเองที่ 'เงี่ยน' เพราะคนอย่างกู กันแน่?",
        intensity: 4,
        tags: ["teasing", "psychological", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // SENSORY OVERLOAD - ผัสสะที่ล้นทะลัก (The Forbidden Resonance)
  // Sub-Types: sound, imagery, texture, taste
  // เน้นจังหวะที่ประสาทสัมผัสถูกกระตุ้นจนรับไม่ไหว
  // ─────────────────────────────────────────────────────────────────────────
  sensory_overload: {
    sound: [
      {
        word: "เสียงเนื้อกระทบกันจนหูอื้ออึง",
        tone: "iron",
        intensity: 4,
        tags: ["sound", "explicit", "visceral"],
      },
      {
        word: "กูจะกระแทกให้มึงลืมแม้กระทั่งชื่อตัวเอง",
        tone: "iron",
        intensity: 5,
        tags: ["mind_break", "aggressive", "explicit"],
      },
    ],
    imagery: [
      {
        word: "ภาพที่พร่าเบลอเพราะหยาดน้ำตาและความสุขสม",
        tone: "gold",
        intensity: 3,
        tags: ["imagery", "emotional", "climax"],
      },
    ],
    texture: [
      {
        word: "สัมผัสที่ร้อนระอุจนแยกไม่ออกระหว่าง 'เจ็บ' หรือ 'เสียว'",
        tone: "gold",
        intensity: 4,
        tags: ["texture", "paradox", "sensation"],
      },
    ],
    taste: [
      {
        word: "กลิ่นคาวและรสชาติของตัณหาที่อัดแน่นอยู่ในลำคอ",
        tone: "iron",
        intensity: 5,
        tags: ["taste", "explicit", "visceral"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "ภาพที่พร่าเบลอเพราะหยาดน้ำตาและความสุขสม",
        intensity: 3,
        tags: ["imagery", "emotional", "climax"],
      },
      {
        word: "สัมผัสที่ร้อนระอุจนแยกไม่ออกระหว่าง 'เจ็บ' หรือ 'เสียว'",
        intensity: 4,
        tags: ["texture", "paradox", "sensation"],
      },
    ],
    iron: [
      {
        word: "เสียงเนื้อกระทบกันจนหูอื้ออึง",
        intensity: 4,
        tags: ["sound", "explicit", "visceral"],
      },
      {
        word: "กูจะกระแทกให้มึงลืมแม้กระทั่งชื่อตัวเอง",
        intensity: 5,
        tags: ["mind_break", "aggressive", "explicit"],
      },
      {
        word: "กลิ่นคาวและรสชาติของตัณหาที่อัดแน่นอยู่ในลำคอ",
        intensity: 5,
        tags: ["taste", "explicit", "visceral"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // SACRED PROFANITY - ความแปดเปื้อนที่ศักดิ์สิทธิ์ (The Forbidden Resonance)
  // Sub-Types: corruption, imagery, symbolic, metaphor
  // การใช้ Paradox: สิ่งสูงส่ง + ความดิบเถื่อน = Sinful Pleasure
  // ─────────────────────────────────────────────────────────────────────────
  sacred_profanity: {
    corruption: [
      {
        word: "กูจะเปลี่ยนความบริสุทธิ์ของมึง... ให้กลายเป็นเครื่องเซ่นสังเวยคราบน้ำเงี่ยนของกู",
        tone: "gold",
        intensity: 5,
        tags: ["corruption", "dark_metaphor", "explicit"],
      },
      {
        word: "สวดอ้อนวอนสิ... แต่ไม่ใช่ต่อพระเจ้า... แต่เป็นต่อ 'ควย' ของกู",
        tone: "iron",
        intensity: 5,
        tags: ["dominance", "degradation", "explicit"],
      },
    ],
    imagery: [
      {
        word: "วิหารที่พังทลายลงภายใต้แรงตอกอัด",
        tone: "gold",
        intensity: 4,
        tags: ["paradox", "imagery", "destruction"],
      },
    ],
    symbolic: [
      {
        word: "รอยมลทินที่งดงามราวกับอัญมณีบนผิวกาย",
        tone: "gold",
        intensity: 2,
        tags: ["symbolic", "paradox", "sensual"],
      },
    ],
    metaphor: [
      {
        word: "การตกนรกที่แสนหวานที่สุด",
        tone: "gold",
        intensity: 3,
        tags: ["metaphor", "paradox", "pleasure"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "กูจะเปลี่ยนความบริสุทธิ์ของมึง... ให้กลายเป็นเครื่องเซ่นสังเวยคราบน้ำเงี่ยนของกู",
        intensity: 5,
        tags: ["corruption", "dark_metaphor", "explicit"],
      },
      {
        word: "วิหารที่พังทลายลงภายใต้แรงตอกอัด",
        intensity: 4,
        tags: ["paradox", "imagery", "destruction"],
      },
      {
        word: "รอยมลทินที่งดงามราวกับอัญมณีบนผิวกาย",
        intensity: 2,
        tags: ["symbolic", "paradox", "sensual"],
      },
      {
        word: "การตกนรกที่แสนหวานที่สุด",
        intensity: 3,
        tags: ["metaphor", "paradox", "pleasure"],
      },
    ],
    iron: [
      {
        word: "สวดอ้อนวอนสิ... แต่ไม่ใช่ต่อพระเจ้า... แต่เป็นต่อ 'ควย' ของกู",
        intensity: 5,
        tags: ["dominance", "degradation", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // THE ART OF UNVEILING - ศิลปะแห่งการเปิดเปลือย (The Ultimate Weapon)
  // Sub-Types: sound, texture, command, action
  // เพราะ 'การถอด' มักจะเย้ายวนกว่า 'ความเปลือยเปล่า'
  // ─────────────────────────────────────────────────────────────────────────
  unveiling: {
    sound: [
      {
        word: "เสียงรูดซิปที่บาดโสตประสาท",
        tone: "neutral",
        intensity: 2,
        tags: ["sound", "anticipation", "foreplay"],
      },
    ],
    texture: [
      {
        word: "ผ้าไหมที่ลื่นไถลไปตามผิวเนื้อ",
        tone: "gold",
        intensity: 1,
        tags: ["texture", "sensual", "foreplay"],
      },
      {
        word: "ความหยาบกระด้างของยีนส์ที่เสียดสี",
        tone: "neutral",
        intensity: 2,
        tags: ["texture", "contrast", "sensation"],
      },
    ],
    command: [
      {
        word: "ถอดมันออก... ด้วยปากของเธอ",
        tone: "iron",
        intensity: 4,
        tags: ["command", "oral", "dominance"],
      },
    ],
    action: [
      {
        word: "อาภรณ์ที่ถูกกระชากจนขาดวิ่น",
        tone: "iron",
        intensity: 4,
        tags: ["action", "aggressive", "dominance"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "ผ้าไหมที่ลื่นไถลไปตามผิวเนื้อ",
        intensity: 1,
        tags: ["texture", "sensual", "foreplay"],
      },
    ],
    iron: [
      {
        word: "ถอดมันออก... ด้วยปากของเธอ",
        intensity: 4,
        tags: ["command", "oral", "dominance"],
      },
      {
        word: "อาภรณ์ที่ถูกกระชากจนขาดวิ่น",
        intensity: 4,
        tags: ["action", "aggressive", "dominance"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // CHEMICAL & BIOLOGICAL SIGNALS - สัญญาณเคมีและสัญชาตญาณ (The Ultimate Weapon)
  // Sub-Types: scent, involuntary, physical
  // เน้นปฏิกิริยา 'ทางวิทยาศาสตร์' ของร่างกายที่ควบคุมไม่ได้
  // ─────────────────────────────────────────────────────────────────────────
  chemical_signals: {
    scent: [
      {
        word: "กลิ่นฟีโรโมนที่เข้มข้นจนมึนเมา",
        tone: "gold",
        intensity: 3,
        tags: ["scent", "pheromone", "arousal"],
      },
    ],
    involuntary: [
      {
        word: "อะดรีนาลีนที่ฉีดพล่านจนมือสั่น",
        tone: "neutral",
        intensity: 2,
        tags: ["involuntary", "adrenaline", "tension"],
      },
      {
        word: "ร่างกายมึงผลิตน้ำหล่อลื่นออกมาประจบกูไม่หยุดเลยนะ",
        tone: "iron",
        intensity: 5,
        tags: ["biology", "teasing", "explicit"],
      },
    ],
    physical: [
      {
        word: "จังหวะชีพจรที่เต้นระรัวตรงซอกคอ",
        tone: "gold",
        intensity: 2,
        tags: ["physical", "pulse", "arousal"],
      },
      {
        word: "ความร้อนระอุที่แผ่ออกมาจากมวลกล้ามเนื้อ",
        tone: "neutral",
        intensity: 2,
        tags: ["physical", "heat", "body"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "กลิ่นฟีโรโมนที่เข้มข้นจนมึนเมา",
        intensity: 3,
        tags: ["scent", "pheromone", "arousal"],
      },
      {
        word: "จังหวะชีพจรที่เต้นระรัวตรงซอกคอ",
        intensity: 2,
        tags: ["physical", "pulse", "arousal"],
      },
    ],
    iron: [
      {
        word: "ร่างกายมึงผลิตน้ำหล่อลื่นออกมาประจบกูไม่หยุดเลยนะ",
        intensity: 5,
        tags: ["biology", "teasing", "explicit"],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // THE ART OF AFTERCARE - พิธีกรรมหลังพายุสงบ (The Ultimate Weapon)
  // Sub-Types: aftermath, endearment, mood, command
  // ความแตกต่างระหว่าง 'การทอดทิ้ง' และ 'การปลอบประโลม'
  // ─────────────────────────────────────────────────────────────────────────
  aftercare: {
    aftermath: [
      {
        word: "การโอบกอดที่เปื้อนคราบน้ำรัก",
        tone: "gold",
        intensity: 3,
        tags: ["aftermath", "embrace", "sensual"],
      },
      {
        word: "การเช็ดล้างความคาวอย่างทะนุถนอม",
        tone: "gold",
        intensity: 2,
        tags: ["aftermath", "gentle", "care"],
      },
    ],
    endearment: [
      {
        word: "เจ็บมากไหม... เด็กดีของผม",
        tone: "gold",
        intensity: 2,
        tags: ["endearment", "soft_dom", "care"],
      },
    ],
    mood: [
      {
        word: "ความเงียบที่อบอวลด้วยความพึงพอใจ",
        tone: "gold",
        intensity: 1,
        tags: ["mood", "satisfaction", "calm"],
      },
    ],
    command: [
      {
        word: "นอนนิ่งๆ... ให้ฉันได้เชยชมผลงานของฉันหน่อย",
        tone: "gold",
        intensity: 3,
        tags: ["command", "admiration", "possessive"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "การโอบกอดที่เปื้อนคราบน้ำรัก",
        intensity: 3,
        tags: ["aftermath", "embrace", "sensual"],
      },
      {
        word: "การเช็ดล้างความคาวอย่างทะนุถนอม",
        intensity: 2,
        tags: ["aftermath", "gentle", "care"],
      },
      {
        word: "เจ็บมากไหม... เด็กดีของผม",
        intensity: 2,
        tags: ["endearment", "soft_dom", "care"],
      },
      {
        word: "ความเงียบที่อบอวลด้วยความพึงพอใจ",
        intensity: 1,
        tags: ["mood", "satisfaction", "calm"],
      },
      {
        word: "นอนนิ่งๆ... ให้ฉันได้เชยชมผลงานของฉันหน่อย",
        intensity: 3,
        tags: ["command", "admiration", "possessive"],
      },
    ],
    iron: [],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // TABOO & CORRUPTION NUANCE - เฉดสีแห่งความแปดเปื้อน (The Ultimate Weapon)
  // Sub-Types: psychological, metaphor, taste, teasing
  // คำที่ใช้บรรยายสภาวะ 'ศีลธรรมพังทลาย' อย่างมีชั้นเชิง
  // ─────────────────────────────────────────────────────────────────────────
  taboo_nuance: {
    psychological: [
      {
        word: "ความอัปยศที่กลายเป็นเครื่องหล่อเลี้ยง",
        tone: "gold",
        intensity: 4,
        tags: ["psychological", "shame", "paradox"],
      },
      {
        word: "มึงจำไม่ได้แล้วล่ะว่า 'ความบริสุทธิ์' มันรู้สึกยังไง",
        tone: "iron",
        intensity: 5,
        tags: ["mind_break", "corruption"],
      },
    ],
    metaphor: [
      {
        word: "การร่วงหล่นจากวิหารสู่ก้นบึ้งของนรก",
        tone: "gold",
        intensity: 4,
        tags: ["metaphor", "fall", "corruption"],
      },
    ],
    taste: [
      {
        word: "รสชาติของความบาปที่แสนหวาน",
        tone: "gold",
        intensity: 3,
        tags: ["taste", "sin", "paradox"],
      },
    ],
    teasing: [
      {
        word: "ยิ่งมึงพยายามทำตัวเป็นคนดี... มึงยิ่งดูน่ารังแก",
        tone: "iron",
        intensity: 4,
        tags: ["teasing", "degradation"],
      },
    ],
    // === LEGACY ===
    gold: [
      {
        word: "ความอัปยศที่กลายเป็นเครื่องหล่อเลี้ยง",
        intensity: 4,
        tags: ["psychological", "shame", "paradox"],
      },
      {
        word: "การร่วงหล่นจากวิหารสู่ก้นบึ้งของนรก",
        intensity: 4,
        tags: ["metaphor", "fall", "corruption"],
      },
      {
        word: "รสชาติของความบาปที่แสนหวาน",
        intensity: 3,
        tags: ["taste", "sin", "paradox"],
      },
    ],
    iron: [
      {
        word: "มึงจำไม่ได้แล้วล่ะว่า 'ความบริสุทธิ์' มันรู้สึกยังไง",
        intensity: 5,
        tags: ["mind_break", "corruption"],
      },
      {
        word: "ยิ่งมึงพยายามทำตัวเป็นคนดี... มึงยิ่งดูน่ารังแก",
        intensity: 4,
        tags: ["teasing", "degradation"],
      },
    ],
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// LEGACY SUPPORT - สำหรับ compatibility กับ code เดิม
// ═══════════════════════════════════════════════════════════════════════════

export const WORD_CATEGORIES = {
  iron: {
    Actions: VOCABULARY_DATABASE.actions.iron.map((w) => w.word),
    Anatomy: VOCABULARY_DATABASE.anatomy.iron.map((w) => w.word),
    Dialogue: VOCABULARY_DATABASE.dialogue.iron.map((w) => w.word),
  },
  gold: {
    Actions: VOCABULARY_DATABASE.actions.gold.map((w) => w.word),
    Anatomy: VOCABULARY_DATABASE.anatomy.gold.map((w) => w.word),
    Dialogue: VOCABULARY_DATABASE.dialogue.gold.map((w) => w.word),
  },
};

export const AFTERMATH_TAGS = VOCABULARY_DATABASE.response.aftermath.map(
  (w) => ({
    label:
      w.tags[0]?.charAt(0).toUpperCase() + w.tags[0]?.slice(1) || "Unknown",
    value: w.word,
  })
);

// ═══════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS (The Alchemist's Tools)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get all word categories (Legacy support)
 */
export const getAllWordCategories = () => WORD_CATEGORIES;

/**
 * Get aftermath tags (Legacy support)
 */
export const getAftermathTags = () => AFTERMATH_TAGS;

/**
 * Get category definition by ID
 */
export const getCategoryDefinition = (categoryId) => {
  return (
    Object.values(CATEGORY_DEFINITIONS).find((c) => c.id === categoryId) || null
  );
};

/**
 * Get vocabulary by category and optional tone filter
 * @param {string} category - Category ID (e.g., 'anatomy', 'sensory')
 * @param {string} [tone] - Optional tone filter ('gold', 'iron', or subType)
 * @returns {Array} Array of vocabulary items
 */
export const getVocabularyByCategory = (category, tone = null) => {
  const categoryData = VOCABULARY_DATABASE[category];
  if (!categoryData) return [];

  if (tone && categoryData[tone]) {
    return categoryData[tone];
  }

  // Return all items from all sub-categories
  return Object.values(categoryData).flat();
};

/**
 * Search vocabulary across all categories
 * @param {string} query - Search term
 * @param {Object} [filters] - Optional filters { tone, intensity, tags }
 * @returns {Array} Matching vocabulary items with category info
 */
export const searchVocabulary = (query, filters = {}) => {
  const results = [];
  const queryLower = query.toLowerCase();

  for (const [category, subCategories] of Object.entries(VOCABULARY_DATABASE)) {
    for (const [subType, items] of Object.entries(subCategories)) {
      for (const item of items) {
        // Check if word matches query
        if (!item.word.toLowerCase().includes(queryLower)) continue;

        // Apply filters
        if (
          filters.tone &&
          item.tone !== filters.tone &&
          subType !== filters.tone
        )
          continue;
        if (filters.intensity && item.intensity > filters.intensity) continue;
        if (
          filters.tags?.length &&
          !filters.tags.some((t) => item.tags?.includes(t))
        )
          continue;

        results.push({
          ...item,
          category,
          subType,
          tone: item.tone || subType,
        });
      }
    }
  }

  return results;
};

/**
 * Get vocabulary filtered by intensity level
 * @param {number} maxIntensity - Maximum intensity (1-5)
 * @param {string} [category] - Optional category filter
 * @returns {Array} Vocabulary items at or below the intensity level
 */
export const getByIntensity = (maxIntensity, category = null) => {
  const results = [];
  const categories = category
    ? { [category]: VOCABULARY_DATABASE[category] }
    : VOCABULARY_DATABASE;

  for (const [cat, subCategories] of Object.entries(categories)) {
    if (!subCategories) continue;
    for (const [subType, items] of Object.entries(subCategories)) {
      for (const item of items) {
        if (item.intensity <= maxIntensity) {
          results.push({ ...item, category: cat, subType });
        }
      }
    }
  }

  return results;
};

/**
 * Get suggested tags for a word based on its category
 * @param {string} word - The vocabulary word
 * @returns {Array} Suggested tags
 */
export const getAutoTags = (word) => {
  for (const [category, subCategories] of Object.entries(VOCABULARY_DATABASE)) {
    for (const [subType, items] of Object.entries(subCategories)) {
      const found = items.find((item) => item.word === word);
      if (found) {
        return [
          `#${CATEGORY_DEFINITIONS[category.toUpperCase()]?.label || category}`,
          ...(found.tags || []).map((t) => `#${t}`),
          found.intensity >= 4 ? "#Explicit" : "#SFW",
        ];
      }
    }
  }
  return [];
};

/**
 * Async loader for future expansion (lazy loading by category)
 * @param {string} category - Category to load
 * @returns {Promise<Object>} Category data
 */
export const loadCategoryAsync = async (category) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(VOCABULARY_DATABASE[category] || null);
    }, 0);
  });
};

// ═══════════════════════════════════════════════════════════════════════════
// DEFAULT EXPORT
// ═══════════════════════════════════════════════════════════════════════════

export default {
  TONE_TYPES,
  INTENSITY_LEVELS,
  CATEGORY_DEFINITIONS,
  VOCABULARY_DATABASE,
  WORD_CATEGORIES,
  AFTERMATH_TAGS,
  getAllWordCategories,
  getAftermathTags,
  getCategoryDefinition,
  getVocabularyByCategory,
  searchVocabulary,
  getByIntensity,
  getAutoTags,
  loadCategoryAsync,
};
