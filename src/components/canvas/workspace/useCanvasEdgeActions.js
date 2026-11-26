import { useCallback } from 'react';
import { addEdge, MarkerType } from 'reactflow';
import { EDGE_DASH_PATTERNS } from './canvasConstants';

export const resolveEdgeStroke = (colorOrKey, edgeStyles = {}) => {
  if (typeof colorOrKey === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(colorOrKey)) {
    return colorOrKey;
  }
  return edgeStyles[colorOrKey]?.stroke || edgeStyles.red?.stroke || '#ef4444';
};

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
      const colorKey = edge.style?.stroke || edge.data?.colorKey || 'red';
      const dashStyle = edge.data?.dashStyle || (edge.data?.dashed ? 'dashed' : 'solid');
      setEditingEdge({ edge, x: event.clientX, y: event.clientY });
      setEdgeLabelInput(edge.label || '');
      setEdgeStyleInput(colorKey);
      setEdgeDashedInput(dashStyle);
      setEdgeNoteInput(edge.data?.relationshipNote || '');
    },
    [setEditingEdge, setEdgeLabelInput, setEdgeStyleInput, setEdgeDashedInput, setEdgeNoteInput]
  );

  const updateEdge = useCallback((overrides = {}) => {
    if (!editingEdge) {
      return;
    }

    const stroke = resolveEdgeStroke(edgeStyleInput, edgeStyles);
    const dashStyle =
      typeof edgeDashedInput === 'string'
        ? edgeDashedInput
        : edgeDashedInput
        ? 'dashed'
        : 'solid';
    const strokeDasharray = EDGE_DASH_PATTERNS[dashStyle];
    const strokeWidth = Math.max(1, Math.min(12, Number(overrides?.strokeWidth ?? editingEdge.edge?.style?.strokeWidth) || 2));
    const rounded =
      overrides?.rounded !== undefined
        ? Boolean(overrides.rounded)
        : editingEdge.edge?.style?.strokeLinecap === 'round';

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
            stroke,
            strokeWidth,
            strokeDasharray,
            strokeLinecap: rounded ? 'round' : 'butt',
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
          },
          data: {
            colorKey: edgeStyleInput,
            dashed: dashStyle !== 'solid',
            dashStyle,
            strokeWidth,
            rounded,
            relationshipNote: edgeNoteInput,
          },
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
