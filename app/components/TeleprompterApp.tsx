"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import PrompterStage from "./PrompterStage";
import ScriptEditor from "./ScriptEditor";
import {
  type AdvanceMode,
  DEFAULT_ADVANCE_MODE,
  DEFAULT_LINE_SIZE,
  DEFAULT_SPEED_SECONDS,
  MAX_LINE_SIZE,
  MAX_SPEED_SECONDS,
  MIN_LINE_SIZE,
  MIN_SPEED_SECONDS,
  SAMPLE_SCRIPT,
  STORAGE_KEYS,
  parseScriptLines,
} from "./prompterConfig";

const LOCAL_EVENT = "prompter-storage-change";

function subscribeStorage(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(LOCAL_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(LOCAL_EVENT, handler);
  };
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(LOCAL_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function readStoredString(key: string, fallback: string): string {
  try {
    const raw = window.localStorage.getItem(key);
    return raw !== null ? raw : fallback;
  } catch {
    return fallback;
  }
}

function readStoredNumber(
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  } catch {
    return fallback;
  }
}

function readStoredAdvanceMode(): AdvanceMode {
  const raw = readStoredString(STORAGE_KEYS.advanceMode, DEFAULT_ADVANCE_MODE);
  return raw === "manual" ? "manual" : "timer";
}

export default function TeleprompterApp() {
  const [isPrompting, setIsPrompting] = useState(false);
  const [showContextLines, setShowContextLines] = useState(true);

  const script = useSyncExternalStore(
    subscribeStorage,
    () => readStoredString(STORAGE_KEYS.script, SAMPLE_SCRIPT),
    () => SAMPLE_SCRIPT,
  );

  const lineSize = useSyncExternalStore(
    subscribeStorage,
    () =>
      readStoredNumber(
        STORAGE_KEYS.lineSize,
        DEFAULT_LINE_SIZE,
        MIN_LINE_SIZE,
        MAX_LINE_SIZE,
      ),
    () => DEFAULT_LINE_SIZE,
  );

  const speedSeconds = useSyncExternalStore(
    subscribeStorage,
    () =>
      readStoredNumber(
        STORAGE_KEYS.speedSeconds,
        DEFAULT_SPEED_SECONDS,
        MIN_SPEED_SECONDS,
        MAX_SPEED_SECONDS,
      ),
    () => DEFAULT_SPEED_SECONDS,
  );

  const advanceMode = useSyncExternalStore(
    subscribeStorage,
    readStoredAdvanceMode,
    () => DEFAULT_ADVANCE_MODE,
  );

  const handleScriptChange = useCallback((value: string) => {
    writeStorage(STORAGE_KEYS.script, value);
  }, []);

  const handleLineSizeChange = useCallback((value: number) => {
    writeStorage(STORAGE_KEYS.lineSize, String(value));
  }, []);

  const handleSpeedChange = useCallback((value: number) => {
    writeStorage(STORAGE_KEYS.speedSeconds, String(value));
  }, []);

  const handleAdvanceModeChange = useCallback((mode: AdvanceMode) => {
    writeStorage(STORAGE_KEYS.advanceMode, mode);
  }, []);

  const lines = useMemo(() => parseScriptLines(script), [script]);

  const handleStart = useCallback(() => {
    if (lines.length === 0) return;
    setIsPrompting(true);
  }, [lines.length]);

  const handleExit = useCallback(() => {
    setIsPrompting(false);
  }, []);

  if (isPrompting && lines.length > 0) {
    return (
      <PrompterStage
        lines={lines}
        lineSize={lineSize}
        speedSeconds={speedSeconds}
        advanceMode={advanceMode}
        showContextLines={showContextLines}
        onLineSizeChange={handleLineSizeChange}
        onSpeedChange={handleSpeedChange}
        onAdvanceModeChange={handleAdvanceModeChange}
        onExit={handleExit}
      />
    );
  }

  return (
    <ScriptEditor
      script={script}
      lineCount={lines.length}
      lineSize={lineSize}
      speedSeconds={speedSeconds}
      advanceMode={advanceMode}
      showContextLines={showContextLines}
      onScriptChange={handleScriptChange}
      onLineSizeChange={handleLineSizeChange}
      onSpeedChange={handleSpeedChange}
      onAdvanceModeChange={handleAdvanceModeChange}
      onToggleContextLines={() => setShowContextLines((prev) => !prev)}
      onStart={handleStart}
    />
  );
}
