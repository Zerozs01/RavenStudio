export const EDGE_STYLES = {
  red: { stroke: '#ef4444', label: 'Red', dashed: false },
  crimson: { stroke: '#dc143c', label: 'Crimson', dashed: false },
  orange: { stroke: '#f97316', label: 'Orange', dashed: false },
  amber: { stroke: '#f59e0b', label: 'Amber', dashed: false },
  yellow: { stroke: '#eab308', label: 'Yellow', dashed: false },
  lime: { stroke: '#84cc16', label: 'Lime', dashed: false },
  green: { stroke: '#22c55e', label: 'Green', dashed: false },
  teal: { stroke: '#14b8a6', label: 'Teal', dashed: false },
  cyan: { stroke: '#06b6d4', label: 'Cyan', dashed: false },
  blue: { stroke: '#3b82f6', label: 'Blue', dashed: false },
  indigo: { stroke: '#6366f1', label: 'Indigo', dashed: false },
  purple: { stroke: '#a855f7', label: 'Purple', dashed: false },
  pink: { stroke: '#ec4899', label: 'Pink', dashed: false },
  rose: { stroke: '#f43f5e', label: 'Rose', dashed: false },
  white: { stroke: '#ffffff', label: 'White', dashed: false },
  gray: { stroke: '#6b7280', label: 'Gray', dashed: false },
};

export const RELATIONSHIP_PRESETS = {
  lovers: {
    stroke: '#ef4444',
    label: '❤️ Lovers',
    dashed: false,
    strokeWidth: 3,
    description: 'รักแท้ / คู่รัก',
  },
  soulmates: {
    stroke: '#f43f5e',
    label: '💕 Soulmates',
    dashed: false,
    strokeWidth: 3,
    animated: true,
    description: 'คู่แท้ / ชะตากรรม',
  },
  enemies: {
    stroke: '#1f2937',
    label: '⚔️ Enemies',
    dashed: true,
    strokeWidth: 2,
    description: 'ศัตรู / เกลียดชัง',
  },
  rivals: {
    stroke: '#f97316',
    label: '🔥 Rivals',
    dashed: true,
    strokeWidth: 2,
    description: 'คู่แข่ง / ปรปักษ์',
  },
  secret: {
    stroke: '#a855f7',
    label: '🌙 Secret',
    dashed: true,
    strokeWidth: 2,
    animated: true,
    description: 'ความลับ / FWB',
  },
  lust: {
    stroke: '#ec4899',
    label: '💋 Lust',
    dashed: true,
    strokeWidth: 2,
    description: 'ตัณหา / ใคร่',
  },
  family: {
    stroke: '#3b82f6',
    label: '👨‍👩‍👧 Family',
    dashed: false,
    strokeWidth: 2,
    description: 'ครอบครัว / สายเลือด',
  },
  alliance: {
    stroke: '#06b6d4',
    label: '🤝 Alliance',
    dashed: false,
    strokeWidth: 2,
    description: 'พันธมิตร / ร่วมมือ',
  },
  master: {
    stroke: '#6366f1',
    label: '👑 Master/Slave',
    dashed: false,
    strokeWidth: 2,
    description: 'เจ้านาย / บริวาร',
  },
  betrayal: {
    stroke: '#7c3aed',
    label: '🗡️ Betrayal',
    dashed: true,
    strokeWidth: 2,
    description: 'หักหลัง / ทรยศ',
  },
};

export const getMiniMapNodeColor = (node) => {
  switch (node.type) {
    case 'characterNode':
      return '#6366f1';
    case 'placeNode':
      return '#10b981';
    case 'sceneNode':
      return '#f59e0b';
    case 'textNode':
      return '#fbbf24';
    case 'imageNode':
      return '#ec4899';
    default:
      return '#666';
  }
};
