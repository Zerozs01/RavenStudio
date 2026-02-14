/** @format */

// Canvas Components Index
// Export all custom nodes and canvas-related components

export { default as CharacterNode } from "./CharacterNode";
export { default as PlaceNode } from "./PlaceNode";
export { default as TextNode } from "./TextNode";
export { default as SceneNode } from "./SceneNode";
export { default as ImageNode } from "./ImageNode";

import CharacterNode from "./CharacterNode";
import PlaceNode from "./PlaceNode";
import TextNode from "./TextNode";
import SceneNode from "./SceneNode";
import ImageNode from "./ImageNode";

// Node type mapping for ReactFlow
export const nodeTypes = {
  characterNode: CharacterNode,
  placeNode: PlaceNode,
  textNode: TextNode,
  sceneNode: SceneNode,
  imageNode: ImageNode,
};
