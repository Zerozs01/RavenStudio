import { useState, useEffect, useCallback, useMemo, useRef } from 'react';

const RELATIONSHIP_SYNC_DEBOUNCE_MS = 250;

/**
 * Pure topology key that ignores volatile UI/drag fields (position, selected, dragging)
 * so dragging or selecting nodes never triggers relationship diffing.
 */
export const buildRelationshipTopologyKey = (nodes = [], edges = []) => {
  const charParts = [];
  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    if (n?.type === 'characterNode') {
      charParts.push(`${n.id}:${n.data?.refId ?? ''}`);
    }
  }
  const edgeParts = [];
  for (let i = 0; i < edges.length; i += 1) {
    const e = edges[i];
    if (!e) continue;
    edgeParts.push(
      `${e.id}:${e.source}:${e.target}:${e.label ?? e.data?.relationshipLabel ?? ''}:${e.data?.relationshipNote ?? ''}:${e.data?.colorKey ?? 'gray'}`
    );
  }
  return `${charParts.join('|')}##${edgeParts.join('|')}`;
};

const normalizeRelationships = (rels) =>
  rels
    .map((r) => ({
      target: r.target || '',
      type: r.type || '',
      note: r.note || '',
      color: r.color || 'gray',
    }))
    .sort((a, b) => a.target.localeCompare(b.target) || a.type.localeCompare(b.type));

/**
 * O(N + E + C) relationship diff calculation using Maps instead of nested array scans.
 */
export const computeRelationshipChanges = (nodes = [], edges = [], characters = []) => {
  if (!nodes.length || !characters.length) return [];

  const characterById = new Map();
  for (let i = 0; i < characters.length; i += 1) {
    const c = characters[i];
    if (c?.id) characterById.set(c.id, c);
  }

  const charNodeById = new Map();
  const nodeIdsByCharId = new Map();
  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    if (n?.type !== 'characterNode') continue;
    charNodeById.set(n.id, n);
    const refId = n.data?.refId;
    if (refId) {
      let bucket = nodeIdsByCharId.get(refId);
      if (!bucket) {
        bucket = new Set();
        nodeIdsByCharId.set(refId, bucket);
      }
      bucket.add(n.id);
    }
  }

  if (nodeIdsByCharId.size === 0) return [];

  const edgesByNodeId = new Map();
  for (let i = 0; i < edges.length; i += 1) {
    const e = edges[i];
    if (!e) continue;
    if (charNodeById.has(e.source)) {
      let list = edgesByNodeId.get(e.source);
      if (!list) {
        list = [];
        edgesByNodeId.set(e.source, list);
      }
      list.push(e);
    }
    if (e.target !== e.source && charNodeById.has(e.target)) {
      let list = edgesByNodeId.get(e.target);
      if (!list) {
        list = [];
        edgesByNodeId.set(e.target, list);
      }
      list.push(e);
    }
  }

  const changes = [];

  for (let i = 0; i < characters.length; i += 1) {
    const character = characters[i];
    const nodeIdSet = nodeIdsByCharId.get(character?.id);
    if (!nodeIdSet || nodeIdSet.size === 0) continue;

    const canvasRels = [];
    const seenPairs = new Set();
    const visitedEdgeIds = new Set();

    nodeIdSet.forEach((nodeId) => {
      const attachedEdges = edgesByNodeId.get(nodeId);
      if (!attachedEdges) return;

      for (let j = 0; j < attachedEdges.length; j += 1) {
        const e = attachedEdges[j];
        if (visitedEdgeIds.has(e.id)) continue;
        visitedEdgeIds.add(e.id);

        const isSource = nodeIdSet.has(e.source);
        const otherNodeId = isSource ? e.target : e.source;
        const otherNode = charNodeById.get(otherNodeId);
        if (!otherNode) continue;

        const otherChar = characterById.get(otherNode.data?.refId);
        if (!otherChar) continue;

        const relType = e.label || e.data?.relationshipLabel || '';
        const key = `${otherChar.id}-${relType}`;
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          canvasRels.push({
            target: otherChar.name,
            type: relType,
            note: e.data?.relationshipNote || '',
            color: e.data?.colorKey || 'gray',
          });
        }
      }
    });

    let globalRels = [];
    if (typeof character.relationships === 'string' && character.relationships.trim().startsWith('[')) {
      try {
        globalRels = JSON.parse(character.relationships);
      } catch (_e) {}
    } else if (Array.isArray(character.relationships)) {
      globalRels = character.relationships;
    }

    const canvasNorm = JSON.stringify(normalizeRelationships(canvasRels));
    const globalNorm = JSON.stringify(normalizeRelationships(globalRels));

    if (canvasNorm !== globalNorm) {
      changes.push({
        character,
        newRelationships: canvasRels,
      });
    }
  }

  return changes;
};

export const useCanvasRelationshipSync = ({
  nodes,
  edges,
  characters,
  onSaveCharacter,
}) => {
  const [hasRelationshipChanges, setHasRelationshipChanges] = useState(false);
  const [computedChanges, setComputedChanges] = useState([]);

  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  nodesRef.current = nodes;
  edgesRef.current = edges;

  const topologyKey = useMemo(
    () => buildRelationshipTopologyKey(nodes, edges),
    [nodes, edges]
  );

  useEffect(() => {
    if (!nodesRef.current || !characters || !edgesRef.current) return;

    const timer = setTimeout(() => {
      const changes = computeRelationshipChanges(
        nodesRef.current,
        edgesRef.current,
        characters
      );
      setComputedChanges((prev) => (prev.length === 0 && changes.length === 0 ? prev : changes));
      setHasRelationshipChanges(changes.length > 0);
    }, RELATIONSHIP_SYNC_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [topologyKey, characters]);

  const handleExportRelationships = useCallback(async () => {
    if (computedChanges.length === 0) return;

    if (
      window.confirm(
        `บันทึกการเปลี่ยนแปลงสายสัมพันธ์ (${computedChanges.length} ตัวละคร)?\n(Export canvas relationships to character profiles?)`
      )
    ) {
      for (const change of computedChanges) {
        const updatedChar = {
          ...change.character,
          relationships: JSON.stringify(change.newRelationships, null, 2),
        };
        if (onSaveCharacter) {
          await onSaveCharacter(updatedChar);
        }
      }
      alert('บันทึกข้อมูลสำเร็จ (Relationships exported successfully!)');
    }
  }, [computedChanges, onSaveCharacter]);

  return {
    hasRelationshipChanges,
    handleExportRelationships,
  };
};

export default useCanvasRelationshipSync;
