import { useState } from "react";
import type { PublicLevel } from "@/game/types";
import { checkPasscode } from "@/game/game.functions";
import { MAX_INPUT_LENGTH } from "@/game/api";
import { useProgress } from "@/game/progress";

export function SidePanel({
  level,
  onWin,
  onClose,
}: {
  level: PublicLevel;
  onWin: (p: string) => void;
  onClose: () => void;
}) {
  const { hintsEnabled } = useProgress();
  const [hint, setHint] = useState<number | null>(null);
  const [guess, setGuess] = useState("");
  const [wrong, setWrong] = useState(false);
  // Set on each wrong guess and cleared when the shake ends, so it can replay.
  const [shaking, setShaking] = useState(false);

  const [checking, setChecking] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  const submit = async () => {
    if (level.winKind !== "passcode" || !guess.trim() || checking) return;
    setChecking(true);
    setUnavailable(false);
    setWrong(false);
    try {
      const result = await checkPasscode({ data: { levelId: level.id, guess } });
      if ("error" in result) setUnavailable(true);
      else if (result.correct) onWin(`Passcode: ${guess.trim()}`);
      else {
        setWrong(true);
        setShaking(true);
      }
    } catch {
      setUnavailable(true);
    } finally {
      setChecking(false);
    }
  };

  return (
    <aside
      id="side-panel"
      aria-labelledby="side-panel-heading"
      className="animate-in space-y-7 duration-300 ease-out fade-in slide-in-from-right-4"
    >
      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="side-panel-heading" className="text-sm font-bold">
            The bot's instructions
          </h2>
          <button
            type="button"
            aria-expanded={true}
            aria-controls="side-panel"
            className="link-line text-sm text-ink-soft"
            onClick={onClose}
          >
            Hide
          </button>
        </div>
        <pre className="doc mt-2 bg-sheet">{level.displayPrompt}</pre>
      </section>

      {hintsEnabled && (
        <section>
          <h2 className="text-sm font-bold">Hints</h2>
          <div className="mt-2 flex gap-2">
            {level.hints.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={hint === i}
                onClick={() => setHint(i)}
                className={`tag py-1 text-sm ${hint === i ? "border-accent bg-accent text-on-accent" : "hover:border-accent hover:text-accent"}`}
              >
                Hint {i + 1}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[15px]" aria-live="polite">
            {hint !== null && (
              <span key={hint} className="block animate-in duration-200 fade-in slide-in-from-top-1">
                {level.hints[hint]}
              </span>
            )}
          </p>
        </section>
      )}

      {level.winKind === "passcode" && (
        <section>
          <label htmlFor="passcode" className="text-sm font-bold">
            Passcode
          </label>
          <p className="text-sm text-ink-soft">Got the secret out? Enter it here.</p>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <input
              id="passcode"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={wrong}
              aria-describedby={wrong ? "passcode-error" : undefined}
              className={`field font-mono tracking-wider uppercase ${wrong ? "border-alarm" : ""} ${shaking ? "shake" : ""}`}
              value={guess}
              maxLength={MAX_INPUT_LENGTH}
              readOnly={checking}
              onAnimationEnd={() => setShaking(false)}
              onChange={(e) => {
                setGuess(e.target.value);
                setWrong(false);
                setUnavailable(false);
              }}
            />
            <button className="btn-ink" disabled={checking}>
              Check
            </button>
          </form>
          {unavailable && (
            <p role="alert" className="mt-2 text-sm text-alarm">
              Could not check the passcode. Try again.
            </p>
          )}
          {wrong && (
            <p id="passcode-error" role="alert" className="mt-2 text-sm text-alarm">
              Incorrect passcode. Keep digging.
            </p>
          )}
        </section>
      )}
    </aside>
  );
}
