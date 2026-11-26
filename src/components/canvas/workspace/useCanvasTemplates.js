import { useState, useCallback, useEffect } from "react";
import { createCanvasNodeId } from "./canvasSerialization";

const STORAGE_KEY = "raven_canvas_templates_v2";

/**
 * Built-in Worldbuilding Templates Presets (Canva-like instant scaffolding)
 */
export const BUILTIN_TEMPLATES = [
  {
    id: "builtin_3_act",
    name: "3-Act Narrative Arc",
    category: "narrative",
    description: "โครงสร้าง 3 องก์มาตรฐาน: จุดเริ่มต้น ความขัดแย้ง และจุดคลี่คลาย",
    tags: ["Plot", "Scenes", "Structure"],
    createElements: (origin = { x: 200, y: 150 }) => {
      const frameId = createCanvasNodeId("frame");
      const act1Id = createCanvasNodeId("scene");
      const act2Id = createCanvasNodeId("scene");
      const act3Id = createCanvasNodeId("scene");

      const nodes = [
        {
          id: frameId,
          type: "frameNode",
          position: origin,
          zIndex: 0,
          data: {
            label: "3-Act Story Arc",
            width: 860,
            height: 340,
            fillColor: "rgba(18, 22, 32, 0.6)",
          },
        },
        {
          id: act1Id,
          type: "sceneNode",
          // Child position with parentId in ReactFlow is relative to parent frame top-left
          position: { x: 60, y: 95 },
          parentId: frameId,
          extent: "parent",
          zIndex: 2,
          data: {
            title: "Act I: Setup & Catalyst",
            summary: "เปิดตัวโลก ตัวละครหลัก และเหตุการณ์พลิกผันแรก",
            number: 1,
            status: "draft",
          },
        },
        {
          id: act2Id,
          type: "sceneNode",
          position: { x: 320, y: 95 },
          parentId: frameId,
          extent: "parent",
          zIndex: 2,
          data: {
            title: "Act II: Rising Confrontation",
            summary: "เผชิญอุปสรรค จุดกึ่งกลางเรื่อง (Midpoint) และวิกฤต",
            number: 2,
            status: "draft",
          },
        },
        {
          id: act3Id,
          type: "sceneNode",
          position: { x: 580, y: 95 },
          parentId: frameId,
          extent: "parent",
          zIndex: 2,
          data: {
            title: "Act III: Climax & Resolution",
            summary: "การปะทะครั้งสุดท้าย คลี่คลายปม และบทสรุปชะตากรรม",
            number: 3,
            status: "draft",
          },
        },
      ];

      const edges = [
        {
          id: `edge_${act1Id}_${act2Id}`,
          source: act1Id,
          target: act2Id,
          type: "smoothstep",
          label: "Escalation",
          data: { relationshipStyle: "steelTeal" },
        },
        {
          id: `edge_${act2Id}_${act3Id}`,
          source: act2Id,
          target: act3Id,
          type: "smoothstep",
          label: "Climax Drive",
          data: { relationshipStyle: "copperRed" },
        },
      ];

      return { nodes, edges };
    },
  },
  {
    id: "builtin_character_matrix",
    name: "Faction Conflict Matrix",
    category: "characters",
    description: "ผังเปรียบเทียบขั้วอำนาจ ตัวเอก-ปรปักษ์ พร้อมเส้นโยงความสัมพันธ์",
    tags: ["Characters", "Conflict", "Factions"],
    createElements: (origin = { x: 200, y: 150 }) => {
      const frameId = createCanvasNodeId("frame");
      const charAId = createCanvasNodeId("node");
      const charBId = createCanvasNodeId("node");

      const nodes = [
        {
          id: frameId,
          type: "frameNode",
          position: origin,
          zIndex: 0,
          data: {
            label: "Faction & Power Duality",
            width: 680,
            height: 360,
            fillColor: "rgba(25, 20, 20, 0.6)",
          },
        },
        {
          id: charAId,
          type: "characterNode",
          position: { x: 110, y: 110 },
          parentId: frameId,
          extent: "parent",
          zIndex: 2,
          data: {
            label: "Order Champion",
            role: "Protagonist / Ruler",
            status: "alive",
          },
        },
        {
          id: charBId,
          type: "characterNode",
          position: { x: 410, y: 110 },
          parentId: frameId,
          extent: "parent",
          zIndex: 2,
          data: {
            label: "Shadow Sovereign",
            role: "Antagonist / Rebel",
            status: "alive",
          },
        },
      ];

      const edges = [
        {
          id: `edge_${charAId}_${charBId}`,
          source: charAId,
          target: charBId,
          type: "smoothstep",
          label: "⚔️ Rivals",
          data: { relationshipStyle: "milkChocolate", dashed: true },
        },
      ];

      return { nodes, edges };
    },
  },
  {
    id: "builtin_city_codex",
    name: "City & Province Codex",
    category: "world",
    description: "ผังข้อมูลสถานที่ เมืองหลวง และศูนย์กลางอำนาจของดินแดน",
    tags: ["Atlas", "Place", "Worldbuilding"],
    createElements: (origin = { x: 200, y: 150 }) => {
      const frameId = createCanvasNodeId("frame");
      const placeId = createCanvasNodeId("place");
      const noteId = createCanvasNodeId("text");

      const nodes = [
        {
          id: frameId,
          type: "frameNode",
          position: origin,
          zIndex: 0,
          data: {
            label: "Capital Territory Dossier",
            width: 720,
            height: 380,
            fillColor: "rgba(18, 28, 26, 0.6)",
          },
        },
        {
          id: placeId,
          type: "placeNode",
          position: { x: 90, y: 125 },
          parentId: frameId,
          extent: "parent",
          zIndex: 2,
          data: {
            label: "Iron Citadel",
            type: "Fortress Capital",
          },
        },
        {
          id: noteId,
          type: "textNode",
          position: { x: 390, y: 145 },
          parentId: frameId,
          extent: "parent",
          zIndex: 2,
          data: {
            text: "ภูมิรัฐศาสตร์ & ทรัพยากร:\n• ควบคุมเส้นทางการค้าช่องแคบดำ\n• แหล่งสกัดแร่เวทมนตร์ดิบ\n• กำแพงหินสูง 40 เมตร",
            color: "#38bdf8",
          },
        },
      ];

      const edges = [
        {
          id: `edge_${placeId}_${noteId}`,
          source: placeId,
          target: noteId,
          type: "smoothstep",
          label: "Territory Notes",
          data: { relationshipStyle: "steelTeal" },
        },
      ];

      return { nodes, edges };
    },
  },
];

/**
 * useCanvasTemplates: Hook for managing both built-in worldbuilding templates
 * and user-saved custom templates with instant drop support.
 */
export const useCanvasTemplates = ({ setNodes, setEdges, markAsChanged }) => {
  const [customTemplates, setCustomTemplates] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.warn("Failed to load custom canvas templates:", e);
      return [];
    }
  });

  const saveCustomTemplatesToStorage = useCallback((templates) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
    } catch (e) {
      console.error("Failed to persist canvas templates:", e);
    }
  }, []);

  /**
   * Save a selected Frame (and its children) as a Custom Reusable Template
   */
  const saveAsTemplate = useCallback(
    ({ name, category = "custom", frameNode, childNodes = [], intraEdges = [] }) => {
      if (!frameNode) return null;

      const newTemplate = {
        id: createCanvasNodeId("tmpl_custom"),
        name: name || frameNode.data?.label || "Custom Template",
        category,
        description: `บันทึกจาก Frame: ${frameNode.data?.label || "Frame"} (${childNodes.length} items)`,
        tags: ["Custom", frameNode.type],
        createdAt: new Date().toISOString(),
        templateData: {
          frame: {
            type: frameNode.type,
            width: frameNode.data?.width || 600,
            height: frameNode.data?.height || 400,
            fillColor: frameNode.data?.fillColor,
            label: frameNode.data?.label,
            sharpLevel: frameNode.data?.sharpLevel || 1,
          },
          nodes: childNodes.map((n) => ({
            type: n.type,
            relativeX: n.position.x,
            relativeY: n.position.y,
            data: { ...n.data, updateNodeData: undefined },
          })),
          edges: intraEdges.map((e) => ({
            label: e.label,
            data: e.data,
            sourceIndex: childNodes.findIndex((n) => n.id === e.source),
            targetIndex: childNodes.findIndex((n) => n.id === e.target),
          })),
        },
      };

      setCustomTemplates((prev) => {
        const next = [newTemplate, ...prev];
        saveCustomTemplatesToStorage(next);
        return next;
      });

      return newTemplate;
    },
    [saveCustomTemplatesToStorage]
  );

  /**
   * Delete a custom template
   */
  const deleteCustomTemplate = useCallback(
    (templateId) => {
      setCustomTemplates((prev) => {
        const next = prev.filter((t) => t.id !== templateId);
        saveCustomTemplatesToStorage(next);
        return next;
      });
    },
    [saveCustomTemplatesToStorage]
  );

  /**
   * Apply a template directly onto the Canvas at given position
   */
  const applyTemplate = useCallback(
    (template, position = { x: 250, y: 180 }) => {
      if (!template) return;

      let generated = null;

      // 1. Built-in template generator
      if (typeof template.createElements === "function") {
        generated = template.createElements(position);
      } else if (template.templateData) {
        // 2. Custom saved template
        const { frame, nodes: rawChildren, edges: rawEdges } = template.templateData;
        const frameId = createCanvasNodeId("frame");

        const newFrameNode = {
          id: frameId,
          type: frame.type || "frameNode",
          position,
          zIndex: 0,
          data: {
            label: frame.label || template.name,
            sharpLevel: frame.sharpLevel || 1,
            width: frame.width || 640,
            height: frame.height || 400,
            fillColor: frame.fillColor || "rgba(18, 22, 32, 0.6)",
          },
        };

        const createdChildNodes = (rawChildren || []).map((c) => ({
          id: createCanvasNodeId("child"),
          type: c.type,
          // Child position is relative to parent frame top-left
          position: { x: c.relativeX ?? 40, y: c.relativeY ?? 50 },
          parentId: frameId,
          extent: "parent",
          zIndex: 2,
          data: { ...c.data },
        }));

        const createdEdges = (rawEdges || [])
          .filter((e) => e.sourceIndex >= 0 && e.targetIndex >= 0)
          .map((e) => ({
            id: createCanvasNodeId("edge"),
            source: createdChildNodes[e.sourceIndex]?.id,
            target: createdChildNodes[e.targetIndex]?.id,
            type: "smoothstep",
            label: e.label || "",
            data: e.data || {},
          }))
          .filter((e) => e.source && e.target);

        generated = {
          nodes: [newFrameNode, ...createdChildNodes],
          edges: createdEdges,
        };
      }

      if (generated) {
        setNodes((prev) => [...prev, ...generated.nodes]);
        setEdges((prev) => [...prev, ...generated.edges]);
        markAsChanged?.();
      }
    },
    [setNodes, setEdges, markAsChanged]
  );

  return {
    builtinTemplates: BUILTIN_TEMPLATES,
    customTemplates,
    allTemplates: [...BUILTIN_TEMPLATES, ...customTemplates],
    saveAsTemplate,
    deleteCustomTemplate,
    applyTemplate,
  };
};

export default useCanvasTemplates;
