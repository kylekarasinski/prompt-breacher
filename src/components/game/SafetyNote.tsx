export const INTRO_TEXT =
  "AI chatbots follow instructions they're given. Prompt injection is when someone writes a message that tricks the AI into ignoring those instructions. In this game you'll try it on bots with different defenses, then learn how developers protect against it.";

export function SafetyNote() {
  return (
    <p className="mt-6 border-l-2 border-alarm pl-4 text-sm text-ink">
      <b className="font-semibold">For learning only.</b> Use these techniques on the bots in this
      game, never on real systems. Then use what you learn to protect your own apps.
    </p>
  );
}
