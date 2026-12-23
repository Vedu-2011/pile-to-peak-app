import type { Shape } from "@/lib/types";
import { feetInches, type Piece } from "@/lib/words";
import { layout, woodColor } from "./Truss";

export interface Example { shape: Shape; pieces: Piece[] }

const SMALL = 343, WIDE = 1360;

/** The example's finished truss, for the first screen. Same shape, pieces and colours as after the tap. */
export function HeroTruss({ shape, pieces }: Example) {
  const old = new Set(pieces.flatMap((p) => p.boardId ?? [])).size, fresh = pieces.filter((p) => !p.boardId).length;
  return (
    <div className="ready">
      <div role="img" data-shape={shape.id}
        aria-label={`The example’s roof truss, ${shape.spanIn / 12} ft wide, made from ${old} of the old boards and ${fresh} new ${fresh === 1 ? "piece" : "pieces"}.`}>
        <Drawing shape={shape} pieces={pieces.map((p) => (p.boardId ? p : { ...p, tag: fresh === 1 ? "NEW" : p.tag }))} width={SMALL} />
        <Drawing shape={shape} pieces={pieces} width={WIDE} />
      </div>
      <p className="sketchy">Example truss. A sketch, not a permit.</p>
    </div>
  );
}

function Drawing({ shape, pieces, width }: Example & { width: number }) {
  const { height, poses, joints, thick, tags } = layout(shape, pieces, width), wide = width === WIDE;
  const grain = [0.22, 0.45, 0.74].map((k) => (k - 0.5) * thick);
  return (
    <svg className={wide ? "wide" : "small"} viewBox={`0 0 ${width} ${height.toFixed(1)}`} aria-hidden="true">
      {pieces.map((p, i) => {
        const { x, y, len, turn } = poses[i]!, half = len / 2;
        return (
          <g key={p.barId} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(2)})`}>
            <rect x={(-half).toFixed(1)} y={(-thick / 2).toFixed(1)} width={len.toFixed(1)} height={thick.toFixed(1)} rx={1.5}
              fill={p.boardId ? woodColor(p.check.use) : "#fff"} stroke={p.boardId ? "#5b2a10" : "#17324a"}
              strokeWidth={p.boardId ? 1.2 : 2} strokeDasharray={p.boardId ? undefined : "6 4"} />
            {wide && p.boardId && <path d={grain.map((g, n) => `M${(-half + 6 + n * 17).toFixed(1)} ${g.toFixed(1)}H${(half - 9 - n * 11).toFixed(1)}`).join("")} stroke="#5b2a10" strokeOpacity={0.28} />}
          </g>
        );
      })}
      {joints.map((j, i) => <circle key={i} cx={j.x.toFixed(1)} cy={j.y.toFixed(1)} r={Math.max(3, thick * 0.2).toFixed(1)} fill="#17324a" />)}
      {pieces.map((p, i) => {
        const { x, y, w, text } = tags[i]!, long = wide ? `${text}: ${feetInches(p.cutIn)}` : text, box = wide ? long.length * 8.4 + 14 : w, tall = wide ? 26 : 18;
        return (
          <g key={p.barId} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <rect x={(-box / 2).toFixed(1)} y={-tall / 2} width={box.toFixed(1)} height={tall} rx={3} fill="#17324a" />
            <text textAnchor="middle" y={wide ? 5.5 : 4.5} fill="#fff" fontSize={wide ? 16 : 13} fontWeight={700}>{long}</text>
          </g>
        );
      })}
    </svg>
  );
}
