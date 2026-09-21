/** @format */

import {
  formatSceneMetricsInline,
  formatSceneSymbolBeatsInline,
  formatSceneSymbolsInline,
  normalizeSceneCharacterArcBeats,
  normalizeSceneSymbolBeats,
} from "./sceneMetadata.js";

const CHARACTER_EXPORT_FIELDS = Object.freeze([
  { label: "Role", key: "role" },
  { label: "Age", key: "age" },
  { label: "Gender", key: "gender" },
  { label: "Appearance", key: "appearance" },
  { label: "Voice", key: "voice" },
  { label: "Scent", key: "scent" },
  { label: "Desire", key: "desire" },
  { label: "Need", key: "need" },
  { label: "Wound", key: "wound" },
  { label: "Core Lie", key: "coreLie" },
  { label: "Core Truth", key: "coreTruth" },
  { label: "Libido", key: "libido" },
  { label: "Orientation", key: "orientation" },
  { label: "Kinks", key: "kinks", isArray: true },
  { label: "Limits", key: "limits", isArray: true },
  { label: "Arousal Signs", key: "arousal" },
  { label: "Defense", key: "defense" },
]);

const sanitizeInlineNote = (note) => {
  if (!note && note !== 0) return "";
  return String(note).replace(/\r?\n/g, " ").trim();
};

export const generateAtmosphereDossier = (projectDoc) => {
  if (!projectDoc?.places || !Array.isArray(projectDoc.places) || projectDoc.places.length === 0) {
    return "";
  }

  const chunks = [`# 🌫️ ATMOSPHERE INJECTION\n\n`];

  projectDoc.places.forEach((place) => {
    if (!place) return;
    const name = place.name || "Unnamed Place";
    const lighting = place.lighting || place.atmosphere?.lighting;
    const scent = place.scent || place.atmosphere?.scent;
    const sound = place.sound || place.atmosphere?.soundscape || place.atmosphere?.sound;
    const temperature = place.temperature || place.atmosphere?.temperature;
    const type = place.type;
    const layout = place.layout || place.layoutNote;
    const accessibility = place.accessibility;

    const privacy = place.privacy || place.hiddenFeatures?.privacyScore;
    const risk = place.risk || place.hiddenFeatures?.riskFactor;
    const props = place.props || place.hiddenFeatures?.props;
    const history = place.history || place.hiddenFeatures?.history;

    chunks.push(`## ${name}\n`);

    if (type) chunks.push(`- **Type:** ${type}\n`);
    if (accessibility) chunks.push(`- **Access:** ${accessibility}\n`);

    chunks.push(`\n### Sensory Details\n`);
    if (lighting) chunks.push(`- **🔦 Lighting:** ${lighting}\n`);
    if (scent) chunks.push(`- **👃 Scent:** ${scent}\n`);
    if (sound) chunks.push(`- **🔊 Sound:** ${sound}\n`);
    if (temperature) chunks.push(`- **🌡️ Temperature:** ${temperature}\n`);

    if (layout) {
      chunks.push(`\n### Physical Layout\n${layout}\n`);
    }

    const hasProps = Array.isArray(props)
      ? props.length > 0
      : typeof props === "string" && props.trim().length > 0;
    const hasHiddenFeatures = privacy || risk || hasProps || history;

    if (hasHiddenFeatures) {
      chunks.push(`\n### Hidden Features\n`);
      if (privacy) chunks.push(`- **Privacy Score:** ${privacy}/5\n`);
      if (risk && risk !== "None") chunks.push(`- **Risk Factor:** ${risk}\n`);
      if (hasProps) {
        const propsArr = Array.isArray(props)
          ? props
          : typeof props === "string"
            ? props.split(",").map((s) => s.trim()).filter(Boolean)
            : [];
        if (propsArr.length > 0) {
          chunks.push(`- **Props Available:** ${propsArr.join(", ")}\n`);
        }
      }
      if (history) chunks.push(`- **Memory/History:** ${history}\n`);
    }

    chunks.push("\n");
  });

  return chunks.join("");
};

export const generateAlchemyDossier = (sceneData, projectDoc) => {
  if (!sceneData) return "";

  const tone = sceneData.toneMode || "hybrid";
  const rawIntensity = sceneData.intensity ?? 3;
  const intensity = typeof rawIntensity === "number" ? Math.max(0, Math.min(5, rawIntensity)) : 3;
  const pov = sceneData.pov || "third";
  const povCharId = sceneData.povCharacter;
  const focus = sceneData.narrativeFocus || "sensory";
  const monologue = sceneData.internalMonologue || "medium";

  let povCharName = "";
  if (pov === "first" && povCharId && Array.isArray(projectDoc?.characters)) {
    const char = projectDoc.characters.find((entry) => entry?.id === povCharId);
    povCharName = char?.name || "Unknown";
  }

  const chunks = [`# 🧪 ALCHEMY SETTINGS (AI Instructions)\n\n`];

  const toneLabels = {
    gold: "GOLD (Poetic, Romantic, Elegant)",
    iron: "IRON (Raw, Explicit, Visceral)",
    hybrid: "HYBRID (Balanced Mix)",
  };
  chunks.push(`- **Tone Mode:** ${toneLabels[tone] || tone}\n`);

  const intensityLabels = ["Calm / Zero", "Mild", "Moderate", "Intense", "Extreme", "Brutal"];
  chunks.push(`- **Intensity:** ${intensity}/5 (${intensityLabels[intensity] || "Moderate"})\n`);

  const povLabels = {
    first: `First Person${povCharName ? ` (${povCharName}'s View)` : ""}`,
    third: "Third Person Limited",
    omniscient: "Third Person Omniscient",
  };
  chunks.push(`- **POV:** ${povLabels[pov] || pov}\n`);

  const focusLabels = {
    sensory: "Sensory (Sight, Sound, Smell, Touch, Taste)",
    psychological: "Psychological (Thoughts, Emotions, Internal Conflict)",
    action: "Action (Movement, Speed, Intensity)",
  };
  chunks.push(`- **Focus:** ${focusLabels[focus] || focus}\n`);

  const monoLabels = {
    low: "LOW (Minimal internal thoughts, action-focused)",
    medium: "MEDIUM (Balanced thoughts and action)",
    high: "HIGH (Heavy internal monologue, stream of consciousness)",
  };
  chunks.push(`- **Internal Voice:** ${monoLabels[monologue] || monologue}\n\n`);

  return chunks.join("");
};

export const generateCharacterDossier = (projectDoc) => {
  if (!projectDoc?.characters || !Array.isArray(projectDoc.characters) || projectDoc.characters.length === 0) {
    return "";
  }

  const chunks = [`# 👥 CAST DOSSIER\n`];

  projectDoc.characters.forEach((char) => {
    if (!char) return;
    const name = char.name || "Unnamed Character";
    chunks.push(`## ${name} ${char.aliases ? `(${char.aliases})` : ""}\n`);

    CHARACTER_EXPORT_FIELDS.forEach((field) => {
      let val = char[field.key];

      if (field.isArray && Array.isArray(val)) {
        val = val.join(", ");
      }

      const hasValue =
        val !== undefined &&
        val !== null &&
        val !== "undefined" &&
        String(val).trim() !== "";

      if (hasValue) {
        chunks.push(`- **${field.label}:** ${String(val).trim()}\n`);
      }
    });

    if (char.relationships) {
      let relText = "";
      if (typeof char.relationships === "string") {
        relText = char.relationships.trim();
      } else if (Array.isArray(char.relationships)) {
        if (char.relationships.length > 0) {
          relText = JSON.stringify(char.relationships);
        }
      } else if (typeof char.relationships === "object" && Object.keys(char.relationships).length > 0) {
        relText = JSON.stringify(char.relationships);
      }

      if (relText && relText !== "[]" && relText !== "{}") {
        chunks.push(`- **Relationships:** ${relText}\n`);
      }
    }

    chunks.push("\n");
  });

  return chunks.join("");
};

export const generateSceneMetricsDossier = (
  sceneData,
  chapterData = null,
  projectDoc = null,
) => {
  if (!sceneData) return "";

  const metricsLine = formatSceneMetricsInline(sceneData.metrics);
  const symbolBeatsLine = formatSceneSymbolBeatsInline(
    sceneData.symbolBeats,
    sceneData.symbols,
  );
  const symbolsLine = formatSceneSymbolsInline(sceneData.symbols);
  const characterArcBeats = normalizeSceneCharacterArcBeats(
    sceneData.characterArcBeats,
  );
  const symbolBeats = normalizeSceneSymbolBeats(
    sceneData.symbolBeats,
    sceneData.symbols,
  );

  const chunks = [`> **Scene Metrics:** ${metricsLine}\n`];

  if (symbolBeatsLine) {
    chunks.push(`> **Symbols:** ${symbolBeatsLine}\n`);
  } else if (symbolsLine) {
    chunks.push(`> **Symbols:** ${symbolsLine}\n`);
  }

  const notedSymbolBeats = symbolBeats.filter((entry) => entry.note);
  if (notedSymbolBeats.length > 0) {
    chunks.push(`> **Symbolic Beats:**\n`);
    notedSymbolBeats.forEach((entry) => {
      const cleanNote = sanitizeInlineNote(entry.note);
      chunks.push(`> - ${entry.label} [${entry.stage}] — ${cleanNote}\n`);
    });
  }

  const chapterCharacterIds = Array.isArray(chapterData?.characters)
    ? chapterData.characters
    : [];
  const arcBeatCharIds = Object.keys(characterArcBeats);
  const chapterCharIdSet = new Set(chapterCharacterIds);

  const orderedCharacterIds = [
    ...chapterCharacterIds.filter((characterId) => characterArcBeats[characterId]),
    ...arcBeatCharIds.filter((characterId) => !chapterCharIdSet.has(characterId)),
  ];

  if (orderedCharacterIds.length > 0) {
    const projectCharacters = Array.isArray(projectDoc?.characters)
      ? projectDoc.characters
      : [];
    const charNameMap = new Map(
      projectCharacters.map((char) => [char.id, char.name]),
    );

    chunks.push(`> **Character Arc:**\n`);

    orderedCharacterIds.forEach((characterId) => {
      const beat = characterArcBeats[characterId];
      const labels = [];
      if (beat.needPressure) labels.push("Need Pressure");
      if (beat.lieExposed) labels.push("Lie Exposed");
      if (beat.truthHint) labels.push("Truth Hint");
      if (beat.somaticCue) labels.push("Somatic Cue");

      const characterName = charNameMap.get(characterId) || "Unknown Character";
      const detail = labels.length > 0 ? labels.join(", ") : "Note only";
      const cleanNote = beat.note ? ` — ${sanitizeInlineNote(beat.note)}` : "";
      chunks.push(`> - ${characterName}: ${detail}${cleanNote}\n`);
    });
  }

  chunks.push("\n");
  return chunks.join("");
};

const getCanvasNodeTypeLabel = (type) => {
  switch (type) {
    case "characterNode":
      return "Character";
    case "placeNode":
      return "Place";
    case "sceneNode":
      return "Scene";
    case "textNode":
      return "Note";
    case "imageNode":
      return "Image";
    default:
      return "Node";
  }
};

const getCanvasNodeText = (node) => {
  const data = node?.data || {};
  if (data.label && String(data.label).trim()) return String(data.label).trim();
  if (data.title && String(data.title).trim()) return String(data.title).trim();
  if (data.text && String(data.text).trim()) return String(data.text).trim().slice(0, 80);
  return node?.id || "Unknown Node";
};

export const generateCanvasGraphContext = (projectDoc, dbCanvases = []) => {
  if (!projectDoc?.id || !Array.isArray(dbCanvases) || dbCanvases.length === 0) return "";

  const projectCanvases = dbCanvases.filter(
    (canvas) => canvas && !canvas.isTrashed && canvas.projectId === projectDoc.id,
  );
  if (projectCanvases.length === 0) return "";

  const MAX_CANVASES = 10;
  const MAX_NODES = 120;
  const MAX_EDGES = 180;

  const chunks = [`# 🕸️ CANVAS RELATIONSHIP MAP\n\n`];

  projectCanvases.slice(0, MAX_CANVASES).forEach((canvas, index) => {
    const nodes = Array.isArray(canvas.nodes) ? canvas.nodes : [];
    const edges = Array.isArray(canvas.edges) ? canvas.edges : [];
    if (nodes.length === 0 && edges.length === 0) return;

    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    chunks.push(`## Canvas ${index + 1}: ${canvas.name || "Untitled Canvas"}\n`);

    if (nodes.length > 0) {
      chunks.push(`### Nodes\n`);
      nodes.slice(0, MAX_NODES).forEach((node) => {
        const nodeType = getCanvasNodeTypeLabel(node.type);
        const nodeText = getCanvasNodeText(node);
        chunks.push(`- [${nodeType}] ${nodeText}\n`);
      });
      if (nodes.length > MAX_NODES) {
        chunks.push(`- _...and ${nodes.length - MAX_NODES} more nodes truncated for context limit._\n`);
      }
      chunks.push(`\n`);
    }

    if (edges.length > 0) {
      chunks.push(`### Relationships\n`);
      edges.slice(0, MAX_EDGES).forEach((edge) => {
        const sourceNode = nodeById.get(edge.source);
        const targetNode = nodeById.get(edge.target);
        const sourceText = getCanvasNodeText(sourceNode || { id: edge.source });
        const targetText = getCanvasNodeText(targetNode || { id: edge.target });
        const relation = String(edge.label || edge.data?.colorKey || "linked").trim() || "linked";
        chunks.push(`- Node [${sourceText}] is connected to [${targetText}] via [${relation}] connection.\n`);
      });
      if (edges.length > MAX_EDGES) {
        chunks.push(`- _...and ${edges.length - MAX_EDGES} more relationships truncated for context limit._\n`);
      }
      chunks.push(`\n`);
    }
  });

  if (projectCanvases.length > MAX_CANVASES) {
    chunks.push(`_...and ${projectCanvases.length - MAX_CANVASES} more canvases truncated for context limit._\n\n`);
  }

  return chunks.join("");
};

export const extractMetadata = (mdContent) => {
  if (!mdContent || typeof mdContent !== "string") return "";
  const newlineIdx = mdContent.indexOf("\n");
  const firstLine = (newlineIdx === -1 ? mdContent : mdContent.slice(0, newlineIdx)).trim();

  const checkLine = firstLine.replace(/^[\*\-\_`># ]+/, "");

  if (checkLine.startsWith("[") && checkLine.includes("]")) {
    return `> **Metadata:** ${checkLine}\n\n`;
  }
  return "";
};
