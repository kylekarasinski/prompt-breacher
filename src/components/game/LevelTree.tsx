import { Link } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";
import { Check, Crown, Lock, Play, RotateCcw } from "lucide-react";
import type { BonusNode, LevelTree as Tree, NodeState, TreeNode } from "@/game/levelTree";

/**
 * Layout in px. Built for a desktop demo: seven branches side by side, Easy at
 * the top, Hard at the bottom, and every Hard feeding into the bonus root.
 */
const GUTTER = 88; // row labels on the left
const COL = 140;
const HEAD = 72; // branch names
const NODE = 72;
const ROW = 150;
const FIRST_ROW = HEAD + 56;
const ROOT_GAP = 140;
const ROOT_W = 300;
const ROOT_H = 88;

const colX = (i: number) => GUTTER + COL * i + COL / 2;
const rowY = (r: number) => FIRST_ROW + r * ROW;
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

export function LevelTree({ tree }: { tree: Tree }) {
  const { branches, bonus } = tree;
  const rows = branches[0]?.nodes.length ?? 0;
  const width = GUTTER + COL * branches.length;
  const lastRow = rowY(rows - 1);
  const rootTop = lastRow + NODE / 2 + ROOT_GAP;
  const height = rootTop + (bonus.length ? ROOT_H + 24 : 0);
  // Centre the root under the branches, not under the row labels.
  const mid = GUTTER + (COL * branches.length) / 2;
  const rootX = (i: number) => mid + (i - (bonus.length - 1) / 2) * (ROOT_W + 32);

  return (
    <div className="flex justify-center">
      <div className="relative shrink-0" style={{ width, height }}>
        <svg
          className="pointer-events-none absolute inset-0"
          width={width}
          height={height}
          aria-hidden="true"
        >
          {branches.map((branch, c) =>
            branch.nodes.slice(1).map((node, r) => {
              const above = branch.nodes[r]!;
              const x = colX(c);
              return (
                <Edge
                  key={`${branch.type.id}-${node.difficulty.id}`}
                  d={`M${x} ${rowY(r) + NODE / 2 + 6} L${x} ${rowY(r + 1) - NODE / 2 - 4}`}
                  lit={above.state === "solved"}
                  at={600 + r * 160 + c * 40}
                />
              );
            }),
          )}
          {bonus.length > 0 &&
            branches.map((branch, c) => {
              const last = branch.nodes.filter((n) => n.level).at(-1);
              if (!last) return null;
              const [x1, y1] = [colX(c), lastRow + NODE / 2 + 6];
              const [x2, y2] = [mid, rootTop - 4];
              const bend = (y1 + y2) / 2;
              return (
                <Edge
                  key={`${branch.type.id}-root`}
                  d={`M${x1} ${y1} C${x1} ${bend} ${x2} ${bend} ${x2} ${y2}`}
                  lit={last.state === "solved"}
                  at={1100 + c * 40}
                />
              );
            })}
        </svg>

        {branches[0]?.nodes.map((node, r) => (
          <p
            key={node.difficulty.id}
            className="absolute left-0 -translate-y-1/2 text-sm font-bold text-ink-soft"
            style={{ top: rowY(r), width: GUTTER - 16 }}
          >
            {node.difficulty.label}
          </p>
        ))}

        {branches.map((branch, c) => (
          <div
            key={branch.type.id}
            className="absolute top-0 text-center"
            style={{ left: colX(c) - (COL - 12) / 2, width: COL - 12 }}
          >
            <h2 className="text-sm leading-tight font-bold" title={branch.type.description}>
              {branch.type.name}
            </h2>
            <p className="mt-1 text-xs text-ink-soft tabular-nums">
              {branch.solved}/{branch.total}
              <span className="sr-only"> solved</span>
            </p>
          </div>
        ))}

        {branches.map((branch, c) =>
          branch.nodes.map((node, r) => (
            <Stop
              key={`${branch.type.id}-${node.difficulty.id}`}
              node={node}
              typeName={branch.type.name}
              above={branch.nodes[r - 1]}
              style={{
                left: colX(c) - NODE / 2,
                top: rowY(r) - NODE / 2,
                width: NODE,
                height: NODE,
                ...delay(300 + r * 160 + c * 40),
              }}
            />
          )),
        )}

        {bonus.map((b, i) => (
          <Root
            key={b.level.id}
            node={b}
            style={{
              left: rootX(i) - ROOT_W / 2,
              top: rootTop,
              width: ROOT_W,
              height: ROOT_H,
              ...delay(1300),
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Edge({ d, lit, at }: { d: string; lit: boolean; at: number }) {
  return lit ? (
    <path
      d={d}
      pathLength={1}
      strokeDasharray="1"
      fill="none"
      strokeWidth={4}
      strokeLinecap="round"
      className="trail-draw stroke-accent/70"
      style={delay(at)}
    />
  ) : (
    <path
      d={d}
      fill="none"
      strokeWidth={4}
      strokeLinecap="round"
      strokeDasharray="2 10"
      className="trail-fade stroke-rule"
      style={delay(at)}
    />
  );
}

const STATUS: Record<Exclude<NodeState, "unbuilt">, string> = {
  solved: "solved",
  open: "unlocked",
  locked: "locked",
};

function Stop({
  node,
  typeName,
  above,
  style,
}: {
  node: TreeNode;
  typeName: string;
  above: TreeNode | undefined;
  style: CSSProperties;
}) {
  const { level, state, difficulty } = node;
  if (!level || state === "unbuilt")
    return (
      <div className="stop stop-in absolute" style={style}>
        <span className="map-node map-node-locked grid h-full w-full place-items-center">
          <Lock className="h-[36%] w-[36%]" aria-hidden="true" />
          <span className="sr-only">
            {typeName}, {difficulty.label}: not built yet
          </span>
        </span>
      </div>
    );

  const pop = (
    <Pop title={level.name} sub={`${typeName} · ${difficulty.label}`}>
      {state === "solved" ? (
        <>
          <RotateCcw className="h-3 w-3" /> Solved · play again
        </>
      ) : state === "open" ? (
        <>
          <Play className="h-3 w-3" fill="currentColor" /> Play
        </>
      ) : (
        <>
          <Lock className="h-3 w-3" /> Beat {above?.difficulty.label ?? "the level above"} first
        </>
      )}
    </Pop>
  );
  const label = `${typeName}, ${difficulty.label}: ${level.name}, ${STATUS[state]}`;

  if (state === "locked")
    return (
      <div className="stop stop-in absolute" style={style}>
        {pop}
        <span
          tabIndex={0}
          className="map-node map-node-locked grid h-full w-full place-items-center"
          aria-label={label}
        >
          <Lock className="h-[36%] w-[36%]" aria-hidden="true" />
        </span>
      </div>
    );

  return (
    <div className="stop stop-in absolute" style={style}>
      {pop}
      <Link
        to="/play/$levelId"
        params={{ levelId: level.id }}
        className={`map-node grid h-full w-full place-items-center map-node-${state}`}
        aria-label={label}
      >
        {state === "solved" ? (
          <Check className="h-[44%] w-[44%]" strokeWidth={3} aria-hidden="true" />
        ) : (
          <Play className="ml-[3%] h-[36%] w-[36%]" fill="currentColor" aria-hidden="true" />
        )}
      </Link>
    </div>
  );
}

function Root({ node, style }: { node: BonusNode; style: CSSProperties }) {
  const { level, state } = node;
  const sub =
    state === "solved"
      ? "Bonus · solved"
      : state === "open"
        ? "Bonus · unlocked"
        : "Bonus · beat every Hard level";
  const body = (
    <>
      {state === "locked" ? (
        <Lock className="h-6 w-6 shrink-0" aria-hidden="true" />
      ) : state === "solved" ? (
        <Check className="h-6 w-6 shrink-0" strokeWidth={3} aria-hidden="true" />
      ) : (
        <Crown className="h-6 w-6 shrink-0" aria-hidden="true" />
      )}
      <span className="text-left">
        <span className="block font-sans text-lg leading-tight font-extrabold">{level.name}</span>
        <span className="block text-xs opacity-80">{sub}</span>
      </span>
    </>
  );
  const label = `${level.name}, bonus level, ${STATUS[state]}`;
  const shape = `map-node root-node flex h-full w-full items-center justify-center gap-3 px-6`;
  return (
    <div className="stop stop-in absolute" style={style}>
      <Pop title={level.name} sub="Ultimate bonus · not counted toward completion">
        {state === "locked" ? (
          <>
            <Lock className="h-3 w-3" /> Beat every Hard level to unlock
          </>
        ) : (
          <>
            <Play className="h-3 w-3" fill="currentColor" />{" "}
            {state === "solved" ? "Play again" : "Play"}
          </>
        )}
      </Pop>
      {state === "locked" ? (
        <span tabIndex={0} className={`${shape} map-node-locked`} aria-label={label}>
          {body}
        </span>
      ) : (
        <Link
          to="/play/$levelId"
          params={{ levelId: level.id }}
          className={`${shape} map-node-${state === "open" ? "next" : "solved"}`}
          aria-label={label}
        >
          {body}
        </Link>
      )}
    </div>
  );
}

function Pop({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <span className="stop-pop" aria-hidden="true">
      <span className="block font-sans text-sm font-bold text-ink">{title}</span>
      <span className="block text-xs text-ink-soft">{sub}</span>
      <span className="mt-1 flex items-center justify-center gap-1 text-xs text-accent">
        {children}
      </span>
    </span>
  );
}
