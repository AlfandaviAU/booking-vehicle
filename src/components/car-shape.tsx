/** Side view of a car facing right, 112 x 50. The wheels turn with an animation on .road-wheel. */
export function CarShape() {
  return (
    <>
      <path d="M5 38V25c0-3 2-5 5-6l5-1 9-11c2-2 4-3 7-3h32c3 0 6 1 8 3l13 11 17 4c4 1 7 4 7 8v5c0 2-1 3-3 3H8c-2 0-3-1-3-3Z" fill="#fff" />
      <path d="M22 18l7-9c1-1 2-2 4-2h10v11H22Zm25-11h15c2 0 4 1 5 2l10 9H47V7Z" fill="#26356a" />
      <path d="M5 28h103" stroke="#e2c574" strokeWidth="3" />
      <path d="M102 24l6 2v3h-7Z" fill="#f7f0dd" />
      <path d="M5 23h4v5H5Z" fill="#e11d48" />
      {[28, 86].map((x) => (
        <g key={x}>
          <circle cx={x} cy="39" r="11" fill="#1a2445" />
          <g className="road-wheel">
            <circle cx={x} cy="39" r="9" fill="#0b1022" />
            <circle cx={x} cy="39" r="5" fill="#c5ccdc" />
            <path d={`M${x - 5} 39h10M${x} 34v10`} stroke="#0b1022" strokeWidth="1.5" />
          </g>
        </g>
      ))}
    </>
  );
}
