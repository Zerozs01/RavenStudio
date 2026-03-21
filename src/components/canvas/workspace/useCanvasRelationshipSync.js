import { useState, useEffect, useCallback } from 'react';

export const useCanvasRelationshipSync = ({
  nodes,
  edges,
  characters,
  onSaveCharacter,
}) => {
  const [hasRelationshipChanges, setHasRelationshipChanges] = useState(false);
  const [computedChanges, setComputedChanges] = useState([]);

  useEffect(() => {
    if (!nodes || !characters || !edges) return;

    const changes = [];

    characters.forEach((character) => {
      const charNodes = nodes.filter((n) => n.type === 'characterNode' && n.data?.refId === character.id);
      
      if (charNodes.length === 0) return;
      
      const nodeIds = charNodes.map(n => n.id);
      const charEdges = edges.filter((e) => nodeIds.includes(e.source) || nodeIds.includes(e.target));
      
      const canvasRels = [];
      const seenPairs = new Set();
      
      charEdges.forEach((e) => {
         const isSource = nodeIds.includes(e.source);
         const otherNodeId = isSource ? e.target : e.source;
         const otherNode = nodes.find(n => n.id === otherNodeId);
         if (!otherNode || otherNode.type !== 'characterNode') return;
         
         const otherChar = characters.find(c => c.id === otherNode.data?.refId);
         if (!otherChar) return;
         
         const relType = e.label || e.data?.relationshipLabel || '';
         const key = `${otherChar.id}-${relType}`;
         if (!seenPairs.has(key)) {
            seenPairs.add(key);
            canvasRels.push({
               target: otherChar.name,
               type: relType,
               note: e.data?.relationshipNote || '',
               color: e.data?.colorKey || 'gray'
            });
         }
      });

      let globalRels = [];
      if (typeof character.relationships === 'string' && character.relationships.trim().startsWith('[')) {
        try {
          globalRels = JSON.parse(character.relationships);
        } catch (e) {}
      } else if (Array.isArray(character.relationships)) {
        globalRels = character.relationships;
      }

      const normalize = (rels) => rels.map(r => ({
        target: r.target || '',
        type: r.type || '',
        note: r.note || '',
        color: r.color || 'gray'
      })).sort((a,b) => a.target.localeCompare(b.target));

      const canvasNorm = JSON.stringify(normalize(canvasRels));
      const globalNorm = JSON.stringify(normalize(globalRels));

      if (canvasNorm !== globalNorm) {
         changes.push({
           character,
           newRelationships: canvasRels
         });
      }
    });

    setComputedChanges(changes);
    setHasRelationshipChanges(changes.length > 0);
  }, [nodes, edges, characters]);

  const handleExportRelationships = useCallback(async () => {
    if (computedChanges.length === 0) return;

    if (window.confirm(`บันทึกการเปลี่ยนแปลงสายสัมพันธ์ (${computedChanges.length} ตัวละคร)?\n(Export canvas relationships to character profiles?)`)) {
      for (const change of computedChanges) {
        const updatedChar = {
           ...change.character,
           relationships: JSON.stringify(change.newRelationships, null, 2)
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
    handleExportRelationships
  };
};

export default useCanvasRelationshipSync;
