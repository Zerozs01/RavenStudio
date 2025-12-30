/**
 * ScenarioGenerator.js
 * Logic สำหรับสุ่ม Scenario เพื่อใช้ในการฝึกเขียนหรือแก้ Writer's Block
 * Updated: Crow's Hardcore Edition (7 Categories + Sadist Mode)
 *
 * Phase 1: Hardcoded Data
 * Phase 2: Sync with VocabularyStore
 *
 * @format
 */

const DATA_POOL = {
  // 🎭 Role: ใครคือเหยื่อหรือคู่ซ้อมของคุณ?
  roles: [
    // Standard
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
    // ⚔️ Hardcore / Sadist Additions
    "สายลับสาวที่ถูกจับได้ระหว่างภารกิจ",
    "นางแบบชื่อดังที่ถูกแบล็คเมล์ด้วยคลิปหลุด",
    "นักโทษหญิงหมายเลข 042 (ไร้ชื่อ)",
    "อดีตผู้คุมกฎที่ถูกปลดเป็นทาส",
    "ตุ๊กตายางที่มีวิญญาณสิงสู่ (Living Doll)",
    "ทาสหนี้ที่ไม่เหลืออะไร",
    "จอมปลอมตัวที่กำลังจะถูกเปิดโปง",
    "อดีตคนรักที่กลับมา",
  ],

  // 💭 Mood: สภาวะจิตใจของเธอเป็นอย่างไร?
  moods: [
    // Standard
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
    // ⚔️ Hardcore / Sadist Additions
    "หวาดกลัวสุดขีดจนตัวสั่น (Primal Fear)",
    "แตกสลายและว่างเปล่า (Broken / Mind-Break)",
    "เกลียดชังแต่ร่างกายทรยศ (Betrayal of Body)",
    "เสพติดความเจ็บปวด (Masochistic Bliss)",
    "ภาวะจำยอมที่ไร้ทางสู้ (Total Resignation)",
    "หมดหวังจนไม่สนอะไร",
    "อิจฉาจนบ้าคลั่ง",
    "ซ่อนความกลัวไว้ใต้ความเย็นชา",
  ],

  // ⛓️ Condition: เงื่อนไขการเล่น (Play Style / Kink)
  constraints: [
    // Standard
    "ปิดตา (Blindfold)",
    "ห้ามส่งเสียง (Silent Mode)",
    "มัดมือไพล่หลัง (Bound)",
    "ใช้ได้แค่ปลายนิ้ว",
    "ห้ามสัมผัสตัวเอง",
    "ต้องพูดทุกความรู้สึก",
    "ห้ามมองตา",
    "ต้องขออนุญาตก่อนทุกครั้ง",
    // ⚔️ Hardcore / Sadist Additions
    "Breath Play (บีบคอ/จำกัดอากาศ)",
    "Sensory Deprivation (ปิดตา+ปิดหู+มัดปาก)",
    "Pain Focus (เน้นการฟาด/ตี)",
    "Pet Play (สวมปลอกคอและจูง)",
    "Edging Torture (ทรมานห้ามเสร็จ 30 นาที)",
    "Verbal Degradation (บังคับให้ด่าตัวเอง)",
    "ใช้มือข้างที่ไม่ถนัด",
    "ห้ามใช้คำพูด",
    "ต้องสลับบทบาท",
  ],

  // 🏚️ Setting: สถานที่และบรรยากาศ (Crow File 1)
  settings: [
    "ห้องทำงานที่ล็อคประตูแน่นหนา",
    "ห้องขังใต้ดินที่อับชื้น",
    "โรงพยาบาลร้าง",
    "ห้องน้ำสาธารณะที่สกปรก",
    "ห้องนอนหรูหราแต่เย็นเฉียบ",
    "หลังเวทีการแสดง",
    "คฤหาสน์ร้างกลางคืนพายุ",
    "รถไฟหรูหราข้ามยุโรป",
    "ห้องประชุมของบริษัท",
    "โรงแรมชั้นกลางที่ไม่มีใครรู้จัก",
    "บนเรือสำราญกลางทะเล",
    "ในป่าลึกที่ไกลผู้คน",
    "วิหารโบราณที่ถูกทิ้งร้าง",
    "รถยนต์ที่จอดในที่มืด",
    "ชั้นดาดฟ้าตอนกลางคืน",
  ],

  // 👁️ Sensory: จุดโฟกัสทางผัสสะ (Crow File 5)
  sensory: [
    "กลิ่นคาวเลือดจางๆ ผสมน้ำหอม",
    "เสียงเนื้อกระทบเนื้อที่หยาบโลน",
    "ความเย็นเฉียบของโซ่โลหะ",
    "รสเค็มปร่าของเหงื่อและน้ำตา",
    "เสียงลมหายใจที่ขาดห้วงเหมือนคนจมน้ำ",
    "ภาพใบหน้าที่บิดเบี้ยวด้วยความสุขปนเจ็บ",
    "กลิ่นเหงื่อผสมน้ำหอมราคาแพง",
    "สัมผัสหยาบของเชือก",
    "ความนุ่มของผ้าไหมที่รัดแน่น",
    "รสชาติเค็มของน้ำตา",
    "กลิ่นควันบุหรี่เจือจางในห้อง",
    "เสียงกรีดร้องที่ถูกกลืน",
    "สัมผัสเย็นชื้นของน้ำ",
    "ร้อนผ่าวเหมือนเป็นไข้",
    "เย็นยะเยือกจนขนลุก",
  ],

  // ⚡ Twist: จุดพลิกผันหรือสิ่งต้องห้าม (Crow File 3)
  twists: [
    "กล้องวงจรปิดกำลังบันทึกภาพ",
    "มีคนเดินผ่านหน้าห้อง/เคาะประตู",
    "ห้ามใช้อุปกรณ์ช่วย (มือเปล่าเท่านั้น)",
    "ต้องเสร็จภายใน 5 นาที (Time Limit)",
    "ครางชื่อผิด (เรียกชื่อแฟนเก่า)",
    "บังคับให้มองกระจกตลอดเวลา",
    "มีคนแอบดูอยู่ (Public Risk)",
    "มีแผลสดที่ต้องระวัง (Injury)",
    "ต้องแกล้งทำเป็นปกติต่อหน้าคนอื่น (Public Facade)",
    "ห้ามเสร็จ (Denial)",
    "ร้องไห้ระหว่างทำ (Tears)",
    "อยู่ในที่สาธารณะที่เสี่ยง (Public Place)",
    "มีคนที่ทั้งสองรู้จักอยู่ใกล้ๆ (Familiar Presence)",
    "หลังจากทะเลาะกันอย่างรุนแรง (Post-Fight)",
    "มีคนโทรมาระหว่างทำ (Interruption)",
  ],

  // 🌙 Ending: ธีมตอนจบ (Crow File 7)
  endings: [
    "Discarded Object (ถูกทิ้งขว้างเหมือนขยะ)",
    "Toxic Cycle (วนกลับมาเสพติดความเจ็บปวด)",
    "Broken Doll (นอนนิ่งไร้การตอบสนอง)",
    "Stockholm Syndrome (จูบขอบคุณผู้กระทำ)",
    "Empty Void (ร้องไห้ไร้เสียงหลังพายุสงบ)",
    "Pure Bliss (ความสุขสมที่บริสุทธิ์)",
    "Self-Loathing (เกลียดตัวเองที่ชอบมัน)",
    "Wanting More (อยากมากกว่านี้)",
    "Trapped (สิ้นหวังแต่หนีไม่ได้)",
    "Guilty Pleasure (รู้สึกผิดแต่ไม่เสียใจ)",
    "Silence (เหลือแค่ความเงียบ)",
    "Unexpected Love (หลงรักโดยไม่ทันตั้งตัว)",
    "Afterglow (ร่างกายหายแต่ใจยังติด)",
    "Unconscious (ตาย/หมดสติ)",
    "Fake Promise (สาบานว่าจะไม่ทำอีก แต่โกหก)",
    "Humanization (เริ่มเห็นอีกฝ่ายเป็นมนุษย์)",
  ],
};

const getRandom = (array) => array[Math.floor(Math.random() * array.length)];

/**
 * ฟังก์ชันสุ่มแบบจัดเต็ม (7 Categories) - Dark Hunt Mode
 */
export const generateScenarioBlock = () => {
  const role = getRandom(DATA_POOL.roles);
  const mood = getRandom(DATA_POOL.moods);
  const constraint = getRandom(DATA_POOL.constraints);
  const setting = getRandom(DATA_POOL.settings);
  const sensory = getRandom(DATA_POOL.sensory);
  const twist = getRandom(DATA_POOL.twists);
  const ending = getRandom(DATA_POOL.endings);

  // Inline HTML - no whitespace to prevent empty list items
  return `<blockquote><p><strong>🎲 Dark Scenario Gacha — Full Hunt Mode</strong></p><ul><li>🎭 <strong>Role:</strong> ${role}</li><li>💭 <strong>Mood:</strong> ${mood}</li><li>⛓️ <strong>Condition:</strong> ${constraint}</li><li>🏚️ <strong>Setting:</strong> ${setting}</li><li>👁️ <strong>Sensory:</strong> ${sensory}</li><li>⚡ <strong>Twist:</strong> ${twist}</li><li>🌙 <strong>Ending:</strong> ${ending}</li></ul><p><em>...Begin the hunt...</em></p></blockquote><p></p>`;
};

/**
 * ฟังก์ชันสุ่มแบบด่วน (Quick Mode - Role + Mood + Setting)
 */
export const generateQuickScenario = () => {
  const role = getRandom(DATA_POOL.roles);
  const mood = getRandom(DATA_POOL.moods);
  const setting = getRandom(DATA_POOL.settings);

  // Inline HTML - no whitespace
  return `<blockquote><p><strong>⚡ Quick Hunt:</strong></p><p><strong>${role}</strong> — ${mood}</p><p><em>@ ${setting}</em></p></blockquote><p></p>`;
};

/**
 * ฟังก์ชันสุ่ม Core (4 หมวดพื้นฐาน)
 */
export const generateCoreScenario = () => {
  const role = getRandom(DATA_POOL.roles);
  const mood = getRandom(DATA_POOL.moods);
  const constraint = getRandom(DATA_POOL.constraints);
  const setting = getRandom(DATA_POOL.settings);

  // Inline HTML - no whitespace
  return `<blockquote><p><strong>🎲 Scenario Gacha — Basic Hunt</strong></p><ul><li><strong>Role:</strong> ${role}</li><li><strong>Mood:</strong> ${mood}</li><li><strong>Condition:</strong> ${constraint}</li><li><strong>Setting:</strong> ${setting}</li></ul><p><em>...เริ่มเขียนที่นี่...</em></p></blockquote><p></p>`;
};

// เตรียมไว้สำหรับ Phase 2 (Sync with VocabularyStore)
export const getDataPool = () => DATA_POOL;
export const getCategories = () => Object.keys(DATA_POOL);
