export const TONE_TYPES = {
  GOLD: "gold",
  IRON: "iron",
  NEUTRAL: "neutral",
};

export const INTENSITY_LEVELS = {
  SUBTLE: 1,
  MILD: 2,
  MODERATE: 3,
  INTENSE: 4,
  EXTREME: 5,
};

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
      "impact_toys",
      "insertion",
      "sensory_play",
      "power_symbols",
    ],
  },
  AFTERCARE: {
    id: "aftercare",
    label: "การปลอบประโลม",
    icon: "🤍",
    description: "การดูแลหลังเหตุการณ์เข้มข้น",
    subTypes: ["physical", "emotional", "ritual"],
  },
  CORRUPTION_ARC: {
    id: "corruption_arc",
    label: "เส้นทางเสื่อมทราม",
    icon: "🩸",
    description: "การเปลี่ยนผ่านจากบริสุทธิ์สู่ความมืด",
    subTypes: ["innocence", "temptation", "descent", "acceptance", "legacy"],
  },
};

export const getCategoryDefinition = (categoryId) =>
  Object.values(CATEGORY_DEFINITIONS).find((category) => category.id === categoryId) || null;

export default {
  TONE_TYPES,
  INTENSITY_LEVELS,
  CATEGORY_DEFINITIONS,
  getCategoryDefinition,
};
