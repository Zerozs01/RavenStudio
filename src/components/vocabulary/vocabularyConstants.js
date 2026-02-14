import {
  Crown,
  Flame,
  MessageCircle,
  Moon,
  Sparkles,
  Volume2,
  Zap,
} from "lucide-react";

export const CUSTOM_WORDS_STORAGE_KEY = "raven:vocabulary:custom_words";

export const CATEGORY_ICONS = {
  anatomy: Flame,
  sensory: Volume2,
  actions: Zap,
  dialogue: MessageCircle,
  atmosphere: Moon,
  response: Sparkles,
  power_dynamics: Crown,
};

export const INTENSITY_COLORS = {
  1: "bg-green-500",
  2: "bg-lime-500",
  3: "bg-yellow-500",
  4: "bg-orange-500",
  5: "bg-red-500",
};

export const INTENSITY_LABELS = {
  1: "Subtle",
  2: "Mild",
  3: "Moderate",
  4: "Intense",
  5: "Extreme",
};

export const TONE_OPTIONS = [
  { id: "gold", label: "Gold", color: "text-amber-400 bg-amber-900/30" },
  { id: "iron", label: "Iron", color: "text-red-400 bg-red-900/30" },
  { id: "all", label: "All", color: "text-gray-400 bg-gray-800/50" },
];

export const createVocabularyDraft = ({
  activeTone = "gold",
  activeCategory = "actions",
} = {}) => {
  const normalizedTone = activeTone === "all" ? "gold" : activeTone;

  return {
    word: "",
    tone: normalizedTone,
    intensity: 3,
    category: activeCategory,
    subType: normalizedTone,
    tags: [],
  };
};
