import type { Shape } from "@/lib/types";
import type { Piece } from "@/lib/words";
import { layout } from "./layout";
import { Cap } from "./Cap";
import { grain, woodColor } from "./wood";

export interface Example { shape: Shape; pieces: Piece[] }

const SMALL = 343, WIDE = 1200;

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
  const { height, poses, joints, thick, tags, cap } = layout(shape, pieces, width), wide = width === WIDE;
  return (
    <svg className={wide ? "wide" : "small"} viewBox={`0 0 ${width} ${height.toFixed(1)}`} aria-hidden="true">
      {pieces.map((p, i) => {
        const { x, y, len, turn } = poses[i]!, half = len / 2;
        return (
          <g key={p.barId} className={p.boardId ? "settle old" : "settle"} style={{ "--n": i } as React.CSSProperties}><g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(2)})`}>
            <rect x={(-half).toFixed(1)} y={(-thick / 2).toFixed(1)} width={len.toFixed(1)} height={thick.toFixed(1)} rx={1.5}
              fill={p.boardId ? woodColor(p.check.use) : "#fff"} stroke={p.boardId ? "#5b2a10" : "#17324a"}
              strokeWidth={p.boardId ? 1.2 : 2} strokeDasharray={p.boardId ? undefined : "6 4"} />
            {p.boardId && <image href={grain(i)} x={(-half).toFixed(1)} y={(-thick / 2).toFixed(1)} width={len.toFixed(1)} height={thick.toFixed(1)} preserveAspectRatio="xMidYMid slice" />}
          </g></g>
        );
      })}
      <g className="last"><Cap cap={cap} pieces={pieces} />{joints.map((j, i) => <circle key={i} cx={j.x.toFixed(1)} cy={j.y.toFixed(1)} r={Math.max(3, thick * 0.2).toFixed(1)} fill="#17324a" />)}
      {pieces.map((p, i) => {
        const { x, y, w, text } = tags[i]!, tall = wide ? 28 : 20, box = wide ? text.length * 11 + 14 : w;
        return (
          <g key={p.barId} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <rect x={(-box / 2).toFixed(1)} y={-tall / 2} width={box.toFixed(1)} height={tall} rx={3} fill="#17324a" />
            <text textAnchor="middle" y={wide ? 6.5 : 5.5} fill="#fff" fontSize={wide ? 19 : 15} fontWeight={700}>{text}</text>
          </g>
        );
      })}</g>
    </svg>
  );
}
