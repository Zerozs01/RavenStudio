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

function getModalOffset(node) {
  const modal = node.closest?.('[role="dialog"]');
  if (modal && window.getComputedStyle(modal).transform !== "none") {
    const modalRect = modal.getBoundingClientRect();
    return { top: modalRect.top, left: modalRect.left };
  }
  return { top: 0, left: 0 };
}

function absoluteRect(node) {
  const data = node.getBoundingClientRect();
  const offset = getModalOffset(node);
  return {
    top: data.top - offset.top,
    left: data.left - offset.left,
    width: data.width,
    height: data.height,
  };
}

/**
 * Resolve the right X edge of the last text character on the first visual line
 * so the right drag handle mirrors the left drag handle tightly against the text.
 */
function getFirstLineTextRightEdge(element, lineHeight) {
  const measureRoot =
    element.querySelector?.('.toggle-summary-text, [data-type="toggle-summary-text"]') ||
    element;
  const walker = document.createTreeWalker(measureRoot, NodeFilter.SHOW_TEXT);
  const lineRects = [];
  let textNode;
  while ((textNode = walker.nextNode())) {
    if (!textNode.nodeValue || textNode.nodeValue.length === 0) continue;
    const range = document.createRange();
    range.selectNodeContents(textNode);
    for (const r of range.getClientRects()) {
      if (r.width > 0 && r.height > 0) {
        lineRects.push(r);
      }
    }
  }
  if (lineRects.length === 0) {
    return null;
  }
  const firstTop = lineRects[0].top;
  let maxRight = lineRects[0].right;
  for (const r of lineRects) {
    if (Math.abs(r.top - firstTop) < lineHeight * 0.75 && r.right > maxRight) {
      maxRight = r.right;
    }
  }
  return maxRight - getModalOffset(element).left;
}

function getOutermostList(elem, boundary) {
  let list = elem.closest?.("ul, ol");
  while (list) {
    const parentList = list.parentElement?.closest?.("ul, ol");
    if (parentList && (!boundary || boundary.contains(parentList))) {
      list = parentList;
    } else {
      break;
    }
  }
  return list;
}

function nodeDOMAtCoords(coords, options) {
  const elements = document.elementsFromPoint(coords.x, coords.y);

  // 1. Toggle list: hide drag handle for sub-content inside .toggle-content,
  // and target the entire toggle-item when hovering on its header (.toggle-summary).
  for (const elem of elements) {
    const toggleContent = elem.closest?.('.toggle-content, [data-type="toggle-content"]');
    if (toggleContent && toggleContent.closest?.(".ProseMirror")) {
      return null;
    }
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
      return toggleItem;
    }
  }

  // 2. Check if hovered element is inside or on a blockquote / callout container.
  // Main container is targeted only when cursor is tightly at or outside its left border (<= left + 5).
  // Inside the content area, individual child elements (or whole list block) are targeted.
  for (const elem of elements) {
    const container = elem.closest?.(
      'blockquote, .quote-block, .callout-block, [data-callout], [data-node-type="callout"]'
    );
    if (container && container.closest?.(".ProseMirror")) {
      const containerRect = container.getBoundingClientRect();
      const originX = coords.originX ?? coords.x;

      if (
        originX <= containerRect.left + 5 ||
        originX >= containerRect.right - 5
      ) {
        return container;
      }

      const outerList = getOutermostList(elem, container);
      if (outerList) {
        return outerList;
      }

      const childBlock = Array.from(container.children).find(
        (child) => child === elem || child.contains(elem)
      );
      if (childBlock) {
        return childBlock;
      }

      const childAtY = Array.from(container.children).find((child) => {
        const r = child.getBoundingClientRect();
        return coords.y >= r.top && coords.y <= r.bottom;
      });
      if (childAtY) {
        return childAtY;
      }

      return container;
    }
  }

  // 3. Bullet/Ordered Lists: target the outermost list container (single drag handle per list)
  for (const elem of elements) {
    const outerList = getOutermostList(elem);
    if (outerList && outerList.closest?.(".ProseMirror")) {
      return outerList;
    }
  }

  const selectors = [
    "ul",
    "ol",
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
    // 1. Toggle item: always resolve to toggleItem start
    for (let d = $pos.depth; d > 0; d--) {
      const node = $pos.node(d);
      if (node.type.name === "toggleItem") {
        return $pos.before(d);
      }
    }

    // 2. List blocks: resolve to outermost list container (single drag handle for the entire list)
    let outerListDepth = -1;
    for (let d = $pos.depth; d > 0; d--) {
      const name = $pos.node(d).type.name;
      if (name === "bulletList" || name === "orderedList" || name === "taskList") {
        outerListDepth = d;
      } else if (name === "blockquote" || name === "callout") {
        break;
      }
    }
    if (outerListDepth > 0) {
      return $pos.before(outerListDepth);
    }

    // Default behavior for other block nodes
    return $pos.before($pos.depth);
  }
  return pos;
}

function DragHandlePlugin(options) {
  const HANDLE_GAP = 2;
  const DRAG_ZONE_THRESHOLD = 28;
  let listType = "";
  let currentTargetNode = null;
  let lastNodeBounds = null;
  let rafId = null;
  let dragHandleElement = null;
  let dragHandleRightElement = null;

  function getHandles() {
    return [dragHandleElement, dragHandleRightElement].filter(Boolean);
  }

  function resolveHandleVisibilityMode(x, bounds) {
    if (!bounds || !dragHandleRightElement) return "left";
    const inLeftZone = x <= bounds.left + DRAG_ZONE_THRESHOLD;
    const inRightZone = x >= bounds.right - DRAG_ZONE_THRESHOLD;
    if (inLeftZone && inRightZone) {
      return Math.abs(x - bounds.left) <= Math.abs(bounds.right - x)
        ? "left"
        : "right";
    }
    if (inLeftZone) return "left";
    if (inRightZone) return "right";
    return "none";
  }

  function resolveTargetNodeFromHandleEvent(event) {
    if (currentTargetNode instanceof Element) {
      return currentTargetNode;
    }
    const isRight = event.currentTarget === dragHandleRightElement;
    const offsetX = (50 + options.dragHandleWidth) * (isRight ? -1 : 1);
    return (
      nodeDOMAtCoords(
        {
          x: event.clientX + offsetX,
          y: event.clientY,
          originX: event.clientX,
        },
        options
      ) ||
      nodeDOMAtCoords(
        {
          x: event.clientX,
          y: event.clientY,
          originX: event.clientX,
        },
        options
      )
    );
  }

  function handleDragStart(event, view) {
    view.focus();
    if (!event.dataTransfer) return;

    const node = resolveTargetNodeFromHandleEvent(event);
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
    view.dom.classList.add("dragging");
    view.dragging = { slice, move: !event.ctrlKey };
  }

  function setHandleShown(handle, visible) {
    if (!handle) return;
    handle.classList.toggle("hide", !visible);
    handle.classList.toggle("show", visible);
  }
  function setActiveHandleVisibility(mode = "both") {
    setHandleShown(dragHandleElement, mode === "left" || mode === "both");
    setHandleShown(dragHandleRightElement, mode === "right" || mode === "both");
  }
  function hideDragHandle() {
    for (const handle of getHandles()) {
      setHandleShown(handle, false);
    }
    currentTargetNode = null;
    lastNodeBounds = null;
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

      function initHandle(el, extraClass) {
        el.draggable = true;
        el.dataset.dragHandle = "";
        el.classList.add("drag-handle");
        if (extraClass) el.classList.add(extraClass);
        return el;
      }

      dragHandleElement = initHandle(
        handleBySelector ?? document.createElement("div")
      );
      dragHandleRightElement = handleBySelector
        ? null
        : initHandle(document.createElement("div"), "drag-handle-right");

      function resetDragState() {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        view.dom.classList.remove("dragging");
        // Clear stale ProseMirror dragging state when drag ends outside view.dom (e.g. via dragHandleElement)
        if (view.dragging) {
          view.dragging = null;
        }
        hideDragHandle();
      }

      function onDragHandleDragStart(e) {
        handleDragStart(e, view);
      }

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

      function onDragHandleClick(e) {
        e.preventDefault();
        e.stopPropagation();
        view.focus();
        const node = resolveTargetNodeFromHandleEvent(e);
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

      function onLeftHandleMouseEnter() {
        setActiveHandleVisibility("left");
      }

      function onRightHandleMouseEnter() {
        setActiveHandleVisibility("right");
      }

      for (const handle of getHandles()) {
        handle.addEventListener("dragstart", onDragHandleDragStart);
        handle.addEventListener("dragend", resetDragState);
        handle.addEventListener("drag", onDragHandleDrag);
        handle.addEventListener("click", onDragHandleClick);
        if (!handleBySelector) {
          view?.dom?.parentElement?.appendChild(handle);
        }
      }
      dragHandleElement?.addEventListener("mouseenter", onLeftHandleMouseEnter);
      dragHandleRightElement?.addEventListener("mouseenter", onRightHandleMouseEnter);

      document.addEventListener("dragend", resetDragState, true);
      window.addEventListener("blur", resetDragState);
      hideDragHandle();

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
          dragHandleElement?.removeEventListener("mouseenter", onLeftHandleMouseEnter);
          dragHandleRightElement?.removeEventListener("mouseenter", onRightHandleMouseEnter);
          for (const handle of getHandles()) {
            if (!handleBySelector) {
              handle.remove?.();
            }
            handle.removeEventListener("drag", onDragHandleDrag);
            handle.removeEventListener("dragstart", onDragHandleDragStart);
            handle.removeEventListener("dragend", resetDragState);
            handle.removeEventListener("click", onDragHandleClick);
          }
          document.removeEventListener("dragend", resetDragState, true);
          window.removeEventListener("blur", resetDragState);
          dragHandleElement = null;
          dragHandleRightElement = null;
          currentTargetNode = null;
          lastNodeBounds = null;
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
            event.target === dragHandleRightElement ||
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

            // Test directly under cursor first, fallback to left/right gutter offsets
            let node = nodeDOMAtCoords(
              {
                x: clientX,
                y: clientY,
                originX: clientX,
              },
              options
            );
            if (!node) {
              node =
                nodeDOMAtCoords(
                  {
                    x: clientX + 50 + options.dragHandleWidth,
                    y: clientY,
                    originX: clientX,
                  },
                  options
                ) ||
                nodeDOMAtCoords(
                  {
                    x: clientX - 50 - options.dragHandleWidth,
                    y: clientY,
                    originX: clientX,
                  },
                  options
                );
            }
            const notDragging = node?.closest(".not-draggable");
            const excludedTagList = options.excludedTags.join(", ");

            if (
              !(node instanceof Element) ||
              (excludedTagList && node.matches(excludedTagList)) ||
              notDragging
            ) {
              hideDragHandle();
              return;
            }

            // Cache hit: avoid expensive getComputedStyle / getBoundingClientRect layout thrashing
            if (node === currentTargetNode && lastNodeBounds) {
              setActiveHandleVisibility(
                resolveHandleVisibilityMode(clientX, lastNodeBounds)
              );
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
            } else if (node.matches?.("ul, ol")) {
              const firstLi = node.querySelector("li");
              if (firstLi) {
                alignTarget = firstLi;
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

            if (!dragHandleElement) return;
            const handleWidth = dragHandleElement.offsetWidth || 12;
            const modalOffset = getModalOffset(node);
            dragHandleElement.style.left = `${rect.left - handleWidth - HANDLE_GAP}px`;
            dragHandleElement.style.top = `${rect.top}px`;

            let rightEdge = rect.left + rect.width;
            const isContainerOrHr = node.matches?.(
              'blockquote, .quote-block, .callout-block, [data-callout], [data-node-type="callout"], hr'
            );
            if (!isContainerOrHr) {
              const textRight = getFirstLineTextRightEdge(alignTarget, lineHeight);
              if (textRight !== null) {
                rightEdge = textRight;
              } else {
                const media = alignTarget.querySelector?.("img, video, canvas, svg");
                if (media) {
                  const mediaRect = absoluteRect(media);
                  rightEdge = mediaRect.left + mediaRect.width;
                } else {
                  rightEdge = alignRect.left + 4;
                }
              }
            }

            if (dragHandleRightElement) {
              const rightWidth = dragHandleRightElement.offsetWidth || handleWidth;
              const scrollParent = view.dom.closest(".overflow-y-auto, .overflow-auto");
              const maxRight =
                (scrollParent
                  ? scrollParent.getBoundingClientRect().right
                  : window.innerWidth) -
                rightWidth -
                4;
              dragHandleRightElement.style.left = `${Math.min(rightEdge + HANDLE_GAP, maxRight)}px`;
              dragHandleRightElement.style.top = `${rect.top}px`;
            }

            lastNodeBounds = {
              left: rect.left + modalOffset.left,
              right: rightEdge + modalOffset.left,
            };
            setActiveHandleVisibility(
              resolveHandleVisibilityMode(clientX, lastNodeBounds)
            );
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
            if (view.dragging) {
              view.dragging = null;
            }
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
          if (view.dragging) {
            view.dragging = null;
          }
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
