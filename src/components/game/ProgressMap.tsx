import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronLeft, ChevronRight, Flag, Lock, Play, RotateCcw } from "lucide-react";
import { wiggle, type MapNode, type MapUnit } from "@/game/map";

/** Layout of one unit's winding trail, in px. */
const WIDTH = 320;
const STEP_X = 64;
const ROW = 104;
const NODE = 64;
/** Room above the first stop for the "Start" bubble and hover cards. */
const PAD_TOP = 84;

const cx = (n: MapNode) => WIDTH / 2 + wiggle(n.index) * STEP_X;
const cy = (row: number) => PAD_TOP + row * ROW + NODE / 2;

type Slide = { index: number; dir: 1 | -1 };

/**
 * One injection type at a time. Arrows, the dot stepper, ←/→ keys and swipes
 * move between units; the outgoing unit slides out as the next one slides in.
 */
export function ProgressMap({
  units,
  index,
  onSelect,
}: {
  units: MapUnit[];
  index: number;
  onSelect: (index: number) => void;
}) {
  // Track the previous unit during render so the transition knows its direction.
  const [shown, setShown] = useState<Slide>({ index, dir: 1 });
  const [leaving, setLeaving] = useState<Slide | null>(null);
  if (index !== shown.index) {
    const dir = index > shown.index ? 1 : -1;
    setLeaving({ index: shown.index, dir });
    setShown({ index, dir });
  }

  const go = (to: number) => {
    if (to >= 0 && to < units.length && to !== index) onSelect(to);
  };
  const goRef = useRef(go);
  goRef.current = go;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable], [role=dialog], dialog")) return;
      if (e.key === "ArrowLeft") goRef.current(index - 1);
      if (e.key === "ArrowRight") goRef.current(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index]);

  // Touch swipe: horizontal drags change unit, vertical ones still scroll.
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const current = units[shown.index];
  const outgoing = leaving && units[leaving.index];
  if (!current) return null;

  return (
    <section aria-roledescription="carousel" aria-label="Progress map" className="mx-auto max-w-xl">
      <Stepper units={units} index={index} onSelect={go} />

      <div className="mt-6 flex items-start gap-2 sm:gap-4">
        <NavArrow
          dir={-1}
          disabled={index === 0}
          onClick={() => go(index - 1)}
          className="hidden self-center sm:grid"
        />
        <div
          className="relative min-w-0 flex-1 touch-pan-y overflow-hidden"
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            const start = swipe.current;
            swipe.current = null;
            if (!start) return;
            const dx = e.clientX - start.x;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - start.y))
              go(index + (dx < 0 ? 1 : -1));
          }}
        >
          {outgoing && leaving && (
            <div
              key={`out-${outgoing.type.id}`}
              className="unit-out absolute inset-x-0 top-0"
              style={{ "--dir": leaving.dir } as CSSProperties}
              aria-hidden="true"
              onAnimationEnd={(e) => e.target === e.currentTarget && setLeaving(null)}
            >
              <UnitPanel unit={outgoing} number={leaving.index + 1} />
            </div>
          )}
          <div
            key={current.type.id}
            className="unit-in"
            style={{ "--dir": shown.dir } as CSSProperties}
          >
            <UnitPanel unit={current} number={shown.index + 1} />
          </div>
        </div>
        <NavArrow
          dir={1}
          disabled={index === units.length - 1}
          onClick={() => go(index + 1)}
          className="hidden self-center sm:grid"
        />
      </div>
    </section>
  );
}

function NavArrow({
  dir,
  disabled,
  onClick,
  className = "",
}: {
  dir: 1 | -1;
  disabled: boolean;
  onClick: () => void;
  className?: string;
}) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir < 0 ? "Previous unit" : "Next unit"}
      className={`map-arrow ${dir < 0 ? "map-arrow-prev" : "map-arrow-next"} shrink-0 ${className}`}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

function Stepper({
  units,
  index,
  onSelect,
}: {
  units: MapUnit[];
  index: number;
  onSelect: (i: number) => void;
}) {
  const allSolved = units.every((u) => u.solved === u.total);
  return (
    <div className="flex flex-col items-center gap-3">
      <p
        className="text-xs tracking-[0.12em] text-ink-soft uppercase tabular-nums"
        aria-live="polite"
      >
        Unit {index + 1} of {units.length}
        <span className="sr-only">: {units[index]?.type.name}</span>
      </p>
      <div className="flex items-center gap-4">
        {/* On narrow screens the arrows live here so the trail keeps its width. */}
        <NavArrow
          dir={-1}
          disabled={index === 0}
          onClick={() => onSelect(index - 1)}
          className="sm:hidden"
        />
        <ol className="flex items-center gap-2" aria-label="Units">
          {units.map((u, i) => {
            const done = u.total > 0 && u.solved === u.total;
            const started = u.solved > 0 && !done;
            return (
              <li key={u.type.id} className="flex">
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  aria-current={i === index ? "step" : undefined}
                  aria-label={`Unit ${i + 1}: ${u.type.name}, ${u.solved} of ${u.total} solved`}
                  className={`unit-dot ${done ? "is-done" : ""} ${started ? "is-started" : ""}`}
                >
                  <span className="unit-dot-tip" aria-hidden="true">
                    {u.type.name}
                  </span>
                </button>
              </li>
            );
          })}
          <li className="ml-1 flex" title={allSolved ? "Every bot breached" : "Finish line"}>
            <Flag
              className={`h-4 w-4 transition-colors duration-500 ${allSolved ? "text-accent" : "text-ink-soft/40"}`}
              aria-label={allSolved ? "Every bot breached" : "Finish line"}
            />
          </li>
        </ol>
        <NavArrow
          dir={1}
          disabled={index === units.length - 1}
          onClick={() => onSelect(index + 1)}
          className="sm:hidden"
        />
      </div>
    </div>
  );
}

function UnitPanel({ unit, number }: { unit: MapUnit; number: number }) {
  return (
    <>
      <UnitBanner unit={unit} number={number} />
      <Trail unit={unit} />
    </>
  );
}

function UnitBanner({ unit, number }: { unit: MapUnit; number: number }) {
  const done = unit.total > 0 && unit.solved === unit.total;
  const pct = unit.total ? (unit.solved / unit.total) * 100 : 0;
  return (
    <div className={`sheet p-4 transition-colors ${done ? "border-accent/70" : ""}`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-medium tracking-[0.12em] text-accent uppercase">Unit {number}</p>
        <p className="text-xs text-ink-soft tabular-nums">
          {unit.solved}/{unit.total} solved
        </p>
      </div>
      <h2 className="mt-1 flex items-center gap-2 font-sans text-lg font-bold">
        {unit.type.name}
        {done && <Check className="h-4 w-4 text-accent" aria-label="complete" />}
      </h2>
      <p className="mt-0.5 text-sm text-ink-soft">{unit.type.description}</p>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-redact"
        role="progressbar"
        aria-label={`${unit.type.name} progress`}
        aria-valuemin={0}
        aria-valuemax={unit.total}
        aria-valuenow={unit.solved}
      >
        <div className="bar-grow h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

function Trail({ unit }: { unit: MapUnit }) {
  const { nodes } = unit;
  const first = nodes[0];
  if (!first) return null;
  const height = PAD_TOP + nodes.length * ROW;
  return (
    <div className="relative mx-auto" style={{ width: WIDTH, height }}>
      <svg
        className="pointer-events-none absolute inset-0"
        width={WIDTH}
        height={height}
        aria-hidden="true"
      >
        {/* Lead-in from the banner to the first stop. */}
        <line
          x1={WIDTH / 2}
          y1={0}
          x2={cx(first)}
          y2={cy(0) - NODE / 2}
          className="trail-fade stroke-rule"
          strokeWidth={4}
          strokeDasharray="2 10"
          strokeLinecap="round"
        />
        {nodes.slice(1).map((n, i) => {
          const a = nodes[i]!;
          const [x1, y1, x2, y2] = [cx(a), cy(i), cx(n), cy(i + 1)];
          const mid = (y1 + y2) / 2;
          const d = `M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
          const at = delay(220 + i * 120);
          return a.state === "solved" ? (
            // Solved stretches draw themselves in, stop to stop.
            <path
              key={n.index}
              d={d}
              pathLength={1}
              strokeDasharray="1"
              fill="none"
              strokeWidth={4}
              strokeLinecap="round"
              className="trail-draw stroke-accent/70"
              style={at}
            />
          ) : (
            <path
              key={n.index}
              d={d}
              fill="none"
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray="2 10"
              className="trail-fade stroke-rule"
              style={at}
            />
          );
        })}
      </svg>
      {nodes.map((n, row) => (
        <Stop key={n.index} node={n} row={row} />
      ))}
    </div>
  );
}

function Stop({ node, row }: { node: MapNode; row: number }) {
  const x = cx(node);
  const top = cy(row) - NODE / 2;
  // Put the label on whichever side has more room.
  const labelLeft = wiggle(node.index) > 0;
  const { level, state, difficulty } = node;

  const label = (
    <span
      className={`stop-label absolute top-1/2 w-28 -translate-y-1/2 text-sm leading-tight ${
        labelLeft ? "right-full mr-4 text-right" : "left-full ml-4"
      }`}
    >
      <span className={`block font-semibold ${state === "unbuilt" ? "text-ink-soft" : ""}`}>
        {difficulty.label}
      </span>
      <span className="block truncate text-xs text-ink-soft">
        {level ? level.gimmick : "Not built yet"}
      </span>
    </span>
  );

  const style: CSSProperties = {
    left: x - NODE / 2,
    top,
    width: NODE,
    height: NODE,
    ...delay(120 + row * 120),
  };

  if (!level)
    return (
      <div className="stop stop-in absolute" style={style}>
        <span className="map-node map-node-locked grid h-full w-full place-items-center">
          <Lock className="h-6 w-6" aria-hidden="true" />
          <span className="sr-only">{difficulty.label}: not built yet</span>
        </span>
        {label}
      </div>
    );

  const isNext = state === "next";
  const solved = state === "solved";
  return (
    <div className="stop stop-in absolute" style={style}>
      {isNext && (
        <span className="map-bubble absolute bottom-full left-1/2 mb-3" aria-hidden="true">
          Start
        </span>
      )}
      <span className="stop-pop" aria-hidden="true">
        <span className="block font-sans text-sm font-bold text-ink">{level.name}</span>
        <span className="mt-0.5 flex items-center gap-1 text-xs text-accent">
          {solved ? (
            <>
              <RotateCcw className="h-3 w-3" /> Solved · play again
            </>
          ) : (
            <>
              <Play className="h-3 w-3" fill="currentColor" /> {isNext ? "Up next" : "Play"}
            </>
          )}
        </span>
      </span>
      <Link
        to="/play/$levelId"
        params={{ levelId: level.id }}
        className={`map-node grid h-full w-full place-items-center map-node-${state}`}
      >
        {solved ? (
          <Check className="h-7 w-7" strokeWidth={3} aria-hidden="true" />
        ) : (
          <Play className="ml-0.5 h-6 w-6" fill="currentColor" aria-hidden="true" />
        )}
        <span className="sr-only">
          {level.name}, {difficulty.label}
          {solved ? ", solved" : isNext ? ", up next" : ""}
        </span>
      </Link>
      {label}
    </div>
  );
}
