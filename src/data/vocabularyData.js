/**
 * Vocabulary Data Module
 *
 * เก็บข้อมูลคำศัพท์สำหรับ Thesaurus/Vocabulary feature
 * แยกออกจาก App.jsx เพื่อให้สามารถ:
 * 1. Lazy Load ได้ (โหลดเฉพาะตอนใช้งาน)
 * 2. แยกหมวดหมู่ได้ชัดเจน (เช่น general vs mature content)
 * 3. ขยายข้อมูลได้ง่ายในอนาคต
 *
 * Usage:
 *   import { getWordCategories, getAftermathTags, CATEGORY_TYPES } from './data/vocabularyData';
 *   const vocab = await getWordCategories('gold'); // Lazy load specific category
 *
 * @format
 */

// === CATEGORY TYPES ===
export const CATEGORY_TYPES = {
  IRON: "iron", // Intense/Raw content
  GOLD: "gold", // Romantic/Elegant content
};

// === WORD CATEGORIES (Erotic Vocabulary) ===
const WORD_CATEGORIES = {
  iron: {
    Actions: [
      "ตอกอัด",
      "กระทุ้ง",
      "บดขยี้",
      "จิกเกร็ง",
      "รัดคอ",
      "กระแทกสวน",
      "ขยี้เม็ดเสียว",
      "กระชากผม",
      "ฝังเขี้ยว",
      "บี้ติ่งเสียว",
    ],
    Anatomy: [
      "รูร่าน",
      "หี",
      "ควย",
      "หัวเห็ด",
      "ร่องแฉะ",
      "ปากมดลูก",
      "กลีบเนื้อบวมเป่ง",
      "น้ำเงี่ยน",
      "หลืบเสียว",
      "ผนังมดลูก",
    ],
    Dialogue: [
      "อีร่าน",
      "อมซะ",
      "ชอบไหม",
      "แตกใส่หน้า",
      "เป็นหมาของกู",
      "เลียให้สะอาด",
      "อยากโดนอีกเหรอ",
      "ร้องออกมาดังๆ",
    ],
  },
  gold: {
    Actions: [
      "สอดใส่",
      "รุกราน",
      "โอบกอด",
      "จุมพิต",
      "คลอเคลีย",
      "แทรกซึม",
      "ร่ายมนตร์",
      "ประทับจูบ",
      "สัมผัสแผ่ว",
      "กระซิบแผ่ว",
    ],
    Anatomy: [
      "กลีบเนื้อ",
      "ลำรัก",
      "ช่องทางนุ่ม",
      "ยอดอก",
      "ความเป็นสาว",
      "ถ้ำลึกลับ",
      "น้ำหวาน",
      "เกสร",
      "กายสาว",
      "บัวงาม",
    ],
    Dialogue: [
      "รักคุณ",
      "เป็นของฉัน",
      "งดงาม",
      "ปรารถนา",
      "ยอดรัก",
      "ร่วมเป็นหนึ่งเดียว",
      "คนดีของผม",
      "ขอบคุณนะ",
    ],
  },
};

// === AFTERMATH TAGS ===
const AFTERMATH_TAGS = [
  { label: "Sore", value: "ร่างกายระบมจากการถูกกระแทกซ้ำๆ" },
  { label: "Marks", value: "รอยนิ้วมือสีแดงเข้มและรอยฟันยังคงประทับเด่นชัด" },
  { label: "Messy", value: "คราบน้ำรักขาวขุ่นเปรอะเปื้อนตามหน้าขา" },
  { label: "The Drop", value: "ภาวะความดิ่งลึกเข้าจู่โจมหลังพายุสงบ" },
];

// === GETTER FUNCTIONS ===

/**
 * Get all word categories (สำหรับ synchronous use)
 * @returns {Object} All word categories
 */
export const getAllWordCategories = () => WORD_CATEGORIES;

/**
 * Get word category by type
 * @param {string} categoryType - 'iron' or 'gold'
 * @returns {Object|null} Category data or null if not found
 */
export const getWordCategory = (categoryType) => {
  return WORD_CATEGORIES[categoryType] || null;
};

/**
 * Get all aftermath tags
 * @returns {Array} Array of aftermath tag objects
 */
export const getAftermathTags = () => AFTERMATH_TAGS;

/**
 * Async loader for future expansion (e.g., loading from JSON files or API)
 * Currently just wraps sync function in Promise for consistency
 * @param {string} categoryType - Category to load
 * @returns {Promise<Object>} Word category data
 */
export const loadWordCategoryAsync = async (categoryType) => {
  // Simulate async loading (useful for future JSON file imports)
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(getWordCategory(categoryType));
    }, 0); // Immediate resolve, but async pattern ready
  });
};

// === DEFAULT EXPORTS ===
export default {
  WORD_CATEGORIES,
  AFTERMATH_TAGS,
  CATEGORY_TYPES,
  getAllWordCategories,
  getWordCategory,
  getAftermathTags,
  loadWordCategoryAsync,
};
