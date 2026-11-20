import { useCallback } from "react";
import { useDocumentStore } from "../stores";
import { convertHtmlToMarkdown, convertHtmlToPlainText, convertMarkdownToHtml } from "../utils/markdownConverter";
import { getIpcRenderer } from "../utils/electronBridge";
import {
  extractMetadata,
  generateAlchemyDossier,
  generateAtmosphereDossier,
  generateCanvasGraphContext,
  generateCharacterDossier,
  generateSceneMetricsDossier,
} from "../utils/exportDossier";
import { showAlert } from "../utils/dialogs";

export const useExportDossier = ({
  selectedScene,
  content: propContent,
  getManuscript,
  dbCanvases,
  dbLibrary,
  exportVaultData,
  closeModals,
  setModals,
}) => {
  const currentDoc = useDocumentStore((state) => state.currentDoc);

  const buildKnowledgeArchiveDossier = useCallback((entries = []) => {
    if (!Array.isArray(entries) || entries.length === 0) return "";

    let bundle = `---\n\n`;
    bundle += `# KNOWLEDGE ARCHIVE\n\n`;

    entries.forEach((entry, index) => {
      bundle += `## ${index + 1}. ${entry?.title || "Untitled Knowledge"}\n\n`;
      if (entry?.desc) {
        bundle += `${entry.desc}\n\n`;
      } else {
        bundle += `_(No abstract provided)_\n\n`;
      }

      if (Array.isArray(entry?.tags) && entry.tags.length > 0) {
        bundle += `Tags: ${entry.tags.join(", ")}\n\n`;
      }
    });

    return bundle;
  }, []);

  const executeExport = useCallback(
    async (request) => {
      const content = propContent ?? useDocumentStore.getState().content ?? "";
      const mode = typeof request === "string" ? request : request?.mode || "project";
      const format = typeof request === "object" ? request?.format || "md" : "md";
      const archiveIds = Array.isArray(request?.archiveIds) ? request.archiveIds : [];
      const notify = request?.notify !== false;
      const selectedKnowledge = Array.isArray(dbLibrary)
        ? dbLibrary.filter((entry) => archiveIds.includes(entry?.id))
        : [];
      const timestamp = new Date().toISOString().split("T")[0];

      // === NEW: BATCH EXPORT PER-SCENE / PER-PAGE AS SEPARATE .TXT FILES ===
      if (mode === "splitPages" || mode === "splitTxt") {
        try {
          const manuscript = getManuscript();
          const files = [];
          const projTitle = (currentDoc?.title || "Project").replace(/[/\\?%*:|"<>]/g, "_");

          manuscript.forEach((chapter, cIdx) => {
            const chNum = String(cIdx + 1).padStart(2, "0");
            const chTitle = (chapter.title || `Chapter_${chNum}`).replace(/[/\\?%*:|"<>]/g, "_");

            if (chapter.scenes && chapter.scenes.length > 0) {
              chapter.scenes.forEach((scene, sIdx) => {
                const scNum = String(sIdx + 1).padStart(2, "0");
                const scTitle = (scene.title || `Scene_${scNum}`).replace(/[/\\?%*:|"<>]/g, "_");
                const sceneText = convertHtmlToPlainText(scene.content || "");
                const relativePath = `${chNum}_${chTitle}/Scene_${scNum}_${scTitle}.txt`;
                
                let header = `========================================\n`;
                header += `Project: ${currentDoc?.title || "Untitled"}\n`;
                header += `Chapter ${cIdx + 1}: ${chapter.title || "Untitled"}\n`;
                header += `Scene ${sIdx + 1}: ${scene.title || "Untitled"}\n`;
                header += `========================================\n\n`;

                files.push({
                  relativePath,
                  content: header + (sceneText || "(No Content)"),
                });
              });
            } else {
              const relativePath = `${chNum}_${chTitle}/Empty_Chapter.txt`;
              files.push({
                relativePath,
                content: `Chapter ${cIdx + 1}: ${chapter.title || "Untitled"}\n(Empty Chapter)`,
              });
            }
          });

          const ipcRenderer = getIpcRenderer();
          if (!ipcRenderer) throw new Error("IPC Renderer unavailable");

          const batchResult = await ipcRenderer.invoke("vault:exportBatchFiles", {
            defaultFolderName: `${projTitle}_Pages_TXT`,
            files,
          });

          if (batchResult.canceled) return { success: false, canceled: true };
          if (!batchResult.success) throw new Error(batchResult.error || "Batch export failed");

          if (notify) {
            await showAlert({
              title: "ส่งออกไฟล์ .txt รายหน้า/รายฉากสำเร็จ!",
              message: `ส่งออกทั้งหมด ${batchResult.count} ฉาก/หน้าไฟล์เรียบร้อยแล้ว\nบันทึกไว้ที่: ${batchResult.path}`,
              type: "info",
            });
          }
          closeModals();
          return { success: true, count: batchResult.count, path: batchResult.path };
        } catch (err) {
          console.error("Split Page Export Failed", err);
          if (notify) {
            await showAlert({
              title: "Export Failed",
              message: err.message,
              type: "error",
            });
          }
          return { success: false, error: err.message };
        }
      }

      // === SINGLE FILE EXPORT (.md or .txt) ===
      let filename = "";
      let bundle = "";
      const ext = format === "txt" ? "txt" : "md";

      if (mode === "scene" || mode === "focus") {
        const sceneTitle = selectedScene
          ? currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[
              selectedScene.sceneIdx
            ]?.title
          : "Untitled Scene";

        filename = `SingleScene_${(currentDoc?.title || "Project").replace(/\s+/g, "_")}_${timestamp}.${ext}`;

        if (format === "txt") {
          bundle += `========================================\n`;
          bundle += `Project: ${currentDoc?.title || "Unknown"}\n`;
          bundle += `Scene: ${sceneTitle}\n`;
          bundle += `Date: ${timestamp}\n`;
          bundle += `========================================\n\n`;

          const plainContent = convertHtmlToPlainText(content);
          bundle += plainContent;
        } else {
          bundle += `---\n`;
          bundle += `Project: ${currentDoc?.title || "Unknown"}\n`;
          bundle += `Scene: ${sceneTitle}\n`;
          bundle += `Export Type: Single Scene (Markdown)\n`;
          bundle += `Date: ${timestamp}\n`;
          bundle += `---\n\n`;

          bundle += generateCharacterDossier(currentDoc);
          bundle += generateAtmosphereDossier(currentDoc);
          bundle += generateCanvasGraphContext(currentDoc, dbCanvases);
          bundle += buildKnowledgeArchiveDossier(selectedKnowledge);

          const currentSceneData = selectedScene
            ? currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[
                selectedScene.sceneIdx
              ]
            : null;
          bundle += generateAlchemyDossier(currentSceneData, currentDoc);

          bundle += `---\n\n`;
          bundle += `# 📄 SCENE CONTENT\n\n`;
          const currentChapterData = selectedScene
            ? currentDoc?.manuscript?.[selectedScene.chapterIdx]
            : null;
          bundle += generateSceneMetricsDossier(
            currentSceneData,
            currentChapterData,
            currentDoc,
          );

          const mdContent = convertHtmlToMarkdown(content);
          bundle += extractMetadata(mdContent);
          bundle += mdContent;
        }
      } else {
        filename = `FullManuscript_${(currentDoc?.title || "Project").replace(/\s+/g, "_")}_${timestamp}.${ext}`;

        if (format === "txt") {
          bundle += `========================================\n`;
          bundle += `PROJECT ARCHIVE: ${currentDoc?.title || "Untitled"}\n`;
          bundle += `Generated by Raven Studio on ${timestamp}\n`;
          bundle += `========================================\n\n`;

          const manuscript = getManuscript();
          manuscript.forEach((chapter, cIdx) => {
            bundle += `\n[ CHAPTER ${cIdx + 1}: ${chapter.title || "Untitled"} ]\n\n`;
            if (chapter.scenes && chapter.scenes.length > 0) {
              chapter.scenes.forEach((scene, sIdx) => {
                bundle += `--- Scene ${cIdx + 1}.${sIdx + 1}: ${scene.title || "Untitled"} ---\n`;
                const sceneText = convertHtmlToPlainText(scene.content || "");
                bundle += `${sceneText || "(No Content)"}\n\n`;
              });
            } else {
              bundle += `(Empty Chapter)\n\n`;
            }
          });
        } else {
          bundle += `# 📚 PROJECT ARCHIVE: ${currentDoc?.title || "Untitled"}\n`;
          bundle += `Generated by Raven Studio on ${timestamp}\n\n`;
          bundle += `---\n\n`;

          bundle += generateCharacterDossier(currentDoc);
          bundle += generateAtmosphereDossier(currentDoc);
          bundle += generateCanvasGraphContext(currentDoc, dbCanvases);
          bundle += buildKnowledgeArchiveDossier(selectedKnowledge);

          bundle += `---\n\n`;
          bundle += `# 📖 STORY CONTENT\n\n`;

          const manuscript = getManuscript();
          manuscript.forEach((chapter, cIdx) => {
            bundle += `## 📁 CHAPTER ${cIdx + 1}: ${chapter.title || "Untitled"}\n\n`;

            if (chapter.scenes && chapter.scenes.length > 0) {
              chapter.scenes.forEach((scene, sIdx) => {
                bundle += `### 📝 SCENE ${cIdx + 1}.${sIdx + 1}: ${scene.title || "Untitled"}\n`;

                const sceneMd = convertHtmlToMarkdown(scene.content || "");

                const meta = extractMetadata(sceneMd);
                if (meta) bundle += meta;
                else if (scene.synopsis) bundle += `> **Synopsis:** ${scene.synopsis}\n\n`;
                bundle += generateSceneMetricsDossier(
                  scene,
                  chapter,
                  currentDoc,
                );

                bundle += `\n${sceneMd || "(No Content)"}\n\n`;
                bundle += `---\n\n`;
              });
            } else {
              bundle += `_(Empty Chapter)_\n\n`;
            }
          });
        }
      }

      try {
        const result = await exportVaultData(filename, bundle);
        if (!result?.success) {
          throw new Error(result?.error || "Export failed");
        }

        if (notify) {
          await showAlert({
            title: "Export Dossier Complete",
            message: `${filename}\n${result.path || ""}`.trim(),
            type: "info",
          });
        }
        closeModals();
        return {
          success: true,
          filename,
          path: result.path,
          format: "md",
          mode: mode === "scene" || mode === "focus" ? "scene" : "project",
        };
      } catch (err) {
        console.error("Export Failed", err);
        if (notify) {
          await showAlert({
            title: "Export Failed",
            message: err.message,
            type: "error",
          });
        }
        return {
          success: false,
          error: err.message,
        };
      }
    },
    [
      closeModals,
      propContent,
      currentDoc,
      dbCanvases,
      dbLibrary,
      exportVaultData,
      getManuscript,
      buildKnowledgeArchiveDossier,
      selectedScene,
    ]
  );

  const exportToGoogleDoc = useCallback(
    async (request) => {
      const content = propContent ?? useDocumentStore.getState().content ?? "";
      const mode = typeof request === "string" ? request : request?.mode || "project";
      const archiveIds = Array.isArray(request?.archiveIds) ? request.archiveIds : [];
      const selectedKnowledge = Array.isArray(dbLibrary)
        ? dbLibrary.filter((entry) => archiveIds.includes(entry?.id))
        : [];
      const timestamp = new Date().toISOString().split("T")[0];
      let bundle = "";

      if (mode === "scene" || mode === "focus") {
        const sceneTitle = selectedScene
          ? currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[
              selectedScene.sceneIdx
            ]?.title
          : "Untitled Scene";

        bundle += `---\n`;
        bundle += `Project: ${currentDoc?.title || "Unknown"}\n`;
        bundle += `Scene: ${sceneTitle}\n`;
        bundle += `Export Type: Single Scene\n`;
        bundle += `Date: ${timestamp}\n`;
        bundle += `---\n\n`;

        bundle += generateCharacterDossier(currentDoc);
        bundle += generateAtmosphereDossier(currentDoc);
        bundle += generateCanvasGraphContext(currentDoc, dbCanvases);
        bundle += buildKnowledgeArchiveDossier(selectedKnowledge);

        const currentSceneData = selectedScene
          ? currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[
              selectedScene.sceneIdx
            ]
          : null;
        bundle += generateAlchemyDossier(currentSceneData, currentDoc);

        bundle += `---\n\n`;
        bundle += `# 📄 SCENE CONTENT\n\n`;
        const currentChapterData = selectedScene
          ? currentDoc?.manuscript?.[selectedScene.chapterIdx]
          : null;
        bundle += generateSceneMetricsDossier(
          currentSceneData,
          currentChapterData,
          currentDoc,
        );

        const mdContent = convertHtmlToMarkdown(content);
        bundle += extractMetadata(mdContent);
        bundle += mdContent;
      } else {
        bundle += `# 📚 PROJECT ARCHIVE: ${currentDoc?.title || "Untitled"}\n`;
        bundle += `Generated by Raven Studio on ${timestamp}\n\n`;
        bundle += `---\n\n`;

        bundle += generateCharacterDossier(currentDoc);
        bundle += generateAtmosphereDossier(currentDoc);
        bundle += generateCanvasGraphContext(currentDoc, dbCanvases);
        bundle += buildKnowledgeArchiveDossier(selectedKnowledge);

        bundle += `---\n\n`;
        bundle += `# 📖 STORY CONTENT\n\n`;

        const manuscript = getManuscript();
        manuscript.forEach((chapter, cIdx) => {
          bundle += `## 📁 CHAPTER ${cIdx + 1}: ${chapter.title || "Untitled"}\n\n`;

          if (chapter.scenes && chapter.scenes.length > 0) {
            chapter.scenes.forEach((scene, sIdx) => {
              bundle += `### 📝 SCENE ${cIdx + 1}.${sIdx + 1}: ${scene.title || "Untitled"}\n`;

              const sceneMd = convertHtmlToMarkdown(scene.content || "");

              const meta = extractMetadata(sceneMd);
              if (meta) bundle += meta;
              else if (scene.synopsis) bundle += `> **Synopsis:** ${scene.synopsis}\n\n`;
              bundle += generateSceneMetricsDossier(
                scene,
                chapter,
                currentDoc,
              );

              bundle += `\n${sceneMd || "(No Content)"}\n\n`;
              bundle += `---\n\n`;
            });
          } else {
            bundle += `_(Empty Chapter)_\n\n`;
          }
        });
      }

      try {
        const htmlContent = convertMarkdownToHtml(bundle);

        let copied = false;
        try {
          const blobHtml = new Blob([htmlContent], { type: "text/html" });
          const blobText = new Blob([bundle], { type: "text/plain" });
          const item = new ClipboardItem({
            "text/html": blobHtml,
            "text/plain": blobText,
          });
          await navigator.clipboard.write([item]);
          copied = true;
        } catch (clipErr) {
          console.warn("ClipboardItem failed, falling back to text", clipErr);
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(bundle);
            copied = true;
          }
        }

        const ipcRenderer = getIpcRenderer();
        if (ipcRenderer) {
          await ipcRenderer.invoke("vault:openLink", { url: "https://docs.new" });
        } else {
          window.open("https://docs.new", "_blank");
        }

        if (copied) {
          await showAlert({
            title: "Sent to Google Doc!",
            message: "เนื้อหาถูกคัดลอกลง Clipboard เรียบร้อยแล้ว\nหน้า Google Doc ใหม่จะถูกเปิดขึ้นมา คุณสามารถกด Ctrl + V เพื่อวางเนื้อหาได้ทันที",
            type: "info",
          });
        }
        closeModals();
        return { success: true };
      } catch (err) {
        console.error("Google Doc Export Failed", err);
        await showAlert({
          title: "Google Doc Export Failed",
          message: err.message,
          type: "error",
        });
        return { success: false, error: err.message };
      }
    },
    [
      closeModals,
      propContent,
      currentDoc,
      dbCanvases,
      dbLibrary,
      getManuscript,
      buildKnowledgeArchiveDossier,
      selectedScene,
    ]
  );

  const handleExport = useCallback(() => {
    setModals({ active: "exportOptions", data: null });
  }, [setModals]);

  return { executeExport, exportToGoogleDoc, handleExport };
};

export default useExportDossier;
