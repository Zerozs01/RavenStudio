import {
  formatSceneMetricsInline,
  formatSceneSymbolBeatsInline,
  formatSceneSymbolsInline,
  normalizeSceneCharacterArcBeats,
  normalizeSceneSymbolBeats,
} from "./sceneMetadata";

export const generateAtmosphereDossier = (projectDoc) => {
  if (!projectDoc?.places || projectDoc.places.length === 0) return "";

  let dossier = `# 🌫️ ATMOSPHERE INJECTION\n\n`;

  projectDoc.places.forEach((place) => {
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

    dossier += `## 📍 ${place.name}\n`;

    if (type) dossier += `- **Type:** ${type}\n`;
    if (accessibility) dossier += `- **Access:** ${accessibility}\n`;

    dossier += `\n### Sensory Details\n`;
    if (lighting) dossier += `- **🔦 Lighting:** ${lighting}\n`;
    if (scent) dossier += `- **👃 Scent:** ${scent}\n`;
    if (sound) dossier += `- **🔊 Sound:** ${sound}\n`;
    if (temperature) dossier += `- **🌡️ Temperature:** ${temperature}\n`;

    if (layout) {
      dossier += `\n### Physical Layout\n`;
      dossier += `${layout}\n`;
    }

    const hasHiddenFeatures = privacy || risk || (props && props.length > 0) || history;
    if (hasHiddenFeatures) {
      dossier += `\n### Hidden Features\n`;
      if (privacy) dossier += `- **Privacy Score:** ${privacy}/5\n`;
      if (risk && risk !== "None") dossier += `- **Risk Factor:** ${risk}\n`;
      if (props && props.length > 0) {
        const propsArr = Array.isArray(props) ? props : props.split(",").map((s) => s.trim());
        dossier += `- **Props Available:** ${propsArr.join(", ")}\n`;
      }
      if (history) dossier += `- **Memory/History:** ${history}\n`;
    }

    dossier += "\n";
  });

  return dossier;
};

export const generateAlchemyDossier = (sceneData, projectDoc) => {
  if (!sceneData) return "";

  const tone = sceneData.toneMode || "hybrid";
  const intensity = sceneData.intensity || 3;
  const pov = sceneData.pov || "third";
  const povCharId = sceneData.povCharacter;
  const focus = sceneData.narrativeFocus || "sensory";
  const monologue = sceneData.internalMonologue || "medium";

  let povCharName = "";
  if (pov === "first" && povCharId && projectDoc?.characters) {
    const char = projectDoc.characters.find((entry) => entry.id === povCharId);
    povCharName = char?.name || "Unknown";
  }

  let dossier = `# 🧪 ALCHEMY SETTINGS (AI Instructions)\n\n`;

  const toneLabels = {
    gold: "GOLD (Poetic, Romantic, Elegant)",
    iron: "IRON (Raw, Explicit, Visceral)",
    hybrid: "HYBRID (Balanced Mix)",
  };
  dossier += `- **Tone Mode:** ${toneLabels[tone] || tone}\n`;

  const intensityLabels = ["", "Mild", "Moderate", "Intense", "Extreme", "Brutal"];
  dossier += `- **Intensity:** ${intensity}/5 (${intensityLabels[intensity] || "Moderate"})\n`;

  const povLabels = {
    first: `First Person${povCharName ? ` (${povCharName}'s View)` : ""}`,
    third: "Third Person Limited",
    omniscient: "Third Person Omniscient",
  };
  dossier += `- **POV:** ${povLabels[pov] || pov}\n`;

  const focusLabels = {
    sensory: "Sensory (Sight, Sound, Smell, Touch, Taste)",
    psychological: "Psychological (Thoughts, Emotions, Internal Conflict)",
    action: "Action (Movement, Speed, Intensity)",
  };
  dossier += `- **Focus:** ${focusLabels[focus] || focus}\n`;

  const monoLabels = {
    low: "LOW (Minimal internal thoughts, action-focused)",
    medium: "MEDIUM (Balanced thoughts and action)",
    high: "HIGH (Heavy internal monologue, stream of consciousness)",
  };
  dossier += `- **Internal Voice:** ${monoLabels[monologue] || monologue}\n`;

  dossier += "\n";
  return dossier;
};

export const generateCharacterDossier = (projectDoc) => {
  if (!projectDoc?.characters || projectDoc.characters.length === 0) return "";

  let dossier = `# 👥 CAST DOSSIER\n`;

  projectDoc.characters.forEach((char) => {
    dossier += `## ${char.name} ${char.aliases ? `(${char.aliases})` : ""}\n`;

    const fields = [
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
    ];

    fields.forEach((field) => {
      let val = char[field.key];

      if (field.isArray && Array.isArray(val)) val = val.join(", ");

      if (val && typeof val === "string" && val.trim() !== "" && val !== "undefined") {
        dossier += `- **${field.label}:** ${val.trim()}\n`;
      }
    });

    if (char.relationships && char.relationships.length > 0) {
      let relText = "";
      if (typeof char.relationships === "string") {
        relText = char.relationships;
      } else {
        relText = JSON.stringify(char.relationships);
      }
      if (relText.trim() !== "" && relText !== "[]") {
        dossier += `- **Relationships:** ${relText}\n`;
      }
    }

    dossier += "\n";
  });

  return dossier;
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
  let dossier = `> **Scene Metrics:** ${metricsLine}\n`;

  if (symbolBeatsLine) {
    dossier += `> **Symbols:** ${symbolBeatsLine}\n`;
  } else if (symbolsLine) {
    dossier += `> **Symbols:** ${symbolsLine}\n`;
  }

  const notedSymbolBeats = symbolBeats.filter((entry) => entry.note);
  if (notedSymbolBeats.length > 0) {
    dossier += `> **Symbolic Beats:**\n`;
    notedSymbolBeats.forEach((entry) => {
      dossier += `> - ${entry.label} [${entry.stage}] — ${entry.note}\n`;
    });
  }
  const chapterCharacterIds = Array.isArray(chapterData?.characters)
    ? chapterData.characters
    : [];
  const orderedCharacterIds = [
    ...chapterCharacterIds.filter((characterId) => characterArcBeats[characterId]),
    ...Object.keys(characterArcBeats).filter(
      (characterId) => !chapterCharacterIds.includes(characterId),
    ),
  ];

  if (orderedCharacterIds.length > 0) {
    const projectCharacters = Array.isArray(projectDoc?.characters)
      ? projectDoc.characters
      : [];
    dossier += `> **Character Arc:**\n`;

    orderedCharacterIds.forEach((characterId) => {
      const beat = characterArcBeats[characterId];
      const labels = [];
      if (beat.needPressure) labels.push("Need Pressure");
      if (beat.lieExposed) labels.push("Lie Exposed");
      if (beat.truthHint) labels.push("Truth Hint");
      if (beat.somaticCue) labels.push("Somatic Cue");

      const characterName =
        projectCharacters.find((character) => character.id === characterId)
          ?.name || "Unknown Character";
      const detail = labels.length > 0 ? labels.join(", ") : "Note only";
      dossier += `> - ${characterName}: ${detail}${
        beat.note ? ` — ${beat.note}` : ""
      }\n`;
    });
  }

  dossier += "\n";
  return dossier;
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
    (canvas) => canvas && !canvas.isTrashed && canvas.projectId === projectDoc.id
  );
  if (projectCanvases.length === 0) return "";

  let dossier = `# 🕸️ CANVAS RELATIONSHIP MAP\n\n`;

  projectCanvases.slice(0, 10).forEach((canvas, index) => {
    const nodes = Array.isArray(canvas.nodes) ? canvas.nodes : [];
    const edges = Array.isArray(canvas.edges) ? canvas.edges : [];
    if (nodes.length === 0 && edges.length === 0) return;

    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    dossier += `## Canvas ${index + 1}: ${canvas.name || "Untitled Canvas"}\n`;

    if (nodes.length > 0) {
      dossier += `### Nodes\n`;
      nodes.slice(0, 120).forEach((node) => {
        const nodeType = getCanvasNodeTypeLabel(node.type);
        const nodeText = getCanvasNodeText(node);
        dossier += `- [${nodeType}] ${nodeText}\n`;
      });
      dossier += `\n`;
    }

    if (edges.length > 0) {
      dossier += `### Relationships\n`;
      edges.slice(0, 180).forEach((edge) => {
        const sourceNode = nodeById.get(edge.source);
        const targetNode = nodeById.get(edge.target);
        const sourceText = getCanvasNodeText(sourceNode || { id: edge.source });
        const targetText = getCanvasNodeText(targetNode || { id: edge.target });
        const relation = String(edge.label || edge.data?.colorKey || "linked").trim() || "linked";
        dossier += `- Node [${sourceText}] is connected to [${targetText}] via [${relation}] connection.\n`;
      });
      dossier += `\n`;
    }
  });

  return dossier;
};

export const extractMetadata = (mdContent) => {
  if (!mdContent) return "";
  const firstLine = mdContent.split("\n")[0].trim();

  const checkLine = firstLine.replace(/^[\*\-\_`># ]+/, "");

  if (checkLine.startsWith("[") && checkLine.includes("]")) {
    return `> **Metadata:** ${checkLine}\n\n`;
  }
  return "";
};

