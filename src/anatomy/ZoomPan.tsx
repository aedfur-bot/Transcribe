import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  /** [minX, minY, width, height] of the artwork. */
  viewBox: [number, number, number, number];
  label: string;
  children: ReactNode;
  /** Called with a ref the children can read to ignore the click that ends a drag. */
  dragGuard?: (wasDrag: () => boolean) => void;
}

interface Cam {
  x: number; // viewBox x at the left edge
  y: number;
  s: number; // CSS px per viewBox unit
}

const TAP_SLOP = 8; // px a pointer may move and still count as a tap

/**
 * Pinch-to-zoom and pan for an SVG. Zooming changes the viewBox, so the vector
 * art stays sharp at every scale. The view opens at "fit height", which is at
 * least 1 px per unit because the frame is never shorter than the artwork.
 */
export function ZoomPan({ viewBox, label, children, dragGuard }: Props) {
  const [vx, vy, vw, vh] = viewBox;
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: vh });
  const [cam, setCamState] = useState<Cam | null>(null);
  const camRef = useRef<Cam | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, wasDrag: false });
  /** False until the user zooms or pans; until then the view follows the frame size. */
  const touched = useRef(false);

  const fitHeight = size.h / vh;
  const fitAll = Math.min(size.w / vw, size.h / vh);
  const minS = Math.min(fitAll, fitHeight);
  const maxS = fitHeight * 6;

  const clamp = useCallback(
    (c: Cam): Cam => {
      const s = Math.min(maxS, Math.max(minS, c.s));
      const visW = size.w / s;
      const visH = size.h / s;
      const x = visW >= vw ? vx + (vw - visW) / 2 : Math.min(vx + vw - visW, Math.max(vx, c.x));
      const y = visH >= vh ? vy + (vh - visH) / 2 : Math.min(vy + vh - visH, Math.max(vy, c.y));
      return { x, y, s };
    },
    [maxS, minS, size.w, size.h, vx, vy, vw, vh],
  );

  const setCam = useCallback(
    (c: Cam) => {
      const next = clamp(c);
      camRef.current = next;
      setCamState(next);
    },
    [clamp],
  );

  const reset = useCallback(() => setCam({ x: vx, y: vy, s: fitHeight }), [setCam, vx, vy, fitHeight]);

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth || 360, h: el.clientHeight || vh });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [vh]);

  // Open at fit height with the front of the vehicle in view. Until the user
  // moves the view, follow frame resizes; after that, keep their view.
  useEffect(() => {
    if (!camRef.current || !touched.current) reset();
    else setCam(camRef.current);
  }, [size, reset, setCam]);

  const zoomAt = useCallback(
    (factor: number, px: number, py: number) => {
      const c = camRef.current;
      if (!c) return;
      const ux = c.x + px / c.s;
      const uy = c.y + py / c.s;
      const s = Math.min(maxS, Math.max(minS, c.s * factor));
      touched.current = true;
      setCam({ s, x: ux - px / s, y: uy - py / s });
    },
    [setCam, maxS, minS],
  );

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  useEffect(() => {
    dragGuard?.(() => gesture.current.wasDrag);
  }, [dragGuard]);

  const local = (e: React.PointerEvent) => {
    const r = frame.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function onPointerDown(e: React.PointerEvent) {
    if (pointers.current.size === 0) gesture.current = { moved: 0, wasDrag: false };
    pointers.current.set(e.pointerId, local(e));
    if (pointers.current.size > 1) gesture.current.wasDrag = true;
  }

  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !camRef.current) return;
    const p = local(e);
    const pts = [...pointers.current.entries()];
    if (pts.length === 1) {
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      gesture.current.moved += Math.hypot(dx, dy);
      if (gesture.current.moved > TAP_SLOP) gesture.current.wasDrag = true;
      if (gesture.current.wasDrag) {
        touched.current = true;
        const c = camRef.current;
        setCam({ ...c, x: c.x - dx / c.s, y: c.y - dy / c.s });
      }
    } else if (pts.length === 2) {
      const other = pts.find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(p.x - other.x, p.y - other.y);
      const midBefore = { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 };
      const midAfter = { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 };
      if (before > 0) {
        touched.current = true;
        const c = camRef.current;
        const ux = c.x + midBefore.x / c.s;
        const uy = c.y + midBefore.y / c.s;
        const s = Math.min(maxS, Math.max(minS, c.s * (after / before)));
        setCam({ s, x: ux - midAfter.x / s, y: uy - midAfter.y / s });
      }
    }
    pointers.current.set(e.pointerId, p);
  }

  function onPointerEnd(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
  }

  const c = cam ?? { x: vx, y: vy, s: fitHeight };
  const pct = Math.round((c.s / fitHeight) * 100);

  return (
    <div className="zoompan">
      <div
        ref={frame}
        className="zoompan-frame"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={onPointerEnd}
      >
        <svg
          className="anatomy"
          viewBox={`${c.x} ${c.y} ${size.w / c.s} ${size.h / c.s}`}
          preserveAspectRatio="xMinYMin meet"
          role="group"
          aria-label={label}
        >
          {children}
        </svg>
      </div>
      <div className="zoompan-controls">
        <button type="button" className="btn btn-secondary" aria-label="Zoom out" onClick={() => zoomAt(1 / 1.4, size.w / 2, size.h / 2)}>
          −
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => { touched.current = true; setCam({ x: vx, y: vy, s: fitAll }); }}>
          Show all
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => { touched.current = false; reset(); }}>
          Reset
        </button>
        <button type="button" className="btn btn-secondary" aria-label="Zoom in" onClick={() => zoomAt(1.4, size.w / 2, size.h / 2)}>
          +
        </button>
        <span className="muted small zoom-pct" aria-live="polite">{pct}%</span>
      </div>
    </div>
  );
}
