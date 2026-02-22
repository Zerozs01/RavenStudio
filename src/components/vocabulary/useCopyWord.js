import { useState } from "react";

const fallbackCopyText = (text) => {
  const tempInput = document.createElement("textarea");
  tempInput.value = text;
  tempInput.setAttribute("readonly", "");
  tempInput.style.position = "absolute";
  tempInput.style.left = "-9999px";
  document.body.appendChild(tempInput);
  tempInput.select();
  document.execCommand("copy");
  document.body.removeChild(tempInput);
};

const useCopyWord = () => {
  const [copiedWord, setCopiedWord] = useState(null);

  const copyWord = async (word, event) => {
    event?.stopPropagation?.();

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(word);
      } else {
        fallbackCopyText(word);
      }

      setCopiedWord(word);
      setTimeout(() => setCopiedWord(null), 1500);
    } catch (error) {
      console.error("Failed to copy vocabulary word", error);
    }
  };

  return {
    copiedWord,
    copyWord,
  };
};

export default useCopyWord;
