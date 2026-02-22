const NODE_TYPE_ROTATION = ["textNode", "sceneNode", "characterNode", "placeNode"];
const SCENE_STATUS_ROTATION = ["draft", "writing", "revision", "done"];
const PLACE_TYPE_ROTATION = ["Public", "Private", "Secluded", "Forbidden"];
const NOTE_COLOR_ROTATION = ["#fbbf24", "#ef4444", "#3b82f6", "#22c55e", "#a855f7"];
const EDGE_COLOR_ROTATION = [
  "#ef4444",
  "#f59e0b",
  "#84cc16",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

const buildBenchmarkNodeData = (type, index) => {
  if (type === "textNode") {
    return {
      text: `Benchmark note ${index + 1}`,
      color: NOTE_COLOR_ROTATION[index % NOTE_COLOR_ROTATION.length],
    };
  }

  if (type === "sceneNode") {
    return {
      title: `Benchmark Scene ${index + 1}`,
      summary: `Synthetic scene payload ${index + 1}`,
      status: SCENE_STATUS_ROTATION[index % SCENE_STATUS_ROTATION.length],
      number: index + 1,
    };
  }

  if (type === "characterNode") {
    return {
      label: `Character ${index + 1}`,
      role: index % 3 === 0 ? "Lead" : "Support",
      status: index % 9 === 0 ? "broken" : "alive",
    };
  }

  return {
    label: `Place ${index + 1}`,
    type: PLACE_TYPE_ROTATION[index % PLACE_TYPE_ROTATION.length],
  };
};

const buildBenchmarkNodes = ({ nodeCount, columns, xSpacing, ySpacing }) => {
  const nodes = [];

  for (let index = 0; index < nodeCount; index += 1) {
    const type = NODE_TYPE_ROTATION[index % NODE_TYPE_ROTATION.length];
    const col = index % columns;
    const row = Math.floor(index / columns);
    const jitterX = (index % 3) * 6;
    const jitterY = (index % 5) * 4;

    nodes.push({
      id: `bench_node_${index + 1}`,
      type,
      position: {
        x: col * xSpacing + jitterX,
        y: row * ySpacing + jitterY,
      },
      data: buildBenchmarkNodeData(type, index),
    });
  }

  return nodes;
};

const buildBenchmarkEdges = ({ nodes, edgeCount }) => {
  const edges = [];
  const edgeKeySet = new Set();
  const nodeCount = nodes.length;

  const pushEdge = (sourceIndex, targetIndex) => {
    if (sourceIndex < 0 || targetIndex < 0) return;
    if (sourceIndex >= nodeCount || targetIndex >= nodeCount) return;
    if (sourceIndex === targetIndex) return;

    const source = nodes[sourceIndex].id;
    const target = nodes[targetIndex].id;
    const edgeKey = `${source}->${target}`;
    if (edgeKeySet.has(edgeKey)) return;

    edgeKeySet.add(edgeKey);
    const stroke = EDGE_COLOR_ROTATION[edges.length % EDGE_COLOR_ROTATION.length];
    edges.push({
      id: `bench_edge_${edges.length + 1}`,
      source,
      target,
      type: "smoothstep",
      style: { stroke, strokeWidth: 2 },
      animated: false,
      data: {
        label: `R${(edges.length % 12) + 1}`,
      },
    });
  };

  for (let index = 0; index < nodeCount - 1 && edges.length < edgeCount; index += 1) {
    pushEdge(index, index + 1);
  }

  let cursor = 0;
  let hop = 7;
  while (edges.length < edgeCount) {
    const sourceIndex = cursor % nodeCount;
    const targetIndex = (sourceIndex + hop) % nodeCount;
    pushEdge(sourceIndex, targetIndex);
    cursor += 11;
    hop = hop === 7 ? 13 : 7;
    if (cursor > nodeCount * edgeCount) break;
  }

  return edges;
};

export const DEFAULT_CANVAS_BENCHMARK_SCENARIO = {
  nodeCount: 320,
  edgeCount: 480,
  columns: 20,
  xSpacing: 280,
  ySpacing: 200,
};

export const createCanvasBenchmarkFixture = (
  scenario = DEFAULT_CANVAS_BENCHMARK_SCENARIO
) => {
  const normalizedNodeCount = Math.max(4, Number(scenario.nodeCount || 0));
  const normalizedEdgeCount = Math.max(
    normalizedNodeCount - 1,
    Number(scenario.edgeCount || 0)
  );
  const normalizedColumns = Math.max(4, Number(scenario.columns || 0));
  const normalizedXSpacing = Math.max(120, Number(scenario.xSpacing || 0));
  const normalizedYSpacing = Math.max(100, Number(scenario.ySpacing || 0));

  const nodes = buildBenchmarkNodes({
    nodeCount: normalizedNodeCount,
    columns: normalizedColumns,
    xSpacing: normalizedXSpacing,
    ySpacing: normalizedYSpacing,
  });
  const edges = buildBenchmarkEdges({
    nodes,
    edgeCount: normalizedEdgeCount,
  });

  return {
    nodes,
    edges,
    viewport: { x: 0, y: 0, zoom: 0.7 },
    meta: {
      kind: "canvas_benchmark",
      nodeCount: nodes.length,
      edgeCount: edges.length,
      columns: normalizedColumns,
      createdAt: new Date().toISOString(),
    },
  };
};

export default {
  DEFAULT_CANVAS_BENCHMARK_SCENARIO,
  createCanvasBenchmarkFixture,
};
