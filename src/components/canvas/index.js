/** @format */

// Canvas Components Index
// Export all custom nodes and canvas-related components

export { default as CharacterNode } from "./CharacterNode";
export { default as PlaceNode } from "./PlaceNode";
export { default as TextNode } from "./TextNode";
export { default as SceneNode } from "./SceneNode";
export { default as ImageNode } from "./ImageNode";

// Node type mapping for ReactFlow
export const nodeTypes = {
  characterNode: require("./CharacterNode").default,
  placeNode: require("./PlaceNode").default,
  textNode: require("./TextNode").default,
  sceneNode: require("./SceneNode").default,
  imageNode: require("./ImageNode").default,
};
