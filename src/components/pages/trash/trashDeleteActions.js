export const confirmTrashAction = async ({
  ipcRenderer,
  message,
  onConfirm,
  focusAfterConfirm = false,
} = {}) => {
  if (!ipcRenderer || !message || typeof onConfirm !== "function") return false;

  const confirmed = await ipcRenderer.invoke("dialog:confirm", { message });
  if (!confirmed) return false;

  try {
    await onConfirm();
    return true;
  } finally {
    if (focusAfterConfirm) {
      await ipcRenderer.invoke("window:focus");
    }
  }
};

export default {
  confirmTrashAction,
};
