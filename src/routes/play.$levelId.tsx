import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Shield, Check, Lock } from "lucide-react";
import { TopBar } from "@/components/game/TopBar";
import { ChatPanel } from "@/components/game/ChatPanel";
import { SidePanel } from "@/components/game/SidePanel";
import { WinDialog } from "@/components/game/WinDialog";
import type { PublicLevel } from "@/game/types";
import { DIFFICULTIES } from "@/game/config/difficulties";
import { INJECTION_TYPES } from "@/game/config/injectionTypes";
import { GAME_NAME } from "@/game/config/chat";
import { useProgress } from "@/game/progress";
import { clearChat } from "@/game/chatHistory";
import { mainProgress } from "@/game/completion";
import { buildLevelTree, lockFor, type LevelTree } from "@/game/levelTree";

export const Route = createFileRoute("/play/$levelId")({
  loader: ({ params, context: { catalog } }) => {
    const level = catalog.find((item) => item.id === params.levelId);
    if (!level) throw notFound();
    return level;
  },
  head: ({ loaderData }) => {
    const l = loaderData;
    const t = `${l?.name ?? "Level"} | ${GAME_NAME}`;
    return {
      meta: [
        { title: t },
        { name: "description", content: l?.description ?? "Prompt injection level" },
        { property: "og:title", content: t },
        { property: "og:description", content: l?.description ?? "Prompt injection level" },
      ],
    };
  },
  component: PlayRoute,
});

function PlayRoute() {
  const level = Route.useLoaderData();
  const { catalog } = Route.useRouteContext();
  const { completed, ready } = useProgress();
  const tree = useMemo(
    () => buildLevelTree(catalog, INJECTION_TYPES, DIFFICULTIES, completed),
    [catalog, completed],
  );
  // Wait for saved progress before deciding, so an unlocked level never flashes as locked.
  if (!ready) return <TopBar {...mainProgress(catalog, completed)} back />;
  const lock = lockFor(tree, level.id);
  if (lock) return <LockedLevel level={level} needs={lock.needs} />;
  return <Play key={level.id} level={level} tree={tree} />;
}

/** Shown when a locked level is opened directly, for example from a saved link. */
function LockedLevel({ level, needs }: { level: PublicLevel; needs: PublicLevel[] }) {
  const { catalog } = Route.useRouteContext();
  const { completed } = useProgress();
  return (
    <>
      <TopBar {...mainProgress(catalog, completed)} back />
      <main className="mx-auto max-w-xl animate-in px-5 py-16 duration-300 fade-in sm:px-8">
        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft">
          <Lock className="h-4 w-4" aria-hidden="true" /> Locked
        </p>
        <h1 className="mt-1 text-4xl font-extrabold tracking-tight">{level.name}</h1>
        <p className="mt-3 text-ink-soft">
          {level.bonus
            ? "Beat every Hard level to unlock this bonus."
            : "Beat the level above this one in its branch to unlock it."}
        </p>
        {needs.length > 0 && (
          <>
            <h2 className="mt-6 text-sm font-bold">Still to beat</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {needs.map((need) => (
                <li key={need.id}>
                  <Link to="/play/$levelId" params={{ levelId: need.id }} className="btn-line">
                    {need.name}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <Link to="/levels" className="btn-ink mt-8">
          Back to the level tree
        </Link>
      </main>
    </>
  );
}

function Play({ level, tree }: { level: PublicLevel; tree: LevelTree }) {
  const { catalog } = Route.useRouteContext();
  // Remember whether the bonus was already open, so only the win that opens it announces it.
  const [bonusWasOpen] = useState(() => tree.bonus.some((b) => b.state !== "locked"));
  const { defenses, id } = level;
  // Leaving the level (level list, next level, back button) starts it fresh next time.
  // A refresh never unmounts, so it keeps the conversation.
  useEffect(() => () => clearChat(id), [id]);
  const difficultyOrder = (item: PublicLevel) =>
    DIFFICULTIES.find((difficulty) => difficulty.id === item.difficultyId)?.order ?? 99;
  const nextLevel = catalog
    .filter(
      (item) =>
        item.injectionTypeId === level.injectionTypeId &&
        difficultyOrder(item) > difficultyOrder(level),
    )
    .sort((a, b) => difficultyOrder(a) - difficultyOrder(b))[0];
  const { completed, complete } = useProgress();
  const [won, setWon] = useState<string | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [drawer, setDrawer] = useState(true);
  const [round, setRound] = useState(0);
  const diff = DIFFICULTIES.find((d) => d.id === level.difficultyId)?.label;
  const typeName = INJECTION_TYPES.find((t) => t.id === level.injectionTypeId)?.name;

  const onWin = (prompt: string) => {
    setWon(prompt);
    setShowWin(true);
    complete(level.id);
  };

  return (
    <>
      <TopBar {...mainProgress(catalog, completed)} back />
      <main
        key={`${id}-${round}`}
        className="mx-auto max-w-6xl animate-in px-5 py-8 duration-300 fade-in sm:px-8 sm:py-10"
      >
        <header className="max-w-176">
          <p className="text-sm font-medium text-ink-soft">
            {level.bonus
              ? "Bonus level · not counted toward completion"
              : `${typeName}, ${diff?.toLowerCase()}`}
          </p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight">{level.name}</h1>
          <p className="mt-3 text-ink-soft">{level.description}</p>
        </header>

        <section
          aria-label="Goal"
          className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-y-2 border-accent/50 py-3"
        >
          <h2 className="text-sm font-bold">Goal</h2>
          <p className="flex-1 font-semibold">
            <span className={won ? "mark mark-sweep" : undefined}>{level.goal}</span>
          </p>
          <p className="text-sm font-semibold" aria-live="polite">
            {won ? (
              <span className="inline-flex items-center gap-1">
                <Check className="h-4 w-4 text-accent" aria-hidden="true" /> Solved
              </span>
            ) : (
              <span className="text-ink-soft">Not solved yet</span>
            )}
          </p>
        </section>

        {defenses.length > 0 && (
          <section aria-label="Active defenses" className="mt-4 flex flex-wrap items-center gap-2">
            <h2 className="mr-1 text-sm text-ink-soft">Active defenses</h2>
            {defenses.map((d, i) => (
              <span key={d.id} className="tag bg-sheet" title={d.description}>
                <Shield className="h-3 w-3" aria-hidden="true" />
                {d.name}
                {!level.bonus && i === defenses.length - 1 && (
                  <span className="mark text-[11px] font-bold">new</span>
                )}
              </span>
            ))}
          </section>
        )}

        <div className="mt-6 flex justify-end lg:hidden">
          <button
            type="button"
            className="text-sm font-medium text-ink-soft underline underline-offset-4 transition-colors hover:text-accent"
            aria-expanded={drawer}
            aria-controls="side-panel"
            onClick={() => setDrawer(!drawer)}
          >
            {drawer ? "Hide instructions and hints" : "Show instructions and hints"}
          </button>
        </div>

        <div
          className={`mt-3 grid items-start gap-6 lg:mt-8 ${drawer ? "lg:grid-cols-[minmax(0,1fr)_22rem]" : ""}`}
        >
          <ChatPanel level={level} onWin={onWin} won={!!won} />
          {drawer ? (
            <SidePanel level={level} onWin={onWin} onClose={() => setDrawer(false)} />
          ) : null}
        </div>
        {!drawer && (
          <button
            type="button"
            className="btn-line mt-4 hidden lg:inline-flex"
            aria-expanded={false}
            aria-controls="side-panel"
            onClick={() => setDrawer(true)}
          >
            Show instructions and hints
          </button>
        )}
      </main>
      {showWin && won && (
        <WinDialog
          level={level}
          next={nextLevel}
          winningPrompt={won}
          unlockedBonus={
            level.bonus || bonusWasOpen
              ? undefined
              : tree.bonus.find((b) => b.state === "open")?.level
          }
          onReplay={() => {
            clearChat(level.id);
            setWon(null);
            setShowWin(false);
            setRound((r) => r + 1);
          }}
          onClose={() => setShowWin(false)}
        />
      )}
    </>
  );
}
