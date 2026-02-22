import { useEffect } from "react";

const useResearchContextMenuAutoClose = ({ visible, closeContextMenu }) => {
  useEffect(() => {
    const handleClick = () => closeContextMenu();
    if (!visible) return undefined;

    window.addEventListener("click", handleClick);
    window.addEventListener("contextmenu", handleClick);
    return () => {
      window.removeEventListener("click", handleClick);
      window.removeEventListener("contextmenu", handleClick);
    };
  }, [visible, closeContextMenu]);
};

export default useResearchContextMenuAutoClose;
