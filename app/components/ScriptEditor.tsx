"use client";

import {
  type AdvanceMode,
  MAX_LINE_SIZE,
  MAX_SPEED_SECONDS,
  MIN_LINE_SIZE,
  MIN_SPEED_SECONDS,
  SAMPLE_SCRIPT,
  SPEED_STEP,
  formatDuration,
} from "./prompterConfig";

interface ScriptEditorProps {
  script: string;
  lineCount: number;
  lineSize: number;
  speedSeconds: number;
  advanceMode: AdvanceMode;
  showContextLines: boolean;
  onScriptChange: (value: string) => void;
  onLineSizeChange: (value: number) => void;
  onSpeedChange: (value: number) => void;
  onAdvanceModeChange: (mode: AdvanceMode) => void;
  onToggleContextLines: () => void;
  onStart: () => void;
}

export default function ScriptEditor({
  script,
  lineCount,
  lineSize,
  speedSeconds,
  advanceMode,
  showContextLines,
  onScriptChange,
  onLineSizeChange,
  onSpeedChange,
  onAdvanceModeChange,
  onToggleContextLines,
  onStart,
}: ScriptEditorProps) {
  const isTimerMode = advanceMode === "timer";
  const estimatedDuration = formatDuration(lineCount * speedSeconds);
  const firstLine =
    script
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) ??
    "Your active line will appear here.";

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="border-b border-zinc-800/80 px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-400 text-zinc-950 flex items-center justify-center font-bold text-lg shadow-sm">
            P
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Teleprompter
            </h1>
            <p className="text-xs text-zinc-400">
              Line-by-line video prompter · runs locally in your browser
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStart}
          disabled={lineCount === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-sm transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4"
          >
            <path d="M6.3 2.84A1.5 1.5 0 0 0 4 4.11v11.78a1.5 1.5 0 0 0 2.3 1.27l9.344-5.891a1.5 1.5 0 0 0 0-2.538L6.3 2.841Z" />
          </svg>
          Start Prompter
        </button>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="script-input"
              className="text-sm font-medium text-zinc-200"
            >
              Your Script{" "}
              <span className="text-zinc-500 font-normal">
                (each line displays one at a time)
              </span>
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400 tabular-nums mr-1">
                {lineCount} {lineCount === 1 ? "line" : "lines"} ·{" "}
                {isTimerMode ? `~${estimatedDuration}` : "Manual pace"}
              </span>
              <button
                type="button"
                onClick={() => onScriptChange(SAMPLE_SCRIPT)}
                className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 cursor-pointer"
              >
                Load Sample
              </button>
              <button
                type="button"
                onClick={() => onScriptChange("")}
                disabled={script.length === 0}
                className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <textarea
            id="script-input"
            value={script}
            onChange={(e) => onScriptChange(e.target.value)}
            placeholder={
              "Paste or type your script here...\nPress Enter to split into separate lines.\n\nExample:\nHey everyone, welcome back!\nToday we are talking about..."
            }
            spellCheck={false}
            className="flex-1 min-h-[340px] lg:min-h-[480px] w-full resize-y rounded-xl border border-zinc-800 bg-zinc-900/80 p-4 text-base leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
          />
        </section>

        <aside className="lg:col-span-4 flex flex-col gap-5">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
              Prompter Settings
            </h2>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-zinc-200">
                Line Advance Mode
              </span>
              <div
                role="radiogroup"
                aria-label="Line Advance Mode"
                className="grid grid-cols-2 gap-1.5 rounded-lg bg-zinc-950 p-1 border border-zinc-800"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isTimerMode}
                  onClick={() => onAdvanceModeChange("timer")}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    isTimerMode
                      ? "bg-amber-400 text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Auto Timer
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!isTimerMode}
                  onClick={() => onAdvanceModeChange("manual")}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    !isTimerMode
                      ? "bg-amber-400 text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Scroll / Keys
                </button>
              </div>
              <p className="text-xs text-zinc-500">
                {isTimerMode
                  ? "Moves automatically on a timer (scroll & keys also work)."
                  : "Timer off — moves only with mouse scroll or keyboard keys."}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="line-size-slider"
                  className="text-sm font-medium text-zinc-200"
                >
                  Line Size
                </label>
                <span className="text-sm font-semibold text-amber-400 tabular-nums">
                  {lineSize}px
                </span>
              </div>
              <input
                id="line-size-slider"
                type="range"
                min={MIN_LINE_SIZE}
                max={MAX_LINE_SIZE}
                step={2}
                value={lineSize}
                onChange={(e) => onLineSizeChange(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-zinc-500">
                <span>Compact ({MIN_LINE_SIZE}px)</span>
                <span>Large ({MAX_LINE_SIZE}px)</span>
              </div>
            </div>

            <div
              className={`flex flex-col gap-2 transition-opacity ${
                isTimerMode ? "opacity-100" : "opacity-45"
              }`}
            >
              <div className="flex items-center justify-between">
                <label
                  htmlFor="speed-slider"
                  className="text-sm font-medium text-zinc-200"
                >
                  Line Change Speed
                </label>
                <span className="text-sm font-semibold text-amber-400 tabular-nums">
                  {isTimerMode
                    ? `${speedSeconds.toFixed(1)}s / line`
                    : "Manual"}
                </span>
              </div>
              <input
                id="speed-slider"
                type="range"
                min={MIN_SPEED_SECONDS}
                max={MAX_SPEED_SECONDS}
                step={SPEED_STEP}
                value={speedSeconds}
                disabled={!isTimerMode}
                onChange={(e) => onSpeedChange(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer disabled:cursor-not-allowed"
              />
              <div className="flex justify-between text-[11px] text-zinc-500">
                <span>Fast ({MIN_SPEED_SECONDS}s)</span>
                <span>Slow ({MAX_SPEED_SECONDS}s)</span>
              </div>
            </div>

            <div className="pt-1 border-t border-zinc-800/80 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-zinc-200">
                  Preview next line
                </p>
                <p className="text-xs text-zinc-500">
                  Show dimmed surrounding lines
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showContextLines}
                onClick={onToggleContextLines}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  showContextLines ? "bg-amber-400" : "bg-zinc-700"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-zinc-950 transition-transform ${
                    showContextLines ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-black p-5 flex flex-col gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Size Preview
            </span>
            <div className="min-h-[110px] flex items-center justify-center text-center overflow-hidden">
              <p
                style={{ fontSize: `${lineSize}px` }}
                className="font-semibold leading-tight text-white line-clamp-2"
              >
                {firstLine}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            disabled={lineCount === 0}
            className="w-full rounded-xl bg-amber-400 py-3.5 px-6 text-base font-semibold text-zinc-950 shadow-sm transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            {lineCount === 0 ? "Add at least 1 line to start" : "Start Reading"}
          </button>

          <p className="text-xs text-zinc-500 text-center">
            {isTimerMode
              ? "Controls: Space (play/pause) · Scroll or ↑↓ (lines) · +/− (size) · [/] (speed) · Esc (back)"
              : "Controls: Mouse Scroll, ↑↓/←→, or Space (next line) · +/− (size) · Esc (back)"}
          </p>
        </aside>
      </main>
    </div>
  );
}
