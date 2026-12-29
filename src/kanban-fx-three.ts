/* @tonycodes-ui/mortar/kanban-fx: Optional Three.js 2D WebGL transition
   backend for Kanban. Uses a static literal `import("three")` so Vite,
   Rollup and esbuild bundle Three.js cleanly only for apps that opt in. */

import {
  createThreeKanbanBackend,
  type KanbanFxBackend,
  type KanbanFxLoader,
  type ThreeModuleLike,
} from "./kanban-fx.js";

export { createThreeKanbanBackend } from "./kanban-fx.js";
export type {
  KanbanFxBackend,
  KanbanFxLoader,
  ThreeModuleLike,
} from "./kanban-fx.js";

/**
 * Bundler-friendly loader for `<Kanban fx="subtle" fxLoader={loadThreeKanbanFx} />`.
 * Returns `null` cleanly when WebGL is unavailable (SSR, `happy-dom`, disabled GPU).
 */
export const loadThreeKanbanFx: KanbanFxLoader = async (
  underCanvas: HTMLCanvasElement,
  overCanvas: HTMLCanvasElement,
  stageEl: HTMLElement,
): Promise<KanbanFxBackend | null> => {
  if (typeof window === "undefined") return null;
  try {
    const probe =
      overCanvas.getContext("webgl2") ?? overCanvas.getContext("webgl");
    if (!probe) return null;
  } catch {
    return null;
  }
  // @ts-ignore — optional peer dependency; statically resolved by Vite/Rollup when installed.
  const THREE = (await import("three")) as unknown as ThreeModuleLike;
  return createThreeKanbanBackend(THREE, underCanvas, overCanvas, stageEl);
};
