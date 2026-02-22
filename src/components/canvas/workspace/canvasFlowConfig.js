import { MarkerType } from "reactflow";
import CharacterNode from "../CharacterNode";
import PlaceNode from "../PlaceNode";
import TextNode from "../TextNode";
import SceneNode from "../SceneNode";
import ImageNode from "../ImageNode";

export const CANVAS_NODE_TYPES = {
  characterNode: CharacterNode,
  placeNode: PlaceNode,
  textNode: TextNode,
  sceneNode: SceneNode,
  imageNode: ImageNode,
};

export const DEFAULT_EDGE_OPTIONS = {
  type: "smoothstep",
  animated: false,
  style: { stroke: "#ef4444", strokeWidth: 2 },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: "#ef4444",
  },
};

export default {
  CANVAS_NODE_TYPES,
  DEFAULT_EDGE_OPTIONS,
};

