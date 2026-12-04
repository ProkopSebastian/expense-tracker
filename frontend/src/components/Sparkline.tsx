// A value missing from a point leaves no gap: the line joins the points around it.
export default function Sparkline({
  values,
  color,
  draft,
  width = 92,
  height = 24,
}: {
  values: (number | null)[];
  color: string;
  draft?: number;
  width?: number;
  height?: number;
}) {
  const points = values.flatMap((value, index) => (value === null ? [] : [[index, value]]));
  if (draft !== undefined) points.push([values.length, draft]);
  if (points.length < 2) return <svg width={width} height={height} aria-hidden />;
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const x = (value: number) => 2 + ((value - minX) / (maxX - minX || 1)) * (width - 6);
  const y = (value: number) => height - 3 - ((value - minY) / (maxY - minY || 1)) * (height - 6);
  const settled = draft === undefined ? points : points.slice(0, -1);
  const path = settled.map(([px, py], index) => `${index ? "L" : "M"}${x(px).toFixed(1)},${y(py).toFixed(1)}`).join("");
  const [lastX, lastY] = points.at(-1)!;
  const [beforeX, beforeY] = points.at(-2)!;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="shrink-0">
      <path
        d={path}
        fill="none"
        style={{ stroke: color }}
        strokeOpacity={draft === undefined ? 1 : 0.55}
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {draft !== undefined && (
        <path
          d={`M${x(beforeX)},${y(beforeY)}L${x(lastX)},${y(lastY)}`}
          style={{ stroke: color }}
          strokeWidth={1.8}
          strokeDasharray="3 3"
        />
      )}
      <circle cx={x(lastX)} cy={y(lastY)} r={draft === undefined ? 2.4 : 3.4} style={{ fill: color }} />
    </svg>
  );
}
