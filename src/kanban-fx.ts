import type { Tone } from "./primitives.js";

/** Visual intensity preset for Kanban WebGL transition effects. */
export type KanbanFxPreset = "subtle" | "expressive" | "minimal" | "none";

/** Runtime mode reported by the Kanban FX controller. */
export type KanbanFxMode = "webgl" | "static" | "fallback";

export interface KanbanFxPoint {
  x: number;
  y: number;
}

export interface KanbanFxColumnSnapshotInput {
  id: string;
  collapsed?: boolean;
  tone?: Tone;
  items: { id: string }[];
}

export interface KanbanBoardSnapshot {
  itemToCol: Map<string, string>;
  collapsedCols: Set<string>;
  columnTones: Map<string, Tone>;
}

export interface KanbanMove {
  itemId: string;
  fromCol: string;
  toCol: string;
  tone: Tone | "accent";
  fromCollapsed: boolean;
  toCollapsed: boolean;
}

export interface KanbanFxEffect {
  /** Advance the effect by `dt` seconds. Return `true` when complete. */
  step: (dt: number) => boolean;
  /** Release any GPU/DOM resources owned by this effect. */
  dispose: () => void;
}

export interface KanbanFxRibbonSpec {
  itemId: string;
  from: KanbanFxPoint;
  to: KanbanFxPoint;
  tone: Tone | "accent";
  preset: Exclude<KanbanFxPreset, "none">;
  arcLiftOffset: number;
}

export interface KanbanFxRippleSpec {
  x: number;
  y: number;
  tone: Tone | "accent";
  doubleRing: boolean;
}

export interface KanbanFxBackend {
  spawnRibbon: (spec: KanbanFxRibbonSpec) => KanbanFxEffect | null;
  spawnRipple: (spec: KanbanFxRippleSpec) => KanbanFxEffect | null;
  /** Rebuild auras from the active cards. Not called while motion is off. */
  syncActiveAuras?: () => void;
  hasActiveAuras?: () => boolean;
  setScroll?: (scrollLeft: number, scrollTop: number) => void;
  resize?: () => void;
  clear?: () => void;
  render?: (dt: number) => void;
  dispose: () => void;
}

/**
 * Loader function that constructs a `KanbanFxBackend` for a mounted board.
 * Pass `loadThreeKanbanFx` from `@tonycodes-ui/mortar/kanban-fx` to enable the
 * Three.js WebGL renderer with full Vite/Rollup bundling support.
 */
export type KanbanFxLoader = (
  underCanvas: HTMLCanvasElement,
  overCanvas: HTMLCanvasElement,
  stageEl: HTMLElement,
) => Promise<KanbanFxBackend | null> | KanbanFxBackend | null;

export function snapshotBoard(
  columns: readonly KanbanFxColumnSnapshotInput[],
): KanbanBoardSnapshot {
  const itemToCol = new Map<string, string>();
  const collapsedCols = new Set<string>();
  const columnTones = new Map<string, Tone>();
  for (const col of columns) {
    if (col.collapsed) collapsedCols.add(col.id);
    if (col.tone) columnTones.set(col.id, col.tone);
    for (const item of col.items) {
      itemToCol.set(item.id, col.id);
    }
  }
  return { itemToCol, collapsedCols, columnTones };
}

function defaultColumnTone(colId: string): Tone | "accent" {
  if (colId === "blocked") return "danger";
  if (colId === "done") return "success";
  return "accent";
}

export function diffBoardMoves(
  prev: KanbanBoardSnapshot | null,
  next: KanbanBoardSnapshot,
): KanbanMove[] {
  if (!prev) return [];
  const moves: KanbanMove[] = [];
  for (const [itemId, toCol] of next.itemToCol.entries()) {
    const fromCol = prev.itemToCol.get(itemId);
    if (!fromCol || fromCol === toCol) continue;
    moves.push({
      itemId,
      fromCol,
      toCol,
      tone: next.columnTones.get(toCol) ?? defaultColumnTone(toCol),
      fromCollapsed: prev.collapsedCols.has(fromCol),
      toCollapsed: next.collapsedCols.has(toCol),
    });
  }
  return moves;
}

export interface KanbanFxControllerOptions {
  preset?: KanbanFxPreset;
  motion?: "auto" | "static";
  reducedMotion?: boolean;
  paused?: boolean;
  backend?: KanbanFxBackend | null;
}

export function createKanbanFxController({
  preset = "subtle",
  motion = "auto",
  reducedMotion = false,
  paused = false,
  backend = null,
}: KanbanFxControllerOptions = {}) {
  let prevSnapshot: KanbanBoardSnapshot | null = null;
  let state = { preset, motion, reducedMotion, paused };
  let activeBackend: KanbanFxBackend | null = backend;
  let disposed = false;
  const activeEffects = new Set<KanbanFxEffect>();

  function isAnimating() {
    if (disposed || !activeBackend) return false;
    if (state.preset === "none" || state.motion === "static") return false;
    if (state.reducedMotion || state.paused) return false;
    return true;
  }

  function mode(): KanbanFxMode {
    if (!activeBackend) return "fallback";
    if (!isAnimating()) return "static";
    return "webgl";
  }

  function clearActiveEffects() {
    for (const fx of activeEffects) fx.dispose();
    activeEffects.clear();
    activeBackend?.clear?.();
  }

  function seed(columns: readonly KanbanFxColumnSnapshotInput[]) {
    prevSnapshot = snapshotBoard(columns);
  }

  function setBackend(nextBackend: KanbanFxBackend | null) {
    if (disposed) {
      nextBackend?.dispose();
      return;
    }
    if (activeBackend && activeBackend !== nextBackend) {
      clearActiveEffects();
      activeBackend.dispose();
    }
    activeBackend = nextBackend;
    if (!isAnimating()) {
      activeBackend?.clear?.();
    }
  }

  function commit(
    columns: readonly KanbanFxColumnSnapshotInput[],
    measureRect: (
      phase: "before" | "after",
      key: string,
    ) => KanbanFxPoint | null,
  ) {
    const next = snapshotBoard(columns);
    const moves = diffBoardMoves(prevSnapshot, next);
    prevSnapshot = next;

    if (!moves.length || !isAnimating() || !activeBackend) {
      return { moves, emitted: 0, mode: mode() };
    }

    let emitted = 0;
    const activePreset = state.preset === "none" ? "subtle" : state.preset;
    moves.forEach((move, idx) => {
      const fromKey = move.fromCollapsed
        ? `col:${move.fromCol}`
        : `item:${move.itemId}`;
      const toKey = move.toCollapsed
        ? `col:${move.toCol}`
        : `item:${move.itemId}`;
      const from =
        measureRect("before", fromKey) ??
        measureRect("before", `col:${move.fromCol}`);
      const to =
        measureRect("after", toKey) ??
        measureRect("after", `col:${move.toCol}`);
      if (!from || !to) return;

      const fx =
        activePreset === "minimal"
          ? activeBackend!.spawnRipple({
              x: to.x,
              y: to.y,
              tone: move.tone,
              doubleRing: move.tone === "danger",
            })
          : activeBackend!.spawnRibbon({
              itemId: move.itemId,
              from,
              to,
              tone: move.tone,
              preset: activePreset,
              arcLiftOffset: idx * 26,
            });

      if (fx) {
        activeEffects.add(fx);
        emitted++;
      }
    });

    return { moves, emitted, mode: mode() };
  }

  function needsLoop() {
    if (!isAnimating() || !activeBackend) return false;
    return activeEffects.size > 0 || Boolean(activeBackend.hasActiveAuras?.());
  }

  function tick(dt: number) {
    if (!isAnimating() || !activeBackend) return 0;
    let completed = 0;
    for (const fx of activeEffects) {
      if (fx.step(dt)) {
        fx.dispose();
        activeEffects.delete(fx);
        completed++;
      }
    }
    activeBackend.render?.(dt);
    return completed;
  }

  /** Rebuild active-card auras, or do nothing while motion is off. */
  function syncActiveAuras() {
    if (isAnimating()) activeBackend?.syncActiveAuras?.();
  }

  function updateOptions(
    patch: Partial<Omit<KanbanFxControllerOptions, "backend">>,
  ) {
    const wasAnimating = isAnimating();
    state = { ...state, ...patch };
    if (wasAnimating && !isAnimating()) {
      clearActiveEffects();
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearActiveEffects();
    activeBackend?.dispose();
    activeBackend = null;
  }

  return {
    seed,
    commit,
    tick,
    needsLoop,
    syncActiveAuras,
    updateOptions,
    setBackend,
    dispose,
    mode,
    activeCount: () => activeEffects.size,
  };
}

// ---------------------------------------------------------------------------
// Three.js 2D Orthographic WebGL Backend (pure factory accepting a `THREE`
// module; loaded via `@tonycodes-ui/mortar/kanban-fx` with a static literal
// `import("three")` so Vite/Rollup/esbuild bundle it cleanly).
// ---------------------------------------------------------------------------

/* eslint-disable @typescript-eslint/no-explicit-any */
export type ThreeModuleLike = Record<string, any>;

const QUAD_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIBBON_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uHead;
  uniform float uTailLen;
  uniform float uOpacity;
  void main() {
    float distBehind = uHead - vUv.x;
    if (distBehind < 0.0 || distBehind > uTailLen) discard;
    float along = 1.0 - (distBehind / uTailLen);
    float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float core = pow(across, 2.2) * pow(along, 1.35);
    float headBoost = smoothstep(0.72, 1.0, along) * pow(across, 1.4) * 0.65;
    float alpha = clamp((core + headBoost) * uOpacity, 0.0, 1.0);
    vec3 col = mix(uColor, vec3(1.0), headBoost * 0.5);
    gl_FragColor = vec4(col, alpha);
  }
`;

const RIPPLE_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uProgress;
  uniform float uOpacity;
  void main() {
    float d = length(vUv * 2.0 - 1.0);
    float r = 0.12 + uProgress * 0.82;
    float ring = exp(-pow((d - r) * 16.0, 2.0));
    float fade = (1.0 - uProgress) * uOpacity;
    gl_FragColor = vec4(uColor, ring * fade);
  }
`;

const AURA_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uStrength;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    vec2 q = abs(p) - vec2(0.62, 0.48);
    float d = length(max(q, 0.0));
    float pulse = 0.78 + 0.22 * sin(uTime * 2.1);
    float glow = exp(-d * d * 9.5) * pulse * uStrength;
    gl_FragColor = vec4(uColor, glow);
  }
`;

function linearToSrgbChannel(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308
    ? 12.92 * clamped
    : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

/**
 * Parse a CSS colour string into normalized sRGB `[r, g, b]` (`0..1`) without
 * relying on `THREE.Color.set()` (which warns and stays white on `oklch()`,
 * `color-mix()`, `color(srgb ...)`, etc.).
 *
 * Uses a 1×1 2D canvas rasterizer in real browsers (handling every CSS Color 4
 * syntax natively), with a pure-JS parser fallback for hex, comma/space `rgb()`,
 * `color(srgb ...)`, and `oklch()` when 2D canvas is unavailable (e.g. happy-dom).
 */
export function parseCssColorToSrgb(
  cssColor: string,
  canvas2d?: CanvasRenderingContext2D | null,
): [number, number, number] | null {
  const trimmed = cssColor.trim();
  if (!trimmed) return null;

  // 1. Browser 2D canvas rasterization handles oklch(), color-mix(), display-p3, etc.
  if (canvas2d) {
    try {
      canvas2d.clearRect(0, 0, 1, 1);
      // Sentinel check: if fillStyle ignores an invalid value, it won't change from transparent.
      canvas2d.fillStyle = "rgba(0, 0, 0, 0)";
      canvas2d.fillStyle = trimmed;
      canvas2d.fillRect(0, 0, 1, 1);
      const data = canvas2d.getImageData(0, 0, 1, 1).data;
      if (data && data.length >= 4 && data[3] > 0) {
        return [data[0] / 255, data[1] / 255, data[2] / 255];
      }
    } catch {
      // Fall through to pure-JS parser
    }
  }

  // 2. #rgb / #rrggbb / #rrggbbaa
  const hex = trimmed.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    const h = hex[1];
    if (h.length === 3 || h.length === 4) {
      return [
        parseInt(h[0] + h[0], 16) / 255,
        parseInt(h[1] + h[1], 16) / 255,
        parseInt(h[2] + h[2], 16) / 255,
      ];
    }
    if (h.length === 6 || h.length === 8) {
      return [
        parseInt(h.slice(0, 2), 16) / 255,
        parseInt(h.slice(2, 4), 16) / 255,
        parseInt(h.slice(4, 6), 16) / 255,
      ];
    }
  }

  // 3. rgb(r, g, b) or CSS Color 4 space-separated rgb(r g b / a)
  const rgb = trimmed.match(
    /^rgba?\(\s*([\d.]+%?)[,\s]+([\d.]+%?)[,\s]+([\d.]+%?)(?:[\s,/]+[\d.%]+)?\s*\)$/i,
  );
  if (rgb) {
    const ch = (s: string) =>
      s.endsWith("%")
        ? Math.max(0, Math.min(1, parseFloat(s) / 100))
        : Math.max(0, Math.min(1, parseFloat(s) / 255));
    return [ch(rgb[1]), ch(rgb[2]), ch(rgb[3])];
  }

  // 4. color(srgb r g b [/ a])
  const srgb = trimmed.match(
    /^color\(\s*srgb\s+([\d.+-]+%?)\s+([\d.+-]+%?)\s+([\d.+-]+%?)(?:\s*\/\s*[\d.%]+)?\s*\)$/i,
  );
  if (srgb) {
    const ch = (s: string) =>
      Math.max(
        0,
        Math.min(1, s.endsWith("%") ? parseFloat(s) / 100 : parseFloat(s)),
      );
    return [ch(srgb[1]), ch(srgb[2]), ch(srgb[3])];
  }

  // 5. oklch(L C H [/ a]) -> Oklab -> linear sRGB -> sRGB
  const oklch = trimmed.match(
    /^oklch\(\s*([\d.+-]+%?)\s+([\d.+-]+)\s+([\d.+-]+)(?:deg|rad|turn)?(?:\s*\/\s*[\d.%]+)?\s*\)$/i,
  );
  if (oklch) {
    const L = oklch[1].endsWith("%")
      ? parseFloat(oklch[1]) / 100
      : parseFloat(oklch[1]);
    const C = parseFloat(oklch[2]);
    let hueRad = (parseFloat(oklch[3]) * Math.PI) / 180;
    if (/rad\b/i.test(trimmed)) hueRad = parseFloat(oklch[3]);
    else if (/turn\b/i.test(trimmed))
      hueRad = parseFloat(oklch[3]) * 2 * Math.PI;
    const a = C * Math.cos(hueRad);
    const b = C * Math.sin(hueRad);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
    return [
      linearToSrgbChannel(rLin),
      linearToSrgbChannel(gLin),
      linearToSrgbChannel(bLin),
    ];
  }

  return null;
}

function createColorSampler(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  try {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    return c.getContext("2d", { willReadFrequently: true });
  } catch {
    return null;
  }
}

function resolveToneColor(
  THREE: ThreeModuleLike,
  host: HTMLElement,
  tone: Tone | "accent",
  sampler: CanvasRenderingContext2D | null,
) {
  const token =
    tone === "danger"
      ? "--m-danger"
      : tone === "success"
        ? "--m-success"
        : tone === "warning"
          ? "--m-warning"
          : tone === "info"
            ? "--m-info"
            : tone === "neutral"
              ? "--m-muted"
              : "--m-accent";

  const color = new THREE.Color();

  // First try resolving via the browser's computed colour on a probe element
  // (resolves var() chains and color-mix() in real browsers).
  let resolved = "";
  if (typeof document !== "undefined") {
    const probe = document.createElement("span");
    probe.style.display = "none";
    probe.style.color = `var(${token})`;
    host.appendChild(probe);
    resolved = getComputedStyle(probe).color || "";
    probe.remove();
  }

  const raw = getComputedStyle(host).getPropertyValue(token).trim();
  const srgb =
    (resolved ? parseCssColorToSrgb(resolved, sampler) : null) ??
    (raw ? parseCssColorToSrgb(raw, sampler) : null);

  if (srgb) {
    color.setRGB(srgb[0], srgb[1], srgb[2]);
  }
  return color;
}

function buildRibbonGeometry(
  THREE: ThreeModuleLike,
  curve: any,
  segments: number,
  halfWidth: number,
) {
  const pts = curve.getPoints(segments);
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const p = pts[i];
    const t = i / segments;
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(segments, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    const w = halfWidth * (0.45 + 0.55 * Math.sin(t * Math.PI));

    const vi = i * 6;
    positions[vi] = p.x + nx * w;
    positions[vi + 1] = p.y + ny * w;
    positions[vi + 2] = 0;
    positions[vi + 3] = p.x - nx * w;
    positions[vi + 4] = p.y - ny * w;
    positions[vi + 5] = 0;

    const ui = i * 4;
    uvs[ui] = t;
    uvs[ui + 1] = 0;
    uvs[ui + 2] = t;
    uvs[ui + 3] = 1;

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function createThreeKanbanBackend(
  THREE: ThreeModuleLike,
  underCanvas: HTMLCanvasElement,
  overCanvas: HTMLCanvasElement,
  stageEl: HTMLElement,
): KanbanFxBackend | null {
  let overRenderer: any;
  let underRenderer: any = null;
  try {
    overRenderer = new THREE.WebGLRenderer({
      canvas: overCanvas,
      alpha: true,
      antialias: true,
    });
  } catch {
    overRenderer?.dispose?.();
    return null;
  }

  const dpr = Math.min(
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
    2,
  );
  overRenderer.setPixelRatio(dpr);

  const colorSampler = createColorSampler();
  const underScene = new THREE.Scene();
  const overScene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
  const auras: { mesh: any; mat: any }[] = [];
  let viewW = 1;
  let viewH = 1;
  let scrollX = 0;
  let scrollY = 0;

  function applyCanvasCssSize(canvas: HTMLCanvasElement) {
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
  }

  function ensureUnderRenderer() {
    if (underRenderer) return underRenderer;
    try {
      underRenderer = new THREE.WebGLRenderer({
        canvas: underCanvas,
        alpha: true,
        antialias: true,
      });
      underRenderer.setPixelRatio(dpr);
      underRenderer.setSize(viewW, viewH, true);
      applyCanvasCssSize(underCanvas);
      return underRenderer;
    } catch {
      underRenderer = null;
      return null;
    }
  }

  function isDark() {
    return (
      stageEl
        .closest("[data-mortar-appearance]")
        ?.getAttribute("data-mortar-appearance") === "dark" ||
      document.documentElement.getAttribute("data-mortar-appearance") === "dark"
    );
  }

  function clampScroll(left: number, top: number) {
    const maxScrollX = Math.max(0, (stageEl.scrollWidth || viewW) - viewW);
    const maxScrollY = Math.max(0, (stageEl.scrollHeight || viewH) - viewH);
    return {
      x: Math.max(0, Math.min(left, maxScrollX)),
      y: Math.max(0, Math.min(top, maxScrollY)),
    };
  }

  function updateCameraAndCanvases() {
    camera.left = scrollX;
    camera.right = scrollX + viewW;
    camera.top = -scrollY;
    camera.bottom = -(scrollY + viewH);
    camera.updateProjectionMatrix();
    const transform = `translate3d(${scrollX}px, ${scrollY}px, 0)`;
    underCanvas.style.transform = transform;
    overCanvas.style.transform = transform;
  }

  function setScroll(nextScrollLeft: number, nextScrollTop: number) {
    const clamped = clampScroll(nextScrollLeft, nextScrollTop);
    scrollX = clamped.x;
    scrollY = clamped.y;
    updateCameraAndCanvases();
    if (underRenderer && auras.length > 0) {
      underRenderer.render(underScene, camera);
    }
    overRenderer.render(overScene, camera);
  }

  function resize() {
    viewW = stageEl.clientWidth || 1;
    viewH = stageEl.clientHeight || 1;
    const clamped = clampScroll(
      stageEl.scrollLeft || 0,
      stageEl.scrollTop || 0,
    );
    scrollX = clamped.x;
    scrollY = clamped.y;
    // Pass `true` so Three.js keeps CSS layout size equal to viewW × viewH on HiDPI screens.
    overRenderer.setSize(viewW, viewH, true);
    applyCanvasCssSize(overCanvas);
    underRenderer?.setSize(viewW, viewH, true);
    applyCanvasCssSize(underCanvas);
    updateCameraAndCanvases();
  }

  function syncActiveAuras() {
    while (auras.length) {
      const a = auras.pop()!;
      underScene.remove(a.mesh);
      a.mesh.geometry.dispose();
      a.mat.dispose();
    }
    const activeNodes = [
      ...stageEl.querySelectorAll<HTMLElement>('li[data-active-agent="true"]'),
    ].filter((li) => !li.closest(".m-kanban-list[hidden]"));

    if (activeNodes.length === 0) {
      underRenderer?.clear?.();
      return;
    }

    const ur = ensureUnderRenderer();
    if (!ur) return;

    const sr = stageEl.getBoundingClientRect();
    const sLeft = stageEl.scrollLeft || 0;
    const sTop = stageEl.scrollTop || 0;
    const accent = resolveToneColor(THREE, stageEl, "accent", colorSampler);
    const strength = isDark() ? 0.2 : 0.12;
    activeNodes.forEach((li, idx) => {
      const r = li.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cx = r.left - sr.left + sLeft + r.width / 2;
      const cy = r.top - sr.top + sTop + r.height / 2;
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: accent.clone() },
          uTime: { value: idx * 1.3 },
          uStrength: { value: strength },
        },
        vertexShader: QUAD_VERT,
        fragmentShader: AURA_FRAG,
      });
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(r.width + 52, r.height + 48),
        mat,
      );
      mesh.position.set(cx, -cy, 0);
      underScene.add(mesh);
      auras.push({ mesh, mat });
    });
  }

  function spawnRipple(spec: KanbanFxRippleSpec): KanbanFxEffect {
    const color = resolveToneColor(THREE, stageEl, spec.tone, colorSampler);
    const rings: { mesh: any; mat: any; delay: number }[] = [];
    const count = spec.doubleRing ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uColor: { value: color.clone() },
          uProgress: { value: 0 },
          uOpacity: { value: 0.72 },
        },
        vertexShader: QUAD_VERT,
        fragmentShader: RIPPLE_FRAG,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(116, 116), mat);
      mesh.position.set(spec.x, -spec.y, 0);
      overScene.add(mesh);
      rings.push({ mesh, mat, delay: i * 0.14 });
    }

    let age = 0;
    const duration = 0.56;
    return {
      step(dt) {
        age += dt;
        let allDone = true;
        for (const r of rings) {
          const local = age - r.delay;
          if (local < 0) {
            allDone = false;
            continue;
          }
          const p = Math.min(1, local / duration);
          r.mat.uniforms.uProgress.value = 1 - Math.pow(1 - p, 3);
          if (p < 1) allDone = false;
        }
        return allDone;
      },
      dispose() {
        for (const r of rings) {
          overScene.remove(r.mesh);
          r.mesh.geometry.dispose();
          r.mat.dispose();
        }
      },
    };
  }

  function spawnRibbon(spec: KanbanFxRibbonSpec): KanbanFxEffect {
    const color = resolveToneColor(THREE, stageEl, spec.tone, colorSampler);
    const dist = Math.hypot(spec.to.x - spec.from.x, spec.to.y - spec.from.y);
    const lift = Math.min(110, Math.max(36, dist * 0.22)) + spec.arcLiftOffset;
    const midX = (spec.from.x + spec.to.x) * 0.5;
    const midY = Math.min(spec.from.y, spec.to.y) - lift;

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(spec.from.x, -spec.from.y, 0),
      new THREE.Vector3(midX, -midY, 0),
      new THREE.Vector3(spec.to.x, -spec.to.y, 0),
    );
    const expressive = spec.preset === "expressive";
    const geo = buildRibbonGeometry(THREE, curve, 40, expressive ? 10.5 : 6.5);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: isDark() ? THREE.AdditiveBlending : THREE.NormalBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: color.clone() },
        uHead: { value: 0 },
        uTailLen: { value: expressive ? 0.5 : 0.36 },
        uOpacity: { value: expressive ? 0.92 : 0.72 },
      },
      vertexShader: QUAD_VERT,
      fragmentShader: RIBBON_FRAG,
    });
    const mesh = new THREE.Mesh(geo, mat);
    overScene.add(mesh);

    let age = 0;
    const duration = expressive ? 0.54 : 0.46;
    let landingRipple: KanbanFxEffect | null = null;
    let ribbonRemoved = false;

    return {
      step(dt) {
        age += dt;
        const u = age / duration;
        if (!ribbonRemoved) {
          const tail = mat.uniforms.uTailLen.value;
          mat.uniforms.uHead.value = u * (1 + tail);
          if (u >= 0.9 && !landingRipple) {
            landingRipple = spawnRipple({
              x: spec.to.x,
              y: spec.to.y,
              tone: spec.tone,
              doubleRing: spec.tone === "danger",
            });
          }
          if (u >= 1.15) {
            overScene.remove(mesh);
            geo.dispose();
            mat.dispose();
            ribbonRemoved = true;
          }
        }
        const rippleDone = landingRipple ? landingRipple.step(dt) : false;
        if (rippleDone && landingRipple) {
          landingRipple.dispose();
          landingRipple = null;
        }
        return ribbonRemoved && !landingRipple;
      },
      dispose() {
        if (!ribbonRemoved) {
          overScene.remove(mesh);
          geo.dispose();
          mat.dispose();
          ribbonRemoved = true;
        }
        if (landingRipple) {
          landingRipple.dispose();
          landingRipple = null;
        }
      },
    };
  }

  function clear() {
    while (auras.length) {
      const a = auras.pop()!;
      underScene.remove(a.mesh);
      a.mesh.geometry.dispose();
      a.mat.dispose();
    }
    underRenderer?.clear?.();
    overRenderer.clear?.();
  }

  resize();

  return {
    spawnRibbon,
    spawnRipple,
    syncActiveAuras,
    hasActiveAuras: () => auras.length > 0,
    setScroll,
    resize,
    clear,
    render(dt) {
      if (underRenderer && auras.length > 0) {
        for (const a of auras) a.mat.uniforms.uTime.value += dt;
        underRenderer.render(underScene, camera);
      }
      overRenderer.render(overScene, camera);
    },
    dispose() {
      clear();
      underRenderer?.dispose?.();
      overRenderer.dispose();
    },
  };
}
