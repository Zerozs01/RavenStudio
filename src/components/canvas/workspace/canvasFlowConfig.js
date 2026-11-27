import { MarkerType } from "reactflow";
import CharacterNode from "../CharacterNode";
import PlaceNode from "../PlaceNode";
import TextNode from "../TextNode";
import SceneNode from "../SceneNode";
import ImageNode from "../ImageNode";
import FrameNode from "../FrameNode";
import TimelineNode from "../TimelineNode";
import MetricsRibbonNode from "../MetricsRibbonNode";

export const CANVAS_NODE_TYPES = {
  characterNode: CharacterNode,
  placeNode: PlaceNode,
  textNode: TextNode,
  sceneNode: SceneNode,
  imageNode: ImageNode,
  frameNode: FrameNode,
  timelineNode: TimelineNode,
  metricsRibbonNode: MetricsRibbonNode,
};


export const DEFAULT_EDGE_OPTIONS = {
  type: "smoothstep",
  animated: false,
  style: { stroke: "#74948C", strokeWidth: 2 },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: "#74948C",
  },
};

export default {
  CANVAS_NODE_TYPES,
  DEFAULT_EDGE_OPTIONS,
};

