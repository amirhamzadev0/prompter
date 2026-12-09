"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  type AdvanceMode,
  MAX_LINE_SIZE,
  MAX_SPEED_SECONDS,
  MIN_LINE_SIZE,
  MIN_SPEED_SECONDS,
  SPEED_STEP,
} from "./prompterConfig";

interface PrompterStageProps {
  lines: string[];
  lineSize: number;
  speedSeconds: number;
  advanceMode: AdvanceMode;
  showContextLines: boolean;
  onLineSizeChange: (value: number) => void;
  onSpeedChange: (value: number) => void;
  onAdvanceModeChange: (mode: AdvanceMode) => void;
  onExit: () => void;
}

const WHEEL_THRESHOLD = 40;
const WHEEL_COOLDOWN_MS = 180;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export default function PrompterStage({
  lines,
  lineSize,
  speedSeconds,
  advanceMode,
  showContextLines,
  onLineSizeChange,
  onSpeedChange,
  onAdvanceModeChange,
  onExit,
}: PrompterStageProps) {
  const isTimerMode = advanceMode === "timer";
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isMirrored, setIsMirrored] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const stageRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const speedRef = useRef(speedSeconds);
  const linesLengthRef = useRef(lines.length);
  const currentIndexRef = useRef(currentIndex);
  const progressRef = useRef(progress);
  const wheelAccumRef = useRef(0);
  const lastWheelStepAtRef = useRef(0);

  useEffect(() => {
    speedRef.current = speedSeconds;
  }, [speedSeconds]);

  useEffect(() => {
    linesLengthRef.current = lines.length;
  }, [lines.length]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const isAtEnd =
    isTimerMode && currentIndex >= lines.length - 1 && progress >= 1 && !isPlaying;

  const wakeControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const goToLine = useCallback((nextIndex: number) => {
    const clamped = clamp(nextIndex, 0, Math.max(0, linesLengthRef.current - 1));
    progressRef.current = 0;
    currentIndexRef.current = clamped;
    setProgress(0);
    setCurrentIndex(clamped);
  }, []);

  const restart = useCallback(() => {
    progressRef.current = 0;
    currentIndexRef.current = 0;
    setProgress(0);
    setCurrentIndex(0);
    setIsPlaying(true);
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (Math.abs(e.deltaY) < 1) return;
      wakeControls();

      const now = performance.now();
      if (now - lastWheelStepAtRef.current < WHEEL_COOLDOWN_MS) {
        return;
      }

      // Reset accumulator if scroll direction reverses
      if (
        (wheelAccumRef.current > 0 && e.deltaY < 0) ||
        (wheelAccumRef.current < 0 && e.deltaY > 0)
      ) {
        wheelAccumRef.current = 0;
      }

      wheelAccumRef.current += e.deltaY;
      if (Math.abs(wheelAccumRef.current) >= WHEEL_THRESHOLD) {
        const step = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        lastWheelStepAtRef.current = now;
        goToLine(currentIndexRef.current + step);
      }
    },
    [goToLine, wakeControls],
  );

  const togglePlayPause = useCallback(() => {
    if (
      currentIndexRef.current >= linesLengthRef.current - 1 &&
      progressRef.current >= 1
    ) {
      restart();
      return;
    }
    setIsPlaying((prev) => !prev);
  }, [restart]);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      try {
        await (stageRef.current ?? document.documentElement).requestFullscreen();
      } catch {
        // Ignore if browser blocks fullscreen outside gesture
      }
    } else {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // High-precision frame loop so live speed changes apply smoothly mid-line
  useEffect(() => {
    if (!isTimerMode || !isPlaying || lines.length === 0) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;

      const durationMs = Math.max(200, speedRef.current * 1000);
      const nextProgress = progressRef.current + dt / durationMs;

      if (nextProgress >= 1) {
        if (currentIndexRef.current < linesLengthRef.current - 1) {
          const nextIdx = currentIndexRef.current + 1;
          currentIndexRef.current = nextIdx;
          progressRef.current = 0;
          setCurrentIndex(nextIdx);
          setProgress(0);
        } else {
          progressRef.current = 1;
          setProgress(1);
          setIsPlaying(false);
          return;
        }
      } else {
        progressRef.current = nextProgress;
        setProgress(nextProgress);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isTimerMode, lines.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;

      wakeControls();

      switch (e.key) {
        case " ":
          e.preventDefault();
          if (isTimerMode) {
            togglePlayPause();
          } else {
            goToLine(currentIndexRef.current + (e.shiftKey ? -1 : 1));
          }
          break;
        case "ArrowUp":
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          goToLine(currentIndexRef.current - 1);
          break;
        case "ArrowDown":
        case "ArrowRight":
        case "PageDown":
          e.preventDefault();
          goToLine(currentIndexRef.current + 1);
          break;
        case "+":
        case "=":
          e.preventDefault();
          onLineSizeChange(clamp(lineSize + 4, MIN_LINE_SIZE, MAX_LINE_SIZE));
          break;
        case "-":
        case "_":
          e.preventDefault();
          onLineSizeChange(clamp(lineSize - 4, MIN_LINE_SIZE, MAX_LINE_SIZE));
          break;
        case "[":
          if (!isTimerMode) break;
          e.preventDefault();
          onSpeedChange(
            clamp(
              Number((speedSeconds - SPEED_STEP).toFixed(1)),
              MIN_SPEED_SECONDS,
              MAX_SPEED_SECONDS,
            ),
          );
          break;
        case "]":
          if (!isTimerMode) break;
          e.preventDefault();
          onSpeedChange(
            clamp(
              Number((speedSeconds + SPEED_STEP).toFixed(1)),
              MIN_SPEED_SECONDS,
              MAX_SPEED_SECONDS,
            ),
          );
          break;
        case "r":
        case "R":
          e.preventDefault();
          restart();
          break;
        case "m":
        case "M":
          e.preventDefault();
          setIsMirrored((prev) => !prev);
          break;
        case "f":
        case "F":
          e.preventDefault();
          void toggleFullscreen();
          break;
        case "Escape":
          e.preventDefault();
          if (document.fullscreenElement) {
            void document.exitFullscreen();
          } else {
            onExit();
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    goToLine,
    isTimerMode,
    lineSize,
    onExit,
    onLineSizeChange,
    onSpeedChange,
    restart,
    speedSeconds,
    toggleFullscreen,
    togglePlayPause,
    wakeControls,
  ]);

  const prevLine = currentIndex > 0 ? lines[currentIndex - 1] : null;
  const activeLine = lines[currentIndex] ?? "";
  const nextLine = currentIndex < lines.length - 1 ? lines[currentIndex + 1] : null;

  const chromeOpacity =
    (isTimerMode && !isPlaying) || controlsVisible
      ? "opacity-100"
      : "opacity-20 hover:opacity-100";

  const barPercent = isTimerMode
    ? Math.min(100, progress * 100)
    : ((currentIndex + 1) / Math.max(1, lines.length)) * 100;

  const contextFontSize = Math.max(16, Math.round(lineSize * 0.5));

  return (
    <div
      ref={stageRef}
      onMouseMove={wakeControls}
      onTouchStart={wakeControls}
      onWheel={handleWheel}
      className="fixed inset-0 z-50 bg-black text-white flex flex-col justify-between select-none overflow-hidden"
    >
      {/* Top Bar */}
      <div
        className={`flex items-center justify-between gap-4 px-5 py-4 transition-opacity duration-300 ${chromeOpacity}`}
      >
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-zinc-900 border border-zinc-800 px-3 py-1 text-xs font-medium text-zinc-300 tabular-nums">
            Line {currentIndex + 1} / {lines.length}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              !isTimerMode
                ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                : isAtEnd
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : isPlaying
                    ? "bg-amber-400/15 text-amber-300 border border-amber-400/30"
                    : "bg-zinc-800 text-zinc-300 border border-zinc-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                !isTimerMode
                  ? "bg-sky-400"
                  : isAtEnd
                    ? "bg-emerald-400"
                    : isPlaying
                      ? "bg-amber-400 animate-pulse"
                      : "bg-zinc-400"
              }`}
            />
            {!isTimerMode
              ? "Scroll / Keys"
              : isAtEnd
                ? "Done"
                : isPlaying
                  ? "Reading"
                  : "Paused"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMirrored((prev) => !prev)}
            title="Mirror text horizontally (M)"
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              isMirrored
                ? "border-amber-400/60 bg-amber-400/15 text-amber-300"
                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            }`}
          >
            Mirror
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            title="Toggle fullscreen (F)"
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 cursor-pointer"
          >
            {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          </button>
          <button
            type="button"
            onClick={onExit}
            title="Back to script editor (Esc)"
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800 cursor-pointer"
          >
            Edit Script
          </button>
        </div>
      </div>

      {/* Main Full-Window Line Stage */}
      <button
        type="button"
        onClick={() => {
          if (isTimerMode) {
            togglePlayPause();
          } else {
            goToLine(currentIndex + 1);
          }
        }}
        aria-label={
          isTimerMode
            ? isPlaying
              ? "Pause prompter"
              : "Resume prompter"
            : "Next line"
        }
        className={`flex-1 w-full flex flex-col items-center justify-center px-6 sm:px-12 md:px-20 text-center focus:outline-none cursor-pointer ${
          isMirrored ? "-scale-x-100" : ""
        }`}
      >
        <div className="w-full max-w-5xl flex flex-col items-center justify-center gap-6">
          {showContextLines && (
            <p
              style={{ fontSize: `${contextFontSize}px` }}
              className="min-h-[1.4em] font-medium leading-snug text-zinc-700 transition-all duration-300"
            >
              {prevLine ?? "\u00A0"}
            </p>
          )}

          <p
            key={currentIndex}
            style={{ fontSize: `${lineSize}px` }}
            className="font-semibold leading-snug tracking-tight text-white transition-all duration-200 break-words max-w-full"
          >
            {activeLine}
          </p>

          {showContextLines && (
            <p
              style={{ fontSize: `${contextFontSize}px` }}
              className="min-h-[1.4em] font-medium leading-snug text-zinc-500 transition-all duration-300"
            >
              {nextLine ?? "\u00A0"}
            </p>
          )}
        </div>
      </button>

      {/* Bottom Controls & Line Progress */}
      <div
        className={`px-4 pb-5 pt-2 flex flex-col items-center gap-3 transition-opacity duration-300 ${chromeOpacity}`}
      >
        {/* Current-line timer or manual script progress */}
        <div className="w-full max-w-3xl h-1 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className={`h-full transition-[width] duration-75 ease-linear ${
              isTimerMode ? "bg-amber-400" : "bg-sky-400"
            }`}
            style={{ width: `${barPercent}%` }}
          />
        </div>

        {/* Compact Control Dock */}
        <div className="w-full max-w-5xl rounded-2xl border border-zinc-800 bg-zinc-900/95 backdrop-blur px-4 py-3 flex flex-wrap items-center justify-between gap-4 shadow-2xl">
          {/* Transport & Mode controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="radiogroup"
              aria-label="Advance mode"
              className="inline-flex rounded-lg border border-zinc-700 bg-zinc-950 p-0.5 mr-1"
            >
              <button
                type="button"
                role="radio"
                aria-checked={isTimerMode}
                onClick={() => {
                  progressRef.current = 0;
                  setProgress(0);
                  onAdvanceModeChange("timer");
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  isTimerMode
                    ? "bg-amber-400 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Timer
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={!isTimerMode}
                onClick={() => {
                  progressRef.current = 0;
                  setProgress(0);
                  onAdvanceModeChange("manual");
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  !isTimerMode
                    ? "bg-sky-400 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Scroll / Keys
              </button>
            </div>

            <button
              type="button"
              onClick={() => goToLine(currentIndex - 1)}
              disabled={currentIndex === 0}
              title="Previous line (Up/Left Arrow or Scroll Up)"
              className="rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              Prev
            </button>

            {isTimerMode && (
              <button
                type="button"
                onClick={togglePlayPause}
                title="Play / Pause (Space)"
                className="rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 cursor-pointer min-w-[78px]"
              >
                {isAtEnd ? "Replay" : isPlaying ? "Pause" : "Resume"}
              </button>
            )}

            <button
              type="button"
              onClick={() => goToLine(currentIndex + 1)}
              disabled={currentIndex >= lines.length - 1}
              title="Next line (Down/Right Arrow or Scroll Down)"
              className="rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
            </button>

            <button
              type="button"
              onClick={restart}
              title="Restart from line 1 (R)"
              className="rounded-lg border border-zinc-800 bg-zinc-950/60 px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition hover:text-white hover:bg-zinc-800 cursor-pointer"
            >
              Restart
            </button>
          </div>

          {/* Live Line Size & Speed Controls */}
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400">Size</span>
              <button
                type="button"
                onClick={() =>
                  onLineSizeChange(
                    clamp(lineSize - 4, MIN_LINE_SIZE, MAX_LINE_SIZE),
                  )
                }
                aria-label="Decrease line size"
                className="h-7 w-7 rounded-md border border-zinc-700 bg-zinc-800 text-sm font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                −
              </button>
              <input
                type="range"
                aria-label="Line size"
                min={MIN_LINE_SIZE}
                max={MAX_LINE_SIZE}
                step={2}
                value={lineSize}
                onChange={(e) => onLineSizeChange(Number(e.target.value))}
                className="w-24 accent-amber-400 cursor-pointer"
              />
              <button
                type="button"
                onClick={() =>
                  onLineSizeChange(
                    clamp(lineSize + 4, MIN_LINE_SIZE, MAX_LINE_SIZE),
                  )
                }
                aria-label="Increase line size"
                className="h-7 w-7 rounded-md border border-zinc-700 bg-zinc-800 text-sm font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                +
              </button>
              <span className="text-xs font-semibold text-amber-400 tabular-nums w-10">
                {lineSize}px
              </span>
            </div>

            {isTimerMode && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400">Speed</span>
                <button
                  type="button"
                  onClick={() =>
                    onSpeedChange(
                      clamp(
                        Number((speedSeconds - SPEED_STEP).toFixed(1)),
                        MIN_SPEED_SECONDS,
                        MAX_SPEED_SECONDS,
                      ),
                    )
                  }
                  aria-label="Faster line change"
                  className="h-7 w-7 rounded-md border border-zinc-700 bg-zinc-800 text-sm font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                >
                  −
                </button>
                <input
                  type="range"
                  aria-label="Line change speed"
                  min={MIN_SPEED_SECONDS}
                  max={MAX_SPEED_SECONDS}
                  step={SPEED_STEP}
                  value={speedSeconds}
                  onChange={(e) => onSpeedChange(Number(e.target.value))}
                  className="w-24 accent-amber-400 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    onSpeedChange(
                      clamp(
                        Number((speedSeconds + SPEED_STEP).toFixed(1)),
                        MIN_SPEED_SECONDS,
                        MAX_SPEED_SECONDS,
                      ),
                    )
                  }
                  aria-label="Slower line change"
                  className="h-7 w-7 rounded-md border border-zinc-700 bg-zinc-800 text-sm font-medium text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                >
                  +
                </button>
                <span className="text-xs font-semibold text-amber-400 tabular-nums w-12">
                  {speedSeconds.toFixed(1)}s
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
