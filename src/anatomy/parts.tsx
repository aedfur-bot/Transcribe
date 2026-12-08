/** Shared drawing parts. All colours come from CSS variables in styles.css (--ill-*). */

const LUGS = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return [Math.round(Math.cos(a) * 140) / 10, Math.round(Math.sin(a) * 140) / 10];
});

/** Side view of a wheel and tire, centred on (cx, cy), tire radius 34. */
export function Wheel({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={34} className="tire" />
      <circle r={27} className="tire-tread" />
      <circle r={21} className="rim" />
      <circle r={9} className="hub" />
      {LUGS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2} className="lug" />
      ))}
      <path d="M-15 -11 l-5 -4" className="thin" />
    </g>
  );
}

/** Evenly spaced vertical panel seams across a box side. */
export function Seams({ x0, x1, y0, y1, step }: { x0: number; x1: number; y0: number; y1: number; step: number }) {
  const xs: number[] = [];
  for (let x = x0 + step; x < x1 - step / 2; x += step) xs.push(x);
  return <path className="seam" d={xs.map((x) => `M${x} ${y0}V${y1}`).join('')} />;
}
