import { formatRs } from "@/lib/money";

type Day = { day: string; sold: number; collected: number };

/** Sold and collected, side by side per day. The table below it holds the exact figures. */
export function DailyChart({ days }: { days: Day[] }) {
  const W = 720, H = 200, LEFT = 64, BASE = H - 24, TOP = 10;
  const peak = Math.max(1, ...days.flatMap((d) => [d.sold, d.collected]));
  // Round the axis up to 1, 2 or 5 times a power of ten.
  const power = 10 ** Math.floor(Math.log10(peak));
  const max = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= peak)!;
  const slot = (W - LEFT) / days.length;
  const bar = Math.min(16, slot * 0.36);
  const y = (value: number) => BASE - (value / max) * (BASE - TOP);
  const every = Math.ceil(days.length / 7);

  return (
    <figure>
      <figcaption className="mb-3 flex gap-5 text-sm">
        <span className="flex items-center gap-2"><i className="size-3 bg-ink" />Sold</span>
        <span className="flex items-center gap-2"><i className="size-3 bg-paid" />Money received</span>
      </figcaption>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[34rem]" role="img" aria-label="Sales and money received per day">
          {[0, max / 2, max].map((value) => (
            <g key={value}>
              <line x1={LEFT} x2={W} y1={y(value)} y2={y(value)} className="stroke-rule" />
              <text x={LEFT - 8} y={y(value) + 4} textAnchor="end" className="fill-muted text-xs">{formatRs(value)}</text>
            </g>
          ))}
          {days.map((d, i) => {
            const mid = LEFT + slot * (i + 0.5);
            const label = new Date(`${d.day}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
            return (
              <g key={d.day}>
                <title>{`${label}: sold ${formatRs(d.sold)}, received ${formatRs(d.collected)}`}</title>
                <rect x={LEFT + slot * i} y={0} width={slot} height={BASE} fill="transparent" />
                <rect x={mid - bar - 1} y={y(d.sold)} width={bar} height={BASE - y(d.sold)} className="fill-ink" />
                <rect x={mid + 1} y={y(d.collected)} width={bar} height={BASE - y(d.collected)} className="fill-paid" />
                {(days.length - 1 - i) % every === 0 && <text x={mid} y={H - 6} textAnchor="middle" className="fill-muted text-xs">{label}</text>}
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}
