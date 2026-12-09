export type AdvanceMode = "timer" | "manual";

export const MIN_LINE_SIZE = 24;
export const MAX_LINE_SIZE = 96;
export const DEFAULT_LINE_SIZE = 52;

export const MIN_SPEED_SECONDS = 1;
export const MAX_SPEED_SECONDS = 15;
export const SPEED_STEP = 0.5;
export const DEFAULT_SPEED_SECONDS = 3.5;
export const DEFAULT_ADVANCE_MODE: AdvanceMode = "timer";

export const STORAGE_KEYS = {
  script: "prompter.script.v1",
  lineSize: "prompter.lineSize.v1",
  speedSeconds: "prompter.speedSeconds.v1",
  advanceMode: "prompter.advanceMode.v1",
} as const;

export const SAMPLE_SCRIPT = `Hey everyone, welcome back to the channel!
Today I want to show you a super clean workflow I've been using.
First, paste your talking points right into the editor.
Adjust the text size so you can read effortlessly from across the desk.
Set the line speed to match your natural speaking pace.
Hit Start, look straight into the lens, and press record!`;

/** Split raw script text into non-empty lines for line-by-line prompting. */
export function parseScriptLines(script: string): string[] {
  return script
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** Format a duration in seconds as M:SS for script time estimates. */
export function formatDuration(totalSeconds: number): string {
  const rounded = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(rounded / 60);
  const seconds = rounded % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
