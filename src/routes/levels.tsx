import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Check } from "lucide-react";
import { TopBar } from "@/components/game/TopBar";
import { INJECTION_TYPES } from "@/game/config/injectionTypes";
import { DIFFICULTIES } from "@/game/config/difficulties";
import { GAME_NAME } from "@/game/config/chat";
import type { Difficulty, PublicLevel } from "@/game/types";
import { useProgress } from "@/game/progress";

export const Route = createFileRoute("/levels")({
  head: () => ({
    meta: [
      { title: `Levels | ${GAME_NAME}` },
      { name: "description", content: "Pick a prompt injection type and difficulty." },
      { property: "og:title", content: `Levels | ${GAME_NAME}` },
      { property: "og:description", content: "Pick a prompt injection type and difficulty." },
    ],
  }),
  component: LevelSelect,
});

const sortedDiffs = [...DIFFICULTIES].sort((a, b) => a.order - b.order);
function LevelSelect() {
  const { catalog } = Route.useRouteContext();
  const { completed, accepted, ready, reset } = useProgress();
  const nav = useNavigate();
  useEffect(() => {
    if (ready && !accepted) nav({ to: "/" });
  }, [ready, accepted, nav]);

  return (
    <>
      <TopBar completed={completed.length} total={catalog.length} />
      <main className="mx-auto max-w-6xl animate-in px-5 py-10 duration-300 fade-in sm:px-8 sm:py-14">
        <h1 className="text-4xl font-extrabold tracking-[-0.025em]">Choose a level</h1>
        <p className="mt-3 max-w-[40rem] text-ink-soft">
          Pick an attack and a difficulty. Each harder level adds the defense that would have
          stopped you on the one before.
        </p>

        <ul className="mt-10 border-t-2 border-accent/50">
          {INJECTION_TYPES.map((t) => (
            <li
              key={t.id}
              className="flex flex-col gap-4 border-b py-5 md:flex-row md:items-center md:gap-8"
            >
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold">{t.name}</h2>
                <p className="mt-0.5 text-sm text-ink-soft">{t.description}</p>
              </div>
              <ul className="grid grid-cols-3 gap-2 md:flex" aria-label={`${t.name} levels`}>
                {sortedDiffs.map((d) => (
                  <li key={d.id}>
                    <LevelButton
                      difficulty={d}
                      level={catalog.find(
                        (l) => l.injectionTypeId === t.id && l.difficultyId === d.id,
                      )}
                      completed={completed}
                    />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        {completed.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Reset all solved levels? This can't be undone.")) reset();
            }}
            className="link-line mt-8 text-sm font-medium text-ink-soft"
          >
            Reset progress
          </button>
        )}
      </main>
    </>
  );
}

const BUTTON = "level-btn w-full gap-1.5 md:w-28";

function LevelButton({
  difficulty,
  level,
  completed,
}: {
  difficulty: Difficulty;
  level: PublicLevel | undefined;
  completed: string[];
}) {
  if (!level)
    return (
      <button
        type="button"
        disabled
        className={`btn-line border-dashed ${BUTTON}`}
        title="Not built yet"
      >
        {difficulty.label}
        <span className="sr-only">: not built yet</span>
      </button>
    );
  const solved = completed.includes(level.id);
  return (
    <Link
      to="/play/$levelId"
      params={{ levelId: level.id }}
      title={level.name}
      className={`${solved ? "btn-ink" : "btn-line"} ${BUTTON}`}
    >
      {solved && <Check className="h-4 w-4" aria-hidden="true" />}
      {difficulty.label}
      <span className="sr-only">
        : {level.name}
        {solved ? ", solved" : ""}
      </span>
    </Link>
  );
}