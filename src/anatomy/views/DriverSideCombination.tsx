import { Seams, Wheel } from '../parts';

/**
 * Driver (left) side of a conventional tractor with a van trailer.
 * Front of the vehicle points left. viewBox 0 0 1000 320, ground at y = 302.
 * Original stylised drawing: proportions are compressed so the whole
 * combination fits a phone screen in landscape or a short pan in portrait.
 */
export default function DriverSideCombination() {
  return (
    <g className="ill">
      {/* ground */}
      <path className="ground" d="M0 302H1000" />
      <rect className="shadow" x="20" y="300" width="970" height="5" rx="2.5" />

      {/* ---------- tractor ---------- */}
      {/* frame rail and fifth wheel (behind everything else on the tractor) */}
      <rect className="dark" x="30" y="226" width="402" height="12" />
      <rect className="dark" x="290" y="218" width="90" height="9" rx="2" />
      {/* drive axle springs, seen between the tires */}
      <path className="metal" d="M300 236 Q355 248 410 236 L410 242 Q355 254 300 242 Z" />

      {/* hood and bumper */}
      <path className="body" d="M30 238V180Q32 157 60 153L128 147V238Z" />
      <path className="thin" d="M40 170H122M40 200H122" />
      <rect className="dark" x="16" y="206" width="16" height="40" rx="3" />
      <rect className="light" x="31" y="184" width="10" height="12" rx="2" />
      <rect className="amber" x="31" y="200" width="7" height="7" rx="1.5" />
      {/* steering axle wheel well */}
      <path className="well" d="M36 240A44 44 0 0 1 124 240Z" />
      <path className="body" d="M32 240A48 48 0 0 1 128 240H122A42 42 0 0 0 38 240Z" />

      {/* cab */}
      <path className="body" d="M128 238V74Q128 58 144 58H234Q246 58 246 70V238Z" />
      <rect className="glass" x="144" y="72" width="66" height="52" rx="4" />
      <path className="glass" d="M131 76L140 72V124H131Z" />
      <rect className="outline" x="138" y="64" width="84" height="148" rx="6" />
      <rect className="metal" x="204" y="134" width="12" height="4" rx="2" />
      <rect className="metal" x="230" y="84" width="4" height="96" rx="2" />
      <rect className="amber" x="236" y="62" width="7" height="7" rx="1.5" />
      {/* mirror and arm */}
      <path className="metal-line" d="M131 98L111 94M131 118L111 104" />
      <rect className="dark" x="98" y="70" width="14" height="42" rx="3" />
      <rect className="glass" x="101" y="74" width="8" height="34" rx="2" />

      {/* exhaust stack with heat shield */}
      <rect className="metal" x="250" y="26" width="12" height="206" rx="5" />
      <rect className="body-2" x="247" y="118" width="18" height="64" rx="4" />
      <path className="thin" d="M251 128H261M251 140H261M251 152H261M251 164H261" />

      {/* fuel tank, steps and straps */}
      <rect className="body-2" x="146" y="242" width="82" height="42" rx="18" />
      <path className="strap" d="M168 242V284M206 242V284" />
      <circle className="metal" cx="216" cy="251" r="5" />
      <rect className="dark" x="150" y="226" width="40" height="6" rx="2" />

      {/* battery box */}
      <rect className="body-2" x="236" y="242" width="42" height="36" rx="3" />
      <path className="thin" d="M236 251H278" />
      <rect className="metal" x="252" y="262" width="10" height="4" rx="2" />

      {/* mud flap behind drive axles */}
      <rect className="dark" x="430" y="236" width="8" height="54" rx="2" />

      {/* ---------- trailer ---------- */}
      <rect className="body" x="300" y="34" width="690" height="174" rx="4" />
      <rect className="body-2" x="300" y="34" width="690" height="8" />
      <rect className="body-2" x="300" y="34" width="10" height="174" />
      <rect className="body-2" x="980" y="34" width="10" height="174" />
      <Seams x0={310} x1={980} y0={42} y1={192} step={48} />
      <rect className="dark" x="300" y="208" width="690" height="12" />
      {/* reflective tape: alternating light and red blocks */}
      <path className="tape-a" d="M314 199H976" />
      <path className="tape-b" d="M314 199H976" />
      {/* marker lights */}
      <rect className="amber" x="303" y="38" width="8" height="8" rx="1.5" />
      <rect className="amber" x="636" y="46" width="12" height="8" rx="2" />
      <rect className="amber" x="636" y="211" width="12" height="7" rx="2" />
      <rect className="red" x="979" y="38" width="8" height="8" rx="1.5" />

      {/* landing gear (raised) with crank */}
      <rect className="metal" x="458" y="220" width="14" height="50" rx="2" />
      <rect className="metal" x="461" y="266" width="8" height="16" />
      <rect className="dark" x="446" y="282" width="38" height="8" rx="2" />
      <path className="metal-line" d="M472 236H492V254" />
      <path className="thin" d="M465 226L436 220" />

      {/* sliding tandem: rail, locking pins and release handle */}
      <rect className="dark" x="830" y="220" width="150" height="10" />
      <circle className="metal" cx="850" cy="225" r="3" />
      <circle className="metal" cx="920" cy="225" r="3" />
      <path className="metal-line" d="M812 232H836" />
      <circle className="metal" cx="810" cy="232" r="4" />
      {/* trailer springs */}
      <path className="metal" d="M846 236 Q915 248 984 236 L984 242 Q915 254 846 242 Z" />

      {/* wheels drawn last so they sit in front of springs and frame */}
      <Wheel cx={80} cy={266} />
      <Wheel cx={320} cy={266} />
      <Wheel cx={390} cy={266} />
      <Wheel cx={880} cy={266} />
      <Wheel cx={950} cy={266} />
    </g>
  );
}
