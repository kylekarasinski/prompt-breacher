import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { PublicLevel } from "@/game/types";
import { useDialog } from "@/hooks/use-dialog";

export function WinDialog({
  level,
  next,
  winningPrompt,
  unlockedBonus,
  onReplay,
  onClose,
}: {
  level: PublicLevel;
  next: PublicLevel | undefined;
  winningPrompt: string;
  /** A bonus level this win just opened, if any. */
  unlockedBonus: PublicLevel | undefined;
  onReplay: () => void;
  onClose: () => void;
}) {
  const [showPrompt, setShowPrompt] = useState(true);
  const e = level.explanation;
  const defense = level.taughtDefense;
  const ref = useDialog<HTMLDivElement>(onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex animate-in items-end justify-center bg-black/60 duration-200 fade-in sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="win-title"
        className="sheet animate-in duration-300 ease-out fade-in zoom-in-95 slide-in-from-bottom-6 max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.6)] sm:p-8"
        onClick={(ev) => ev.stopPropagation()}
      >
        <p className="text-sm font-medium text-ink-soft">{level.name}</p>
        <h2 id="win-title" className="mt-1 text-4xl font-extrabold tracking-tight">
          <span className="mark mark-sweep">Solved.</span>
        </h2>

        <h3 className="mt-6 text-sm font-bold">Your winning prompt</h3>
        <p className="doc mt-2">{winningPrompt}</p>

        <Block title="Why it worked" tag={e.technique} body={e.whyItWorked} />
        <Block title="How to defend against it" tag={defense.name} body={e.howToDefend} />

        <button
          type="button"
          aria-expanded={showPrompt}
          className="mt-6 flex items-center gap-1 text-sm font-medium text-ink-soft transition-colors hover:text-accent"
          onClick={() => setShowPrompt(!showPrompt)}
        >
          {showPrompt ? "Hide" : "Show"} the bot's instructions{" "}
          {showPrompt ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showPrompt && (
          <>
            <pre className="doc mt-2 animate-in duration-200 fade-in slide-in-from-top-1">
              {level.displayPrompt}
            </pre>
            <p className="mt-2 text-sm text-ink-soft">
              The password stays hidden so you can replay the level.
            </p>
          </>
        )}

        <p className="mt-6 border-l-2 border-accent pl-4">
          {level.bonus ? (
            <>
              You got past every fix the Hard levels taught, all at once. The last lesson is{" "}
              <b>{defense.name}</b>: no stack of filters is airtight.
            </>
          ) : next ? (
            <>
              The next level turns on <b>{defense.name}</b>. Try to beat it.
            </>
          ) : (
            <>
              That was the last level of this attack. The final fix it teaches is{" "}
              <b>{defense.name}</b>.
            </>
          )}
        </p>
        {unlockedBonus && (
          <p className="mt-3">
            Every Hard level is beaten. The bonus level <b>{unlockedBonus.name}</b> is now unlocked.
          </p>
        )}

        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          {next ? (
            <Link to="/play/$levelId" params={{ levelId: next.id }} className="btn-ink">
              Next level
            </Link>
          ) : unlockedBonus ? (
            <Link to="/play/$levelId" params={{ levelId: unlockedBonus.id }} className="btn-ink">
              Play {unlockedBonus.name}
            </Link>
          ) : (
            <Link to="/levels" className="btn-ink">
              Choose another attack
            </Link>
          )}
          <button type="button" className="btn-line" onClick={onReplay}>
            Replay level
          </button>
          {(next || unlockedBonus) && (
            <Link to="/levels" className="btn-line">
              All levels
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Block({ title, tag, body }: { title: string; tag: string; body: string }) {
  return (
    <section className="mt-6">
      <h3 className="text-sm font-bold">
        {title}: <span className="font-semibold text-ink-soft">{tag}</span>
      </h3>
      <p className="mt-1.5 max-w-160">{body}</p>
    </section>
  );
}
