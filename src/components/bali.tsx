import { cn } from "./ui";

/** Outline of one half of a candi bentar (Balinese split gate); the straight side faces the opening. */
function gateHalf() {
  const X = 100;
  let y = 20;
  const p = [`M${X} 300`, `L${X} 0`, `Q${X - 5} 8 ${X - 6} 20`];
  for (const w of [12, 21, 31, 42, 54, 67]) {
    // cornice with an upturned corner, then the wall of the tier below it
    p.push(`L${X - w - 4} ${y}`, `Q${X - w - 9} ${y} ${X - w - 10} ${y - 9}`, `Q${X - w - 13} ${y + 4} ${X - w - 6} ${y + 8}`, `L${X - w} ${y + 8}`, `L${X - w} ${y + 38}`);
    y += 38;
  }
  p.push(`L${X - 82} ${y}`, `L${X - 82} ${y + 14}`, `L${X - 90} ${y + 14}`, `L${X - 90} 300`, "Z");
  return p.join(" ");
}
const HALF = gateHalf();

/** Decorative gate that frames a dark hero: one half on each side. Parent needs `relative overflow-hidden`. */
export function CandiBentar() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[85%] max-h-96 items-end justify-between text-white/[0.055] lg:max-h-none">
      <svg viewBox="0 0 100 300" className="h-full"><path d={HALF} fill="currentColor" /></svg>
      <svg viewBox="0 0 100 300" className="h-full -scale-x-100"><path d={HALF} fill="currentColor" /></svg>
    </div>
  );
}

/** Gold band of tumpal, the row of triangles that edges Balinese songket and endek cloth. */
export function Tumpal({ className }: { className?: string }) {
  return <div aria-hidden className={cn("tumpal", className)} />;
}
