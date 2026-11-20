/**
 * GlobalDragHandle — Local fork of tiptap-extension-global-drag-handle
 * 
 * Forked to fix calcNodePos behavior inside toggleContent nodes.
 * Original: https://github.com/NiclasDev63/tiptap-extension-global-drag-handle
 * 
 * Changes from original:
 * - calcNodePos: Stops resolving at block nodes inside toggleContent/toggleItem
 *   instead of always going to the topmost parent, so individual paragraphs
 *   can be dragged out of toggle lists independently.
 *
 * @format
 */

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, NodeSelection, TextSelection } from "@tiptap/pm/state";
import { Slice, Fragment } from "@tiptap/pm/model";
import * as pmView from "@tiptap/pm/view";

function getPmView() {
  try {
    return pmView;
  } catch (error) {
    return null;
  }
}

function serializeForClipboard(view, slice) {
  if (view && typeof view.serializeForClipboard === "function") {
    return view.serializeForClipboard(slice);
  }
  const proseMirrorView = getPmView();
  if (proseMirrorView && typeof proseMirrorView?.__serializeForClipboard === "function") {
    return proseMirrorView.__serializeForClipboard(view, slice);
  }
  throw new Error("No supported clipboard serialization method found.");
}

function absoluteRect(node) {
  const data = node.getBoundingClientRect();
  const modal = node.closest('[role="dialog"]');
  if (modal && window.getComputedStyle(modal).transform !== "none") {
    const modalRect = modal.getBoundingClientRect();
    return {
      top: data.top - modalRect.top,
      left: data.left - modalRect.left,
      width: data.width,
      height: data.height,
    };
  }
  return {
    top: data.top,
    left: data.left,
    width: data.width,
    height: data.height,
  };
}

function nodeDOMAtCoords(coords, options) {
  const elements = document.elementsFromPoint(coords.x, coords.y);

  // 1. Check if hovered element is inside a callout container.
  // A callout is an atomic/grouped container block — dragging within or on its handle
  // should target the callout itself so it drags as an entire wrapped group.
  for (const elem of elements) {
    const callout = elem.closest?.(
      '.callout-block, [data-callout], [data-node-type="callout"]'
    );
    if (callout && callout.closest?.(".ProseMirror")) {
      return callout;
    }
  }

  // 2. Check if hovered element is inside a toggle header (summary) or toggle container.
  // Hovering on the toggle header or its arrow should target the toggle-item itself
  // so dragging the handle moves the entire toggle and its contents.
  for (const elem of elements) {
    const toggleSummary = elem.closest?.(
      '.toggle-summary, [data-type="toggle-summary"]'
    );
    if (toggleSummary) {
      const toggleItem = toggleSummary.closest?.(
        '.toggle-item, [data-type="toggle-item"]'
      );
      if (toggleItem && toggleItem.closest?.(".ProseMirror")) {
        return toggleItem;
      }
    }
    const toggleItem = elem.closest?.(
      '.toggle-item, [data-type="toggle-item"]'
    );
    if (toggleItem && toggleItem.closest?.(".ProseMirror")) {
      const childBlock = elem.closest?.('.toggle-content > *');
      if (!childBlock) {
        return toggleItem;
      }
    }
  }

  const selectors = [
    "li",
    'p:not(:first-child)',
    "pre",
    "blockquote",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "hr",
    ...options.customNodes.map((node) => `[data-type=${node}]`),
  ].join(", ");

  return elements.find(
    (elem) =>
      elem.parentElement?.matches?.(".ProseMirror") || elem.matches(selectors)
  );
}

/**
 * PATCHED: nodePosAtDOM — Use view.posAtDOM for direct DOM-to-position mapping.
 *
 * Original used posAtCoords().inside which can resolve to the wrong depth
 * inside nested structures with pointer-events:none (like toggleContent).
 * posAtDOM gives us the exact ProseMirror position for a known DOM node.
 */
function nodePosAtDOM(node, view, options) {
  // Try direct DOM-to-doc position mapping first (more reliable inside toggles)
  try {
    const pos = view.posAtDOM(node, 0);
    if (pos != null && pos >= 0) {
      return pos;
    }
  } catch {
    // Fallback below
  }
  // Fallback: coordinate-based lookup
  const boundingRect = node.getBoundingClientRect();
  const isToggle = node.matches?.('.toggle-item, [data-type="toggle-item"]');
  return view.posAtCoords({
    left: boundingRect.left + 50 + options.dragHandleWidth,
    top: isToggle ? boundingRect.top + 10 : boundingRect.top + (boundingRect.height ? boundingRect.height / 2 : 1),
  })?.inside;
}

/**
 * PATCHED: calcNodePos — Resolve position to the correct block level.
 *
 * When inside a toggleContent node, returns the position of the direct child
 * block (e.g. paragraph) instead of climbing up to toggleItem.
 * Uses $pos.before() to get the node-start position suitable for NodeSelection.
 */
function calcNodePos(pos, view) {
  const $pos = view.state.doc.resolve(pos);

  if ($pos.depth > 0) {
    // 1. If inside a callout, always resolve to the start of the callout node
    // so the entire callout node with all nested blocks is selected as a group.
    for (let d = $pos.depth; d > 0; d--) {
      const node = $pos.node(d);
      if (node.type.name === "callout") {
        return $pos.before(d);
      }
    }

    // 2. When inside a toggleContent node, returns the position of the direct child
    // block (e.g. paragraph) instead of climbing up to toggleItem.
    for (let d = $pos.depth; d > 0; d--) {
      const node = $pos.node(d);
      if (node.type.name === "toggleContent") {
        if ($pos.depth > d) {
          // We're deeper than toggleContent — return position before the
          // direct child block that contains our cursor
          return $pos.before(d + 1);
        }
        // We're exactly at toggleContent depth — find the child node at cursor
        // $pos.pos is inside toggleContent, nodeAfter is the next child block
        if ($pos.nodeAfter) {
          return $pos.pos;
        }
        // Edge case: at the end of toggleContent, use start of first child
        return $pos.start(d);
      }
    }
    // Default behavior for other block nodes
    return $pos.before($pos.depth);
  }
  return pos;
}

function DragHandlePlugin(options) {
  let listType = "";
  let currentTargetNode = null;
  let rafId = null;

  function handleDragStart(event, view) {
    view.focus();
    if (!event.dataTransfer) return;

    const node =
      currentTargetNode ||
      nodeDOMAtCoords(
        {
          x: event.clientX + 50 + options.dragHandleWidth,
          y: event.clientY,
        },
        options
      );
    if (!(node instanceof Element)) return;

    let draggedNodePos = nodePosAtDOM(node, view, options);
    if (draggedNodePos == null || draggedNodePos < 0) return;
    draggedNodePos = calcNodePos(draggedNodePos, view);

    // Verify the position points to a valid node for NodeSelection
    const resolvedDragPos = view.state.doc.resolve(draggedNodePos);
    const draggedNode = view.state.doc.nodeAt(draggedNodePos);
    
    // If nodeAt returns null, we're between nodes — adjust to point at a real node
    if (!draggedNode) {
      // Try resolving: if we're inside a block, go to block start
      if (resolvedDragPos.depth > 0) {
        draggedNodePos = resolvedDragPos.before(resolvedDragPos.depth);
      } else {
        return; // Can't determine valid position
      }
    }

    const { from, to } = view.state.selection;
    const diff = from - to;
    const fromSelectionPos = calcNodePos(from, view);
    let differentNodeSelected = false;

    const nodePos = view.state.doc.resolve(fromSelectionPos);
    if (nodePos.node().type.name === "doc") {
      differentNodeSelected = true;
    } else {
      try {
        const nodeSelection = NodeSelection.create(
          view.state.doc,
          nodePos.before()
        );
        differentNodeSelected = !(
          draggedNodePos + 1 >= nodeSelection.$from.pos &&
          draggedNodePos <= nodeSelection.$to.pos
        );
      } catch {
        differentNodeSelected = true;
      }
    }

    let selection = view.state.selection;
    const isCallout = draggedNode && draggedNode.type.name === "callout";

    if (
      !isCallout &&
      !differentNodeSelected &&
      diff !== 0 &&
      !(view.state.selection instanceof NodeSelection)
    ) {
      const endSelection = NodeSelection.create(view.state.doc, to - 1);
      selection = TextSelection.create(
        view.state.doc,
        draggedNodePos,
        endSelection.$to.pos
      );
    } else {
      try {
        selection = NodeSelection.create(view.state.doc, draggedNodePos);
        if (
          selection.node.type.isInline ||
          selection.node.type.name === "tableRow"
        ) {
          let $pos = view.state.doc.resolve(selection.from);
          selection = NodeSelection.create(view.state.doc, $pos.before());
        }
      } catch {
        // If NodeSelection fails, try selecting at parent level
        if (resolvedDragPos.depth > 0) {
          try {
            selection = NodeSelection.create(
              view.state.doc,
              resolvedDragPos.before(resolvedDragPos.depth)
            );
          } catch {
            return;
          }
        } else {
          return;
        }
      }
    }

    view.dispatch(view.state.tr.setSelection(selection));

    if (
      view.state.selection instanceof NodeSelection &&
      view.state.selection.node.type.name === "listItem"
    ) {
      listType = node.parentElement.tagName;
    }

    // Get the content slice from the selection
    let slice = view.state.selection.content();

    // Note: Content inside toggleContent is already normal paragraphs,
    // so no normalization is needed. The Slice from selection.content()
    // has the correct openStart/openEnd for ProseMirror's drop handler.

    const { dom, text } = serializeForClipboard(view, slice);
    event.dataTransfer.clearData();
    event.dataTransfer.setData("text/html", dom.innerHTML);
    event.dataTransfer.setData("text/plain", text);
    event.dataTransfer.effectAllowed = "copyMove";
    event.dataTransfer.setDragImage(node, 0, 0);
    view.dragging = { slice, move: !event.ctrlKey };
  }

  let dragHandleElement = null;

  function hideDragHandle() {
    if (dragHandleElement) {
      dragHandleElement.classList.add("hide");
      dragHandleElement.classList.remove("show");
    }
    currentTargetNode = null;
  }
  function showDragHandle() {
    if (dragHandleElement) {
      dragHandleElement.classList.remove("hide");
      dragHandleElement.classList.add("show");
    }
  }
  function hideHandleOnEditorOut(event) {
    if (event.target instanceof Element) {
      const relatedTarget = event.relatedTarget;
      const isInsideEditor =
        relatedTarget?.classList.contains("tiptap") ||
        relatedTarget?.classList.contains("drag-handle");
      if (isInsideEditor) return;
    }
    hideDragHandle();
  }

  return new Plugin({
    key: new PluginKey(options.pluginKey),
    view: (view) => {
      const handleBySelector = options.dragHandleSelector
        ? document.querySelector(options.dragHandleSelector)
        : null;
      dragHandleElement = handleBySelector ?? document.createElement("div");
      dragHandleElement.draggable = true;
      dragHandleElement.dataset.dragHandle = "";
      dragHandleElement.classList.add("drag-handle");

      function onDragHandleDragStart(e) {
        handleDragStart(e, view);
      }
      dragHandleElement.addEventListener("dragstart", onDragHandleDragStart);

      function onDragHandleDrag(e) {
        hideDragHandle();
        if (!e.clientY) return;
        const scrollContainer =
          view.dom.closest(".overflow-y-auto, .overflow-auto") ||
          document.documentElement;
        const rect = scrollContainer.getBoundingClientRect
          ? scrollContainer.getBoundingClientRect()
          : { top: 0, bottom: window.innerHeight };
        if (e.clientY < rect.top + options.scrollTreshold) {
          scrollContainer.scrollBy({ top: -20, behavior: "auto" });
        } else if (e.clientY > rect.bottom - options.scrollTreshold) {
          scrollContainer.scrollBy({ top: 20, behavior: "auto" });
        }
      }
      dragHandleElement.addEventListener("drag", onDragHandleDrag);
      hideDragHandle();

      function onDragHandleClick(e) {
        e.preventDefault();
        e.stopPropagation();
        view.focus();
        let node = nodeDOMAtCoords(
          {
            x: e.clientX + 50 + options.dragHandleWidth,
            y: e.clientY,
          },
          options
        );
        if (!(node instanceof Element)) {
          node = nodeDOMAtCoords({ x: e.clientX, y: e.clientY }, options);
        }
        if (!(node instanceof Element)) return;
        let targetPos = nodePosAtDOM(node, view, options);
        if (targetPos == null || targetPos < 0) return;
        targetPos = calcNodePos(targetPos, view);
        try {
          const selection = NodeSelection.create(view.state.doc, targetPos);
          view.dispatch(view.state.tr.setSelection(selection));
        } catch {
          // fallback
        }
      }
      dragHandleElement.addEventListener("click", onDragHandleClick);

      if (!handleBySelector) {
        view?.dom?.parentElement?.appendChild(dragHandleElement);
      }
      view?.dom?.parentElement?.addEventListener(
        "mouseout",
        hideHandleOnEditorOut
      );

      return {
        destroy: () => {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          if (!handleBySelector) {
            dragHandleElement?.remove?.();
          }
          dragHandleElement?.removeEventListener("drag", onDragHandleDrag);
          dragHandleElement?.removeEventListener(
            "dragstart",
            onDragHandleDragStart
          );
          dragHandleElement?.removeEventListener("click", onDragHandleClick);
          dragHandleElement = null;
          currentTargetNode = null;
          view?.dom?.parentElement?.removeEventListener(
            "mouseout",
            hideHandleOnEditorOut
          );
        },
      };
    },
    props: {
      handleDOMEvents: {
        mousemove: (view, event) => {
          if (
            !view.editable ||
            view.dragging ||
            view.dom.classList.contains("dragging")
          ) {
            return;
          }
          if (
            event.target === dragHandleElement ||
            event.target?.closest?.(".drag-handle")
          ) {
            return;
          }

          const clientX = event.clientX;
          const clientY = event.clientY;

          if (rafId) {
            cancelAnimationFrame(rafId);
          }

          rafId = requestAnimationFrame(() => {
            rafId = null;
            if (!view.dom?.isConnected) return;

            // Test directly under cursor first, fallback to offset for gutter hovering
            let node = nodeDOMAtCoords(
              {
                x: clientX,
                y: clientY,
              },
              options
            );
            if (!node) {
              node = nodeDOMAtCoords(
                {
                  x: clientX + 50 + options.dragHandleWidth,
                  y: clientY,
                },
                options
              );
            }
            const notDragging = node?.closest(".not-draggable");
            const excludedTagList = options.excludedTags
              .concat(["ol", "ul"])
              .join(", ");

            if (
              !(node instanceof Element) ||
              node.matches(excludedTagList) ||
              notDragging
            ) {
              hideDragHandle();
              return;
            }

            // Cache hit: avoid expensive getComputedStyle / getBoundingClientRect layout thrashing
            if (
              node === currentTargetNode &&
              dragHandleElement &&
              !dragHandleElement.classList.contains("hide")
            ) {
              return;
            }
            currentTargetNode = node;

            let alignTarget = node;
            if (
              node.matches?.(
                '.callout-block, [data-callout], [data-node-type="callout"]'
              )
            ) {
              const firstChild = node.querySelector(
                "p, h1, h2, h3, h4, h5, h6, li"
              );
              if (firstChild) {
                alignTarget = firstChild;
              }
            } else if (
              node.matches?.('.toggle-item, [data-type="toggle-item"]')
            ) {
              const summary = node.querySelector(
                '.toggle-summary, [data-type="toggle-summary"]'
              );
              if (summary) {
                alignTarget = summary;
              }
            }

            const compStyle = window.getComputedStyle(alignTarget);
            const parsedLineHeight = parseInt(compStyle.lineHeight, 10);
            const lineHeight = isNaN(parsedLineHeight)
              ? parseInt(compStyle.fontSize, 10) * 1.2
              : parsedLineHeight;
            const paddingTop = parseInt(compStyle.paddingTop, 10);

            const rect = absoluteRect(node);
            const alignRect = absoluteRect(alignTarget);
            const handleHeight = dragHandleElement?.offsetHeight || 16;

            if (node.matches?.("hr") || node.tagName === "HR") {
              const hrBorderTop = parseFloat(compStyle.borderTopWidth) || 1;
              const hrHeight =
                alignRect.height && alignRect.height > 1
                  ? alignRect.height
                  : hrBorderTop;
              rect.top = alignRect.top + hrHeight / 2 - handleHeight / 2;
            } else if (
              alignTarget.matches?.(
                '.toggle-summary, [data-type="toggle-summary"]'
              )
            ) {
              // Align precisely to the vertical center of the toggle header line
              rect.top = alignRect.top + (alignRect.height - handleHeight) / 2;
            } else {
              rect.top =
                alignRect.top +
                (lineHeight - handleHeight) / 2 +
                (isNaN(paddingTop) ? 0 : paddingTop);
            }

            if (node.matches("ul:not([data-type=taskList]) li, ol li")) {
              rect.left -= options.dragHandleWidth;
            }
            rect.width = options.dragHandleWidth;

            if (!dragHandleElement) return;
            dragHandleElement.style.left = `${rect.left - rect.width}px`;
            dragHandleElement.style.top = `${rect.top}px`;
            showDragHandle();
          });
        },
        keydown: (view, event) => {
          hideDragHandle();
          if (
            event.key === "Escape" &&
            view.state.selection instanceof NodeSelection
          ) {
            const { to } = view.state.selection;
            try {
              const tr = view.state.tr.setSelection(
                TextSelection.near(view.state.doc.resolve(to))
              );
              view.dispatch(tr);
            } catch {
              // ignore
            }
          }
        },
        mousewheel: () => {
          hideDragHandle();
        },
        dragstart: (view) => {
          view.dom.classList.add("dragging");
        },
        drop: (view, event) => {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          // IMPORTANT: Do NOT remove "dragging" class synchronously here.
          // ProseMirror's built-in drop handler runs AFTER handleDOMEvents,
          // and it needs pointer-events:auto (from .dragging class) to correctly
          // resolve drop positions inside toggleContent.
          // Defer removal so ProseMirror processes the drop first.
          setTimeout(() => {
            view.dom.classList.remove("dragging");
            // After drop completes and node has moved to destination, clear node selection
            if (view.state.selection instanceof NodeSelection) {
              const { to } = view.state.selection;
              try {
                const tr = view.state.tr.setSelection(
                  TextSelection.near(view.state.doc.resolve(to))
                );
                view.dispatch(tr);
              } catch {
                // ignore
              }
            }
          }, 50);
          hideDragHandle();
          let droppedNode = null;
          const dropPos = view.posAtCoords({
            left: event.clientX,
            top: event.clientY,
          });
          if (!dropPos) return;

          if (view.state.selection instanceof NodeSelection) {
            droppedNode = view.state.selection.node;
          }
          if (!droppedNode) return;

          const resolvedPos = view.state.doc.resolve(dropPos.pos);
          const isDroppedInsideList =
            resolvedPos.parent.type.name === "listItem";

          if (
            view.state.selection instanceof NodeSelection &&
            view.state.selection.node.type.name === "listItem" &&
            !isDroppedInsideList &&
            listType == "OL"
          ) {
            const newList =
              view.state.schema.nodes.orderedList?.createAndFill(
                null,
                droppedNode
              );
            const slice = new Slice(Fragment.from(newList), 0, 0);
            view.dragging = { slice, move: !event.ctrlKey };
          }
        },
        dragend: (view) => {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          view.dom.classList.remove("dragging");
          hideDragHandle();
        },
      },
      handleClick: (view, pos, event) => {
        const target = event.target;
        if (target && (target.tagName === "HR" || target.matches?.("hr"))) {
          let hrPos = nodePosAtDOM(target, view, options);
          if (hrPos != null && hrPos >= 0) {
            hrPos = calcNodePos(hrPos, view);
            try {
              const selection = NodeSelection.create(view.state.doc, hrPos);
              view.dispatch(view.state.tr.setSelection(selection));
              view.focus();
              return true;
            } catch {
              // let default proceed
            }
          }
        }
        return false;
      },
    },
  });
}

const GlobalDragHandle = Extension.create({
  name: "globalDragHandle",
  addOptions() {
    return {
      dragHandleWidth: 20,
      scrollTreshold: 100,
      excludedTags: [],
      customNodes: [],
    };
  },
  addProseMirrorPlugins() {
    return [
      DragHandlePlugin({
        pluginKey: "globalDragHandle",
        dragHandleWidth: this.options.dragHandleWidth,
        scrollTreshold: this.options.scrollTreshold,
        dragHandleSelector: this.options.dragHandleSelector,
        excludedTags: this.options.excludedTags,
        customNodes: this.options.customNodes,
      }),
    ];
  },
});

export { DragHandlePlugin };
export default GlobalDragHandle;
