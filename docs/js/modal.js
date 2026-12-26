/**
 * js/modal.js — Bureau Drag-and-Drop (index.html) & Modales (chatrooms.html)
 * Sans createModalController : clic sur une icône = navigation directe.
 */

const STORAGE_KEY = "astrohub_desktop_order_v1";

function syncBodyScrollLock() {
  const hasOpenModal = document.querySelector(".kb-modal-backdrop:not([hidden])");
  document.body.classList.toggle("modal-open", Boolean(hasOpenModal));
}

export function initDesktopDragAndDrop(gridEl, onOpenItem) {
  if (!gridEl) return;

  // Restauration de l'ordre mémorisé
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(saved) && saved.length) {
      const byId = new Map(
        [...gridEl.children].map((el) => [el.dataset.id || el.dataset.modalTrigger, el])
      );
      saved.forEach((id) => {
        if (byId.has(id)) gridEl.appendChild(byId.get(id));
      });
    }
  } catch (_) {}

  const saveOrder = () => {
    const order = [...gridEl.children].map(
      (el) => el.dataset.id || el.dataset.modalTrigger
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
  };

  let draggedEl = null;
  let moved = false;
  let startX = 0;
  let startY = 0;

  const swapElements = (source, target) => {
    if (!source || !target || source === target) return;
    const nodes = [...gridEl.children];
    const sIdx = nodes.indexOf(source);
    const tIdx = nodes.indexOf(target);
    if (sIdx < tIdx) {
      gridEl.insertBefore(source, target.nextSibling);
    } else {
      gridEl.insertBefore(source, target);
    }
    saveOrder();
  };

  gridEl.addEventListener("pointerdown", (e) => {
    const icon = e.target.closest(".desktop-icon");
    if (!icon) return;
    draggedEl = icon;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    icon.setPointerCapture(e.pointerId);
  });

  gridEl.addEventListener("pointermove", (e) => {
    if (!draggedEl) return;
    if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
      moved = true;
      draggedEl.classList.add("dragging");
    }
    if (!moved) return;

    draggedEl.style.pointerEvents = "none";
    const under = document.elementFromPoint(e.clientX, e.clientY);
    draggedEl.style.pointerEvents = "";
    const target = under ? under.closest(".desktop-icon") : null;

    gridEl.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
    if (target && target !== draggedEl) {
      target.classList.add("drag-over");
      swapElements(draggedEl, target);
    }
  });

  const endPointer = () => {
    if (!draggedEl) return;
    const current = draggedEl;
    const wasDrag = moved;
    current.classList.remove("dragging");
    gridEl.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
    draggedEl = null;
    moved = false;

    if (!wasDrag && typeof onOpenItem === "function") {
      onOpenItem(current);
    }
  };

  gridEl.addEventListener("pointerup", endPointer);
  gridEl.addEventListener("pointercancel", endPointer);
}

export function enhanceChatroomModals() {
  const backdrops = [...document.querySelectorAll(".kb-modal-backdrop")];

  const closeBackdrop = (el) => {
    el.hidden = true;
    el.classList.remove("open");
    syncBodyScrollLock();
  };

  backdrops.forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeBackdrop(backdrop);
    });

    const observer = new MutationObserver(() => {
      backdrop.classList.toggle("open", !backdrop.hidden);
      syncBodyScrollLock();
    });
    observer.observe(backdrop, { attributes: true, attributeFilter: ["hidden"] });
  });

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    backdrops.forEach((backdrop) => {
      if (!backdrop.hidden) closeBackdrop(backdrop);
    });
  });
}
