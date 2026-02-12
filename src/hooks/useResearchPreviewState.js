import { useEffect, useMemo, useState } from "react";

const EMPTY_PROPERTIES_POPUP = {
  visible: false,
  item: null,
  sourceUrl: "",
  artistUrl: "",
  notes: "",
};

export const useResearchPreviewState = ({
  ipcRenderer,
  files,
  setFiles,
  selectedId,
  filteredContent,
  loadFiles,
  notifyVaultChange,
}) => {
  const [previewPanelOpen, setPreviewPanelOpen] = useState(true);
  const [panelWidth, setPanelWidth] = useState(500);
  const [compareSplit, setCompareSplit] = useState(50);
  const [pinnedItems, setPinnedItems] = useState([]);
  const [propertiesPopup, setPropertiesPopup] = useState(EMPTY_PROPERTIES_POPUP);

  const selectedItem = useMemo(() => {
    if (!selectedId) return null;

    const findItem = (items) => {
      for (const item of items) {
        if (item.id === selectedId) return item;
        if (item.type === "folder" && item.children) {
          const found = findItem(item.children);
          if (found) return found;
        }
      }
      return null;
    };

    return findItem(files) || filteredContent.find((item) => item.id === selectedId);
  }, [selectedId, files, filteredContent]);

  useEffect(() => {
    if (pinnedItems.length === 0) return;

    const findInArray = (arr, id) => {
      for (const item of arr) {
        if (item.id === id) return item;
        if (item.children) {
          const found = findInArray(item.children, id);
          if (found) return found;
        }
      }
      return null;
    };

    setPinnedItems((prev) =>
      prev.map((pinned) => {
        const found = findInArray(files, pinned.id);
        return found || pinned;
      })
    );
  }, [files, pinnedItems.length]);

  const handleUpdateRating = async (item, newRating) => {
    if (!item) return;

    const updateRecursive = (items) => {
      return items.map((entry) => {
        if (entry.id === item.id) return { ...entry, rating: newRating };
        if (entry.type === "folder" && entry.children) {
          return { ...entry, children: updateRecursive(entry.children) };
        }
        return entry;
      });
    };

    setFiles((prev) => updateRecursive(prev));

    try {
      const existingMeta =
        (await ipcRenderer.invoke("vault:loadResearchMeta", { itemPath: item.id })) || {};
      await ipcRenderer.invoke("vault:saveResearchMeta", {
        itemPath: item.id,
        meta: { ...existingMeta, rating: newRating },
      });
      notifyVaultChange();
    } catch (err) {
      console.error("Failed to save rating:", err);
    }
  };

  const handlePinItem = (item) => {
    if (pinnedItems.some((p) => p.id === item.id)) {
      setPinnedItems((prev) => prev.filter((p) => p.id !== item.id));
      return;
    }

    if (pinnedItems.length < 2) {
      setPinnedItems((prev) => [...prev, item]);
    }
  };

  const openPropertiesPopup = async (item) => {
    const meta = (await ipcRenderer.invoke("vault:loadResearchMeta", { itemPath: item.id })) || {};
    setPropertiesPopup({
      visible: true,
      item,
      sourceUrl: meta.sourceUrl || "",
      artistUrl: meta.artistUrl || "",
      notes: meta.notes || "",
    });
  };

  const saveProperties = async () => {
    if (!propertiesPopup.item) return;

    const existingMeta =
      (await ipcRenderer.invoke("vault:loadResearchMeta", { itemPath: propertiesPopup.item.id })) || {};
    const newMeta = {
      ...existingMeta,
      sourceUrl: propertiesPopup.sourceUrl,
      artistUrl: propertiesPopup.artistUrl,
      notes: propertiesPopup.notes,
    };

    await ipcRenderer.invoke("vault:saveResearchMeta", {
      itemPath: propertiesPopup.item.id,
      meta: newMeta,
    });

    setPropertiesPopup(EMPTY_PROPERTIES_POPUP);
    loadFiles();
    notifyVaultChange();
  };

  return {
    previewPanelOpen,
    setPreviewPanelOpen,
    panelWidth,
    setPanelWidth,
    compareSplit,
    setCompareSplit,
    pinnedItems,
    setPinnedItems,
    propertiesPopup,
    setPropertiesPopup,
    selectedItem,
    handleUpdateRating,
    handlePinItem,
    openPropertiesPopup,
    saveProperties,
  };
};

export default useResearchPreviewState;
