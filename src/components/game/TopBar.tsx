import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { GAME_NAME } from "@/game/config/chat";
import { AboutDialog } from "./AboutDialog";

/** The game's name, set in caps. */
export function Wordmark() {
  return (
    <span className="wordmark text-[17px] font-extrabold tracking-[0.08em] uppercase">
      {GAME_NAME}
    </span>
  );
}

export function TopBar({
  completed,
  total,
  back,
}: {
  completed: number;
  total: number;
  back?: boolean;
}) {
  const [about, setAbout] = useState(false);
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
        <span className="ml-auto text-sm text-ink-soft tabular-nums">
          {completed} of {total} solved
        </span>
        <button
          type="button"
          onClick={() => setAbout(true)}
          className="link-line text-sm font-medium text-ink-soft"
        >
          About
        </button>
      </div>
      {about && <AboutDialog onClose={() => setAbout(false)} />}
    </header>
  );
}
