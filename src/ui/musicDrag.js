import { chipPosition } from "./musicChip.js";

/*
  Deixa arrastar o chip da música sobre a foto (no celular e no computador).
  layer = caixa com o formato da foto; chip = o elemento que se move; get/set = leem e gravam { x, y } de 0 a 1.
*/
export function enableMusicDrag(layer, chip, { get, set }) {
  const place = () => { const { x, y } = get(); chip.style.cssText = chipPosition(x, y); };
  place();
  chip.style.touchAction = "none";
  let drag = null;
  chip.addEventListener("pointerdown", event => {
    if (event.target.closest("[data-music-remove]")) return;
    const box = layer.getBoundingClientRect();
    const mine = chip.getBoundingClientRect();
    drag = { id: event.pointerId, dx: event.clientX - mine.left, dy: event.clientY - mine.top };
    chip.setPointerCapture?.(event.pointerId);
    chip.classList.add("is-dragging");
    event.preventDefault();
  });
  chip.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const box = layer.getBoundingClientRect();
    const w = chip.offsetWidth, h = chip.offsetHeight;
    const left = Math.min(Math.max(0, event.clientX - box.left - drag.dx), Math.max(0, box.width - w));
    const top = Math.min(Math.max(0, event.clientY - box.top - drag.dy), Math.max(0, box.height - h));
    set({ x: box.width - w > 1 ? left / (box.width - w) : 0.5, y: box.height - h > 1 ? top / (box.height - h) : 0.5 });
    place();
    event.preventDefault();
  });
  const end = event => { if (drag && event.pointerId === drag.id) { drag = null; chip.classList.remove("is-dragging"); } };
  chip.addEventListener("pointerup", end);
  chip.addEventListener("pointercancel", end);
}
