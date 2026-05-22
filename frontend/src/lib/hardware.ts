/** WebGL + FPS benchmark for 3D vs 2D mode selection. */

export type PerfTier = "high" | "medium" | "low";

export type HardwareResult = {
  webglSupported: boolean;
  perf: PerfTier;
  fps: number | null;
  gpuRenderer: string | null;
};

function detectWebGLTier(): { supported: boolean; perf: PerfTier; renderer: string | null } {
  if (typeof window === "undefined") {
    return { supported: false, perf: "low", renderer: null };
  }
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return { supported: false, perf: "low", renderer: null };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer =
      ext != null
        ? (gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) as string)
        : (gl.getParameter(gl.RENDERER) as string);
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    let perf: PerfTier = "high";
    if (maxTex < 2048) perf = "low";
    else if (maxTex < 4096) perf = "medium";
    return { supported: true, perf, renderer };
  } catch {
    return { supported: false, perf: "low", renderer: null };
  }
}

/** ~1s FPS sample; returns average FPS. */
export function runFpsBenchmark(durationMs = 1000): Promise<number> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(0);
      return;
    }
    const frames: number[] = [];
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      frames.push(1000 / Math.max(now - last, 1));
      last = now;
      if (now - start < durationMs) {
        raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(raf);
        const avg = frames.length ? frames.reduce((a, b) => a + b, 0) / frames.length : 0;
        resolve(Math.round(avg));
      }
    };

    const start = performance.now();
    raf = requestAnimationFrame(tick);
  });
}

export async function assessHardware(): Promise<HardwareResult> {
  const { supported, perf: glPerf, renderer } = detectWebGLTier();
  if (!supported) {
    return { webglSupported: false, perf: "low", fps: null, gpuRenderer: renderer };
  }

  const fps = await runFpsBenchmark(900);
  let perf: PerfTier = glPerf;
  if (fps < 24) perf = "low";
  else if (fps < 45 && perf === "high") perf = "medium";
  else if (fps >= 55 && perf === "medium") perf = "high";

  return { webglSupported: true, perf, fps, gpuRenderer: renderer };
}
