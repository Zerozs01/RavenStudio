import { useCallback } from 'react';
import { addEdge, MarkerType } from 'reactflow';

const useCanvasEdgeActions = ({
  selectedEdgeStyle,
  edgeStyles,
  setEdges,
  markAsChanged,
  editingEdge,
  edgeLabelInput,
  edgeStyleInput,
  edgeDashedInput,
  edgeNoteInput,
  setEditingEdge,
  setEdgeLabelInput,
  setEdgeStyleInput,
  setEdgeDashedInput,
  setEdgeNoteInput,
}) => {
  const onConnect = useCallback(
    (params) => {
      const style = edgeStyles[selectedEdgeStyle] || edgeStyles.red;
      const newEdge = {
        ...params,
        type: 'smoothstep',
        animated: false,
        style: {
          stroke: style.stroke,
          strokeWidth: 2,
          strokeDasharray: style.dashed ? '5 5' : undefined,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: style.stroke,
        },
        label: '',
        labelStyle: { fill: '#fff', fontWeight: 700, fontSize: 10 },
        labelBgStyle: { fill: '#1a1a1a', fillOpacity: 0.9 },
        labelBgPadding: [4, 4],
        labelBgBorderRadius: 4,
        data: { colorKey: selectedEdgeStyle, dashed: false, relationshipNote: '' },
      };
      setEdges((currentEdges) => addEdge(newEdge, currentEdges));
      markAsChanged();
    },
    [selectedEdgeStyle, edgeStyles, setEdges, markAsChanged]
  );

  const onEdgeClick = useCallback(
    (event, edge) => {
      event.stopPropagation();
      const colorKey = edge.data?.colorKey || 'red';
      setEditingEdge({ edge, x: event.clientX, y: event.clientY });
      setEdgeLabelInput(edge.label || '');
      setEdgeStyleInput(colorKey);
      setEdgeDashedInput(edge.data?.dashed || false);
      setEdgeNoteInput(edge.data?.relationshipNote || '');
    },
    [setEditingEdge, setEdgeLabelInput, setEdgeStyleInput, setEdgeDashedInput, setEdgeNoteInput]
  );

  const updateEdge = useCallback(() => {
    if (!editingEdge) {
      return;
    }

    const style = edgeStyles[edgeStyleInput] || edgeStyles.red;
    setEdges((currentEdges) =>
      currentEdges.map((edge) => {
        if (edge.id !== editingEdge.edge.id) {
          return edge;
        }

        return {
          ...edge,
          label: edgeLabelInput,
          style: {
            ...edge.style,
            stroke: style.stroke,
            strokeDasharray: edgeDashedInput ? '5 5' : undefined,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: style.stroke,
          },
          data: { colorKey: edgeStyleInput, dashed: edgeDashedInput, relationshipNote: edgeNoteInput },
        };
      })
    );

    setEditingEdge(null);
    markAsChanged();
  }, [
    editingEdge,
    edgeLabelInput,
    edgeStyleInput,
    edgeDashedInput,
    edgeNoteInput,
    edgeStyles,
    setEdges,
    setEditingEdge,
    markAsChanged,
  ]);

  const deleteEdge = useCallback(() => {
    if (!editingEdge) {
      return;
    }

    setEdges((currentEdges) =>
      currentEdges.filter((edge) => edge.id !== editingEdge.edge.id)
    );
    setEditingEdge(null);
    markAsChanged();
  }, [editingEdge, setEdges, setEditingEdge, markAsChanged]);

  return {
    onConnect,
    onEdgeClick,
    updateEdge,
    deleteEdge,
  };
};

export default useCanvasEdgeActions;
