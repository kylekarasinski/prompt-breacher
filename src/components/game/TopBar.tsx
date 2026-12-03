import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, Lightbulb, LightbulbOff, RotateCcw } from "lucide-react";
import { GAME_NAME } from "@/game/config/chat";
import { useProgress } from "@/game/progress";
import { AboutDialog } from "./AboutDialog";
import { ResetProgressDialog } from "./ResetProgressDialog";

/** The game's name, set in caps. */
export function Wordmark() {
  return (
    <span className="wordmark text-[17px] font-extrabold tracking-[0.08em] whitespace-nowrap uppercase">
      {GAME_NAME}
    </span>
  );
}

/** `solved` and `total` count main levels only; bonus levels are left out. */
export function TopBar({
  solved: completed,
  total,
  back,
}: {
  solved: number;
  total: number;
  back?: boolean;
}) {
  const [about, setAbout] = useState(false);
  const [resetting, setResetting] = useState(false);
  const { resetCompleted, hintsEnabled, setHintsEnabled, completed: stored } = useProgress();
  // Reset clears bonus wins too, so it counts every stored completion.
  const resettable = stored.length;
  return (
    <header className="border-b border-ink/15">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3 sm:px-8">
        <Link to="/levels" aria-label={`${GAME_NAME}, all levels`}>
          <Wordmark />
        </Link>
        {back && (
          <Link
            to="/levels"
            className="group inline-flex items-center gap-0.5 text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          >
            <ChevronLeft
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span className="link-line">All levels</span>
          </Link>
        )}
        {/* Phones get the short form so the bar stays on one line. */}
        <span className="ml-auto text-sm whitespace-nowrap text-ink-soft tabular-nums">
          <span className="sm:hidden" aria-hidden="true">
            {completed}/{total}
          </span>
          <span className="sr-only sm:not-sr-only">
            {completed} of {total} solved
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={hintsEnabled}
          onClick={() => setHintsEnabled(!hintsEnabled)}
          title={
            hintsEnabled ? "Hints are on. Click to hide them" : "Hints are off. Click to show them"
          }
          className="link-line inline-flex items-center gap-1 text-sm font-medium text-ink-soft"
        >
          {hintsEnabled ? (
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <LightbulbOff className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            Hints<span className="sr-only sm:not-sr-only">: {hintsEnabled ? "On" : "Off"}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setResetting(true)}
          disabled={resettable === 0}
          title={resettable === 0 ? "Nothing to reset yet" : "Mark every level unsolved"}
          className="link-line inline-flex items-center gap-1 text-sm font-medium text-ink-soft hover:text-alarm disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink-soft"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Reset</span>
        </button>
        <button
          type="button"
          onClick={() => setAbout(true)}
          className="link-line text-sm font-medium text-ink-soft"
        >
          About
        </button>
      </div>
      {about && <AboutDialog onClose={() => setAbout(false)} />}
      {resetting && (
        <ResetProgressDialog
          solved={resettable}
          onConfirm={resetCompleted}
          onClose={() => setResetting(false)}
        />
      )}
    </header>
  );
}
