export const SHAPE_TOOL_IDS = [
  'shape_rect',
  'shape_line',
  'shape_arrow',
  'shape_circle',
  'shape_triangle',
  'shape_hexagon',
];

export const DRAW_CREATE_TOOLS = [
  ...SHAPE_TOOL_IDS,
  'frame',
  'timeline',
  'metrics_ribbon',
  'text',
  'note',
];

// Ordered by n8n sticky note colors first (Yellow, Orange, Red, Green, Blue, Purple, Gray),
// followed by RavenStudio's additional palette colors.
export const CANVAS_NOTE_COLOR_SWATCHES = [
  '#f59e0b',
  '#CA7C4C',
  '#ef4444',
  '#10b981',
  '#38bdf8',
  '#8b5cf6',
  '#6b7280',
  '#CFB580',
  '#578088',
  '#74948C',
  '#864E3E',
  '#ec4899',
];

export const EDGE_DASH_PATTERNS = {
  solid: undefined,
  dashed: '10 6',
  shortDash: '5 4',
  dotted: '1.5 4.5',
};

export const EDGE_STYLES = {
  dolphinGray: { stroke: '#74948C', label: 'Dolphin Gray', dashed: false },
  steelTeal: { stroke: '#578088', label: 'Steel Teal', dashed: false },
  frenchBeige: { stroke: '#CFB580', label: 'French Beige', dashed: false },
  copperRed: { stroke: '#CA7C4C', label: 'Copper Red', dashed: false },
  milkChocolate: { stroke: '#864E3E', label: 'Milk Chocolate', dashed: false },
  red: { stroke: '#ef4444', label: 'Red', dashed: false },
  crimson: { stroke: '#dc143c', label: 'Crimson', dashed: false },
  orange: { stroke: '#f97316', label: 'Orange', dashed: false },
  amber: { stroke: '#f59e0b', label: 'Amber', dashed: false },
  yellow: { stroke: '#eab308', label: 'Yellow', dashed: false },
  green: { stroke: '#22c55e', label: 'Green', dashed: false },
  blue: { stroke: '#3b82f6', label: 'Blue', dashed: false },
  purple: { stroke: '#a855f7', label: 'Purple', dashed: false },
  white: { stroke: '#ffffff', label: 'White', dashed: false },
  gray: { stroke: '#6b7280', label: 'Gray', dashed: false },
};

export const RELATIONSHIP_PRESETS = {
  lovers: {
    stroke: '#CA7C4C',
    label: '❤️ Lovers',
    dashed: false,
    strokeWidth: 3,
    description: 'รักแท้ / คู่รัก',
  },
  soulmates: {
    stroke: '#CFB580',
    label: '💕 Soulmates',
    dashed: false,
    strokeWidth: 3,
    animated: true,
    description: 'คู่แท้ / ชะตากรรม',
  },
  enemies: {
    stroke: '#864E3E',
    label: '⚔️ Enemies',
    dashed: true,
    strokeWidth: 2,
    description: 'ศัตรู / เกลียดชัง',
  },
  rivals: {
    stroke: '#CA7C4C',
    label: '🔥 Rivals',
    dashed: true,
    strokeWidth: 2,
    description: 'คู่แข่ง / ปรปักษ์',
  },
  secret: {
    stroke: '#578088',
    label: '🌙 Secret',
    dashed: true,
    strokeWidth: 2,
    animated: true,
    description: 'ความลับ / FWB',
  },
  lust: {
    stroke: '#CA7C4C',
    label: '💋 Lust',
    dashed: true,
    strokeWidth: 2,
    description: 'ตัณหา / ใคร่',
  },
  family: {
    stroke: '#578088',
    label: '👨‍👩‍👧 Family',
    dashed: false,
    strokeWidth: 2,
    description: 'ครอบครัว / สายเลือด',
  },
  alliance: {
    stroke: '#74948C',
    label: '🤝 Alliance',
    dashed: false,
    strokeWidth: 2,
    description: 'พันธมิตร / ร่วมมือ',
  },
  master: {
    stroke: '#578088',
    label: '👑 Master/Slave',
    dashed: false,
    strokeWidth: 2,
    description: 'เจ้านาย / บริวาร',
  },
  betrayal: {
    stroke: '#864E3E',
    label: '🗡️ Betrayal',
    dashed: true,
    strokeWidth: 2,
    description: 'หักหลัง / ทรยศ',
  },
};

export const getMiniMapNodeColor = (node) => {
  switch (node.type) {
    case 'characterNode':
      return '#578088'; // Steel Teal
    case 'placeNode':
      return '#864E3E'; // Milk Chocolate
    case 'sceneNode':
      return '#CA7C4C'; // Copper Red
    case 'textNode':
      return '#CFB580'; // Light French Beige
    case 'imageNode':
      return '#74948C'; // Dolphin Gray
    case 'frameNode':
      return '#38bdf8'; // Sky Blue
    case 'timelineNode':
      return '#f59e0b'; // Amber
    case 'metricsRibbonNode':
      return '#8b5cf6'; // Violet
    default:
      return '#578088';
  }
};

