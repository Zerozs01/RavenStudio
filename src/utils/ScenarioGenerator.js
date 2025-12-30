/**
 * ScenarioGenerator.js
 * Logic สำหรับสุ่ม Scenario เพื่อใช้ในการฝึกเขียนหรือแก้ Writer's Block
 *
 * Phase 1: ใช้ Hardcoded Data
 * Phase 2: จะเปลี่ยนไปดึงข้อมูลจาก VocabularyStore
 *
 * Data Structure based on Crow's Writing Framework:
 * - roles: บทบาทตัวละคร
 * - moods: อารมณ์/สภาวะจิตใจ
 * - constraints: เงื่อนไข/ข้อจำกัด
 * - settings: สถานที่/บรรยากาศ
 * - sensory: จุดโฟกัสทางผัสสะ (File 5: Non-Verbal Communication)
 * - twists: จุดพลิกผัน/ความขัดแย้ง (File 3: Emotional Dynamics)
 * - endings: ธีมตอนจบ (File 7: Endings & Emotional Resolution)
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
    "ทาสหนี้ที่ไม่เหลืออะไร",
    "จอมปลอมตัวที่กำลังจะถูกเปิดโปง",
    "อดีตคนรักที่กลับมา",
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
    "หมดหวังจนไม่สนอะไร",
    "อิจฉาจนบ้าคลั่ง",
    "ซ่อนความกลัวไว้ใต้ความเย็นชา",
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
    "ใช้มือข้างที่ไม่ถนัด",
    "ห้ามใช้คำพูด",
    "ต้องสลับบทบาท",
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
    "ห้องน้ำสาธารณะ",
    "รถยนต์ที่จอดในที่มืด",
    "ห้องเปลี่ยนเสื้อผ้าหลังเวที",
    "ชั้นดาดฟ้าตอนกลางคืน",
  ],

  // === CROW'S ADDITIONS ===

  // Sensory Focus (File 5: Non-Verbal Communication & Sensory Details)
  sensory: [
    "กลิ่นเหงื่อผสมน้ำหอมราคาแพง",
    "กลิ่นคาวเลือดจางๆ",
    "เสียงเนื้อกระทบเนื้อที่หยาบโลน",
    "เสียงลมหายใจที่สั่นเครือ",
    "ความเย็นเฉียบของโลหะที่กดลงบนผิว",
    "ความเหนียวเหนอะหนะของเหงื่อ",
    "ร้อนผ่าวเหมือนเป็นไข้",
    "เย็นยะเยือกจนขนลุก",
    "สัมผัสหยาบของเชือก",
    "ความนุ่มของผ้าไหมที่รัดแน่น",
    "รสชาติเค็มของน้ำตา",
    "กลิ่นควันบุหรี่เจือจางในห้อง",
    "เสียงกรีดร้องที่ถูกกลืน",
    "สัมผัสเย็นชื้นของน้ำ",
  ],

  // Taboo / Twist (File 3: Emotional Dynamics)
  twists: [
    "มีคนแอบดูอยู่ (Public Risk)",
    "ครางชื่อผิดออกมา (Wrong Name)",
    "ต้องเสร็จก่อนใครจะมาเห็น (Time Limit)",
    "มีแผลสดที่ต้องระวัง (Injury)",
    "กล้องวงจรปิดกำลังบันทึก (Recording)",
    "ต้องแกล้งทำเป็นปกติต่อหน้าคนอื่น (Public Facade)",
    "ห้ามเสร็จ (Denial)",
    "ร้องไห้ระหว่างทำ (Tears)",
    "กระจกสะท้อนให้เห็นทุกอย่าง (Mirror)",
    "อยู่ในที่สาธารณะที่เสี่ยง (Public Place)",
    "มีคนที่ทั้งสองรู้จักอยู่ใกล้ๆ (Familiar Presence)",
    "หลังจากทะเลาะกันอย่างรุนแรง (Post-Fight)",
    "อีกฝ่ายไม่รู้ตัวว่าถูกบันทึก (Hidden Camera)",
    "มีคนโทรมาระหว่างทำ (Interruption)",
  ],

  // Ending Theme (File 7: Endings & Emotional Resolution)
  endings: [
    "วนกลับมาที่เดิม (Toxic Cycle)",
    "ถูกทิ้งขว้างเหมือนขยะ (Discarded)",
    "ความสุขสมที่บริสุทธิ์ (Pure Bliss)",
    "ความว่างเปล่าหลังพายุสงบ (Empty Void)",
    "เกลียดตัวเองที่ชอบมัน (Self-Loathing)",
    "อยากมากกว่านี้ (Wanting More)",
    "สิ้นหวังแต่หนีไม่ได้ (Trapped)",
    "รู้สึกผิดแต่ไม่เสียใจ (Guilty Pleasure)",
    "เหลือแค่ความเงียบ (Silence)",
    "หลงรักโดยไม่ทันตั้งตัว (Unexpected Love)",
    "ร่างกายหายแต่ใจยังติด (Afterglow)",
    "ตาย/หมดสติ (Unconscious)",
    "สาบานว่าจะไม่ทำอีก (แต่โกหก)",
    "เริ่มเห็นอีกฝ่ายเป็นมนุษย์ (Humanization)",
  ],
};

/**
 * สุ่มค่าจาก Array
 */
const getRandom = (array) => array[Math.floor(Math.random() * array.length)];

/**
 * Generate Full Scenario Block (ครบทุกหมวด - สำหรับนักล่าตัวจริง)
 * @returns {string} HTML String สำหรับ Tiptap
 */
export const generateScenarioBlock = () => {
  const role = getRandom(DATA_POOL.roles);
  const mood = getRandom(DATA_POOL.moods);
  const constraint = getRandom(DATA_POOL.constraints);
  const setting = getRandom(DATA_POOL.settings);
  const sensory = getRandom(DATA_POOL.sensory);
  const twist = getRandom(DATA_POOL.twists);
  const ending = getRandom(DATA_POOL.endings);

  return `
    <blockquote>
      <p><strong>🎲 Scenario Gacha — Full Hunt Mode</strong></p>
      <ul>
        <li><strong>🎭 Role:</strong> ${role}</li>
        <li><strong>💭 Mood:</strong> ${mood}</li>
        <li><strong>⛓️ Condition:</strong> ${constraint}</li>
        <li><strong>🏚️ Setting:</strong> ${setting}</li>
        <li><strong>👁️ Sensory Focus:</strong> ${sensory}</li>
        <li><strong>⚡ Twist:</strong> ${twist}</li>
        <li><strong>🌙 Ending Theme:</strong> ${ending}</li>
      </ul>
      <p><em>...เริ่มล่าได้เลย...</em></p>
    </blockquote>
    <p></p>
  `;
};

/**
 * Generate Quick Scenario (เฉพาะ Role + Mood + Setting)
 * @returns {string} HTML String สำหรับ Tiptap
 */
export const generateQuickScenario = () => {
  const role = getRandom(DATA_POOL.roles);
  const mood = getRandom(DATA_POOL.moods);
  const setting = getRandom(DATA_POOL.settings);

  return `
    <blockquote>
      <p><strong>⚡ Quick Hunt:</strong></p>
      <p><strong>${role}</strong> — ${mood}</p>
      <p><em>@ ${setting}</em></p>
      <p></p>
    </blockquote>
    <p></p>
  `;
};

/**
 * Generate Core Scenario (4 หมวดหลัก ไม่มี Crow's Additions)
 * @returns {string} HTML String สำหรับ Tiptap
 */
export const generateCoreScenario = () => {
  const role = getRandom(DATA_POOL.roles);
  const mood = getRandom(DATA_POOL.moods);
  const constraint = getRandom(DATA_POOL.constraints);
  const setting = getRandom(DATA_POOL.settings);

  return `
    <blockquote>
      <p><strong>🎲 Scenario Gacha — Basic Hunt</strong></p>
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
 * Get all data pools (สำหรับใช้ใน Phase 2 - Custom Pool)
 */
export const getDataPool = () => DATA_POOL;

/**
 * Get available categories
 */
export const getCategories = () => Object.keys(DATA_POOL);
