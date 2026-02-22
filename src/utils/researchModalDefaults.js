export const RESEARCH_FOLDER_COLORS = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#eab308",
  "#84cc16",
  "#22c55e",
  "#10b981",
  "#14b8a6",
  "#06b6d4",
  "#0ea5e9",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
  "#ec4899",
  "#f43f5e",
  "#6b7280",
];

export const createEmptyPropertiesPopup = () => ({
  visible: false,
  item: null,
  sourceUrl: "",
  artistUrl: "",
  notes: "",
});

export const createEmptyFileRenameModal = () => ({
  visible: false,
  file: null,
  newName: "",
});

export const createEmptyExportModal = () => ({
  visible: false,
  items: [],
  type: "file",
});

export const createEmptyRenameModal = () => ({
  visible: false,
  folder: null,
  newName: "",
});

export const createEmptyPropertiesModal = () => ({
  visible: false,
  folder: null,
  stats: null,
});

export const createEmptySubFolderModal = () => ({
  visible: false,
  parentFolder: null,
  name: "",
});

export const createEmptyTagEditorModal = () => ({
  visible: false,
  file: null,
  tags: [],
});

export const createEmptyColorPickerModal = () => ({
  visible: false,
  folder: null,
  color: null,
});
