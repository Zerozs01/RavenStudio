/**
 * ScenarioGenerator.js
 * Logic สำหรับสุ่ม Scenario เพื่อใช้ในการฝึกเขียนหรือแก้ Writer's Block
 *
 * Phase 1: ใช้ Hardcoded Data
 * Phase 2: จะเปลี่ยนไปดึงข้อมูลจาก VocabularyStore
 *
 * @format
 */

// ข้อมูลตั้งต้นสำหรับการสุ่ม (Hardcoded - Phase 1)
const DATA_POOL = {
  roles: [
    "เลขาหน้าห้องผู้เคร่งขรึม",
    "เชลยศึกสาวผู้หยิ่งทะนง",
    "เพื่อนสมัยเด็กที่แอบรัก",
    "หุ่นยนต์รับใช้ที่ระบบรวน",
    "นักล่าค่าหัวสาว",
    "คุณหนูผู้ตกอับ",
    "นักบวชหนุ่มผู้บริสุทธิ์",
    "จอมโจรสาวผู้ลึกลับ",
    "เจ้าชายต่างแดนผู้เย็นชา",
    "แม่มดที่ถูกสาป",
    "อัศวินผู้ภักดีต่อราชสำนัก",
    "หมอสาวผู้ใจเย็น",
  ],
  moods: [
    "ขัดขืนด้วยความรังเกียจ",
    "จำยอมด้วยหนี้สิน",
    "ยั่วยวนอย่างเยือกเย็น",
    "สติหลุดจากยา",
    "โกรธเกรี้ยวแต่ร่างกายทรยศ",
    "ไร้เดียงสาจนน่ารังแก",
    "มึนเมาจนลืมตัว",
    "อ่อนแอจากความเจ็บป่วย",
    "ยินยอมแต่เสแสร้ง",
    "กระหายความรัก",
    "เปราะบางจนต้องพึ่งพา",
    "แข็งแกร่งแต่แอบอ่อนไหว",
  ],
  constraints: [
    "ปิดตา (Blindfold)",
    "ห้ามส่งเสียง (Silent Mode)",
    "มัดมือไพล่หลัง (Bound)",
    "ใช้ได้แค่ปลายนิ้ว",
    "ห้ามสัมผัสตัวเอง",
    "ต้องพูดทุกความรู้สึก",
    "ห้ามมองตา",
    "ต้องขออนุญาตก่อนทุกครั้ง",
    "มีคนเฝ้าดูอยู่",
    "มีเวลาจำกัด",
    "ต้องแกล้งทำเป็นไม่สนใจ",
    "Roleplay เป็นสัตว์เลี้ยง",
  ],
  settings: [
    "ในห้องนอนของเจ้านาย",
    "ห้องขังใต้ดินของปราสาท",
    "คฤหาสน์ร้างกลางคืนพายุ",
    "รถไฟหรูหราข้ามยุโรป",
    "ห้องประชุมของบริษัท",
    "โรงแรมชั้นกลางที่ไม่มีใครรู้จัก",
    "ห้องพักในตึกเก่า",
    "บนเรือสำราญกลางทะเล",
    "ในป่าลึกที่ไกลผู้คน",
    "วิหารโบราณที่ถูกทิ้งร้าง",
  ],
};

/**
 * สุ่มค่าจาก Array
 */
const getRandom = (array) => array[Math.floor(Math.random() * array.length)];

/**
 * Generate Scenario Block สำหรับใส่ใน Editor
 * @returns {string} HTML String สำหรับ Tiptap
 */
export const generateScenarioBlock = () => {
  const role = getRandom(DATA_POOL.roles);
  const mood = getRandom(DATA_POOL.moods);
  const constraint = getRandom(DATA_POOL.constraints);
  const setting = getRandom(DATA_POOL.settings);

  // Return เป็น HTML String เพื่อให้ Tiptap Render ได้เลย
  // ใช้ Blockquote เพื่อความสวยงามและแบ่งแยกจากเนื้อหาปกติ
  return `
    <blockquote>
      <p><strong>🎲 Scenario Gacha Result:</strong></p>
      <ul>
        <li><strong>Role:</strong> ${role}</li>
        <li><strong>Mood:</strong> ${mood}</li>
        <li><strong>Condition:</strong> ${constraint}</li>
        <li><strong>Setting:</strong> ${setting}</li>
      </ul>
      <p><em>...เริ่มเขียนที่นี่...</em></p>
    </blockquote>
    <p></p>
  `;
};

/**
 * Generate Simple Scenario (เฉพาะ Role + Mood)
 * @returns {string} HTML String สำหรับ Tiptap
 */
export const generateQuickScenario = () => {
  const role = getRandom(DATA_POOL.roles);
  const mood = getRandom(DATA_POOL.moods);

  return `
    <blockquote>
      <p><strong>🎲 Quick Scenario:</strong></p>
      <p><strong>${role}</strong> — ${mood}</p>
      <p><em>...เริ่มเขียนที่นี่...</em></p>
    </blockquote>
    <p></p>
  `;
};

/**
 * Get all data pools (สำหรับใช้ใน Phase 2 - Custom Pool)
 */
export const getDataPool = () => DATA_POOL;
