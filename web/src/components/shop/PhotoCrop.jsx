import React from "react";
import { dragBox } from "@shared/photo/cropBox.js";

const CORNERS = { tl: "left-0 top-0", tr: "left-full top-0", bl: "left-0 top-full", br: "left-full top-full" };
const STEPS = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] };

/** The photo with a frame to drag around the product. */
export default function PhotoCrop({ url, box, onChange }) {
  const drag = React.useRef(null);
  const pct = (v) => `${v * 100}%`;

  const start = (e) => {
    const grip = e.target.closest("[data-grip]");
    if (!grip) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { grip: grip.dataset.grip, x: e.clientX, y: e.clientY, box };
  };
  const move = (e) => {
    if (!drag.current) return;
    const { width, height } = e.currentTarget.getBoundingClientRect();
    onChange(dragBox(drag.current.box, drag.current.grip, (e.clientX - drag.current.x) / width, (e.clientY - drag.current.y) / height));
  };
  const end = () => { drag.current = null; };

  return (
    <div className="flex justify-center overflow-hidden rounded-xl" style={{ background: "#6b6b6b" }}>
      <div onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} className="relative overflow-hidden">
        <img src={url} alt="Your photo" draggable={false} className="block max-h-[52vh] max-w-full select-none" />
        <div data-grip="move" className="absolute cursor-move touch-none" style={{ left: pct(box.x), top: pct(box.y), width: pct(box.w), height: pct(box.h), border: "2px solid var(--brand-primary)", boxShadow: "0 0 0 100vmax rgb(0 0 0 / 0.5)" }}>
          {Object.entries(CORNERS).map(([name, place]) => (
            <button key={name} type="button" data-grip={name} aria-label={`Move the ${name[0] === "t" ? "top" : "bottom"} ${name[1] === "l" ? "left" : "right"} corner with the arrow keys`}
              onKeyDown={(e) => { if (STEPS[e.key]) { e.preventDefault(); onChange(dragBox(box, name, ...STEPS[e.key])); } }}
              className={`absolute ${place} flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center`}>
              <span className="h-5 w-5 rounded-full border-2 border-white" style={{ background: "var(--brand-primary)" }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
