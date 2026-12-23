import { design } from "./design";
import type { DesignInput } from "./types";

// The same search as before, on its own thread, so the page never freezes while it runs.
addEventListener("message", (e: MessageEvent<DesignInput>) => postMessage(design(e.data)));
