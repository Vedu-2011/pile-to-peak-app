import { design } from "./design";
import type { DesignInput, DesignResult } from "./types";

interface Job { input: DesignInput; done: (r: DesignResult) => void; wanted: boolean }

/** A search takes well under a second. If the worker says nothing for this long, stop waiting for it. */
const SILENT_MS = 5000;

// undefined = not started yet, null = this browser can't run it.
let worker: Worker | null | undefined;
let running: Job | null = null;
let waiting: Job | null = null;
let alarm: ReturnType<typeof setTimeout> | undefined;

function giveUp() {
  clearTimeout(alarm);
  worker?.terminate();
  worker = null;
  next();
}

/** Starts the worker early, so the first tap doesn't wait for it to load. */
export function warmUp() {
  if (worker !== undefined) return;
  try {
    worker = new Worker(new URL("./search.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<DesignResult>) => {
      clearTimeout(alarm);
      const job = running;
      running = null;
      next();
      if (job?.wanted) job.done(e.data);
    };
    worker.onerror = (e) => { e.preventDefault(); giveUp(); };
  } catch { worker = null; }
}

function next() {
  if (worker === null) {
    // No worker: do it here. The page may pause for a moment, but the answer is the same.
    const job = waiting ?? running;
    running = waiting = null;
    if (job) setTimeout(() => { if (job.wanted) job.done(design(job.input)); });
  } else if (!running && waiting) {
    running = waiting;
    waiting = null;
    worker!.postMessage(running.input);
    alarm = setTimeout(giveUp, SILENT_MS);
  }
}

/** Finds the roof for one pile. Only the newest question waits in line; older ones are dropped. */
export function search(input: DesignInput, done: (r: DesignResult) => void): () => void {
  const job: Job = { input, done, wanted: true };
  waiting = job;
  warmUp();
  next();
  return () => { job.wanted = false; };
}
