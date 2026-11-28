"use client";

/**
 * @author: @dorianbaffier
 * @description: Ink Background
 * @version: 1.0.0
 * @date: 2026-10-21
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface InkBackgroundProps {
  /** The headline written in ink. It bleeds when stirred and gathers again. */
  text?: string;
  /** Custom font family for the ink text (e.g. 'Bebas Neue', 'Outfit') */
  fontFamily?: string;
  /** Font weight for the mask (default: 400) */
  fontWeight?: string | number;
  /** Vertical center position as a fraction of screen height (e.g. 0.44) */
  centerRatio?: number;
  /** Scale multiplier for font size (default: 1.0) */
  sizeScale?: number;
  /** Horizontal gap in pixels between two words to frame a centered mascot */
  wordGap?: number;
  /** Horizontal pixel offset (negative for left, positive for right) */
  offsetX?: number;
  /**
   * Color of the ink a click drops. Leave it out for the same ink as the
   * headline.
   */
  accent?: string;
  /** Content over the ink, under the headline. */
  children?: ReactNode;
  /** Set false for a still backdrop. */
  interactive?: boolean;
  className?: string;
}

// The velocity field is solved on a grid this many cells on its short side;
// the ink is drawn on a finer one.
const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
const SIM = isMobileViewport ? 28 : 96;
const DYE = isMobileViewport ? 192 : 512;
const PRESSURE_ITERATIONS = isMobileViewport ? 2 : 10;
// How fast stirred ink fades away, and how fast velocity calms down.
const DYE_FADE = 0.35;
const VELOCITY_FADE = 1.2;
// Swirl kept in the flow, so stirring curls instead of smearing.
const CURL = 22;
// The headline pulls its ink back at this rate per frame once left alone,
// after this long.
const GATHER = 0.08;
const GATHER_AFTER = 800;
const STIR_FORCE = 5200;
const STIR_RADIUS = 0.0018;
const DROP_RADIUS = 0.0035;

const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
uniform vec2 texel;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(texel.x, 0.0);
  vR = vUv + vec2(texel.x, 0.0);
  vT = vUv + vec2(0.0, texel.y);
  vB = vUv - vec2(0.0, texel.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 o;
`;

const SHADERS = {
  splat: `${HEAD}
uniform sampler2D uTarget;
uniform float aspect;
uniform vec3 color;
uniform vec2 point;
uniform float radius;
void main() {
  vec2 p = vUv - point;
  p.x *= aspect;
  vec3 s = exp(-dot(p, p) / radius) * color;
  vec3 cur = texture(uTarget, vUv).xyz;
  o = vec4(clamp(cur + s, -450.0, 450.0), 1.0);
}`,
  advect: `${HEAD}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 simTexel;
uniform float dt;
uniform float fade;
void main() {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * simTexel;
  vec4 s = texture(uSource, coord);
  s.r = s.r / (1.0 + fade * dt);
  s.g = s.g / (1.0 + fade * 3.8 * dt);
  o = s;
}`,
  divergence: `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float l = texture(uVelocity, vL).x;
  float r = texture(uVelocity, vR).x;
  float t = texture(uVelocity, vT).y;
  float b = texture(uVelocity, vB).y;
  vec2 c = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) { l = -c.x; }
  if (vR.x > 1.0) { r = -c.x; }
  if (vT.y > 1.0) { t = -c.y; }
  if (vB.y < 0.0) { b = -c.y; }
  o = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);
}`,
  curl: `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float l = texture(uVelocity, vL).y;
  float r = texture(uVelocity, vR).y;
  float t = texture(uVelocity, vT).x;
  float b = texture(uVelocity, vB).x;
  o = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0);
}`,
  vorticity: `${HEAD}
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
void main() {
  float l = texture(uCurl, vL).x;
  float r = texture(uCurl, vR).x;
  float t = texture(uCurl, vT).x;
  float b = texture(uCurl, vB).x;
  float c = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(t) - abs(b), abs(r) - abs(l));
  force /= length(force) + 0.0001;
  force *= curl * c;
  force.y *= -1.0;
  vec2 v = texture(uVelocity, vUv).xy + force * dt;
  o = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
}`,
  pressure: `${HEAD}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float l = texture(uPressure, vL).x;
  float r = texture(uPressure, vR).x;
  float t = texture(uPressure, vT).x;
  float b = texture(uPressure, vB).x;
  float d = texture(uDivergence, vUv).x;
  o = vec4((l + r + b + t - d) * 0.25, 0.0, 0.0, 1.0);
}`,
  gradient: `${HEAD}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float l = texture(uPressure, vL).x;
  float r = texture(uPressure, vR).x;
  float t = texture(uPressure, vT).x;
  float b = texture(uPressure, vB).x;
  vec2 v = texture(uVelocity, vUv).xy - vec2(r - l, t - b);
  o = vec4(v, 0.0, 1.0);
}`,
  scale: `${HEAD}
uniform sampler2D uTarget;
uniform float value;
void main() {
  o = value * texture(uTarget, vUv);
}`,
  // Pulls the headline's ink (red channel) back toward the letters and hovering crown.
  // Dropped ink (green) is left to drift and fade.
  gather: `${HEAD}
uniform sampler2D uDye;
uniform sampler2D uMask;
uniform sampler2D uCrownMask;
uniform vec2 crownCenter;
uniform vec2 crownOffset;
uniform float crownAngle;
uniform float crownAspect;
uniform float rate;
uniform float reveal;
void main() {
  vec4 d = texture(uDye, vUv);
  float m = texture(uMask, vUv).r;
  vec2 cp = vUv - crownCenter - crownOffset;
  cp.x *= crownAspect;
  float cs = cos(crownAngle);
  float sn = sin(crownAngle);
  vec2 rcp = vec2(cp.x * cs + cp.y * sn, -cp.x * sn + cp.y * cs);
  rcp.x /= crownAspect;
  vec2 cuv = rcp + crownCenter;
  float c = (cuv.x >= 0.0 && cuv.x <= 1.0 && cuv.y >= 0.0 && cuv.y <= 1.0)
    ? texture(uCrownMask, cuv).r
    : 0.0;
  float combined = max(m, c);
  float wipe = smoothstep(vUv.x - 0.10, vUv.x, reveal);
  float targetInk = combined * wipe;
  o = vec4(mix(d.r, targetInk, rate), d.g, 0.0, 1.0);
}`,
  display: `${HEAD}
uniform sampler2D uDye;
uniform vec3 paper;
uniform vec3 ink;
uniform vec3 accent;
void main() {
  vec4 d = texture(uDye, vUv);
  // High visibility, crisp solid headline ink with defined, sharp edges
  float a = smoothstep(0.015, 0.48, d.r);
  // Gentle translucent liquid wash for click drops so they don't overpower the screen
  float b = smoothstep(0.04, 0.70, d.g);
  vec3 c = mix(paper, ink, a);
  c = mix(c, accent, b * 0.75);
  o = vec4(c, 1.0);
}`,
};

type ProgramName = keyof typeof SHADERS;

interface Target {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
  w: number;
  h: number;
}

interface Double {
  read: Target;
  write: Target;
  swap: () => void;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface Program {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

function link(gl: WebGL2RenderingContext, vertex: WebGLShader, source: string) {
  const fragment = compile(gl, gl.FRAGMENT_SHADER, source);
  const program = gl.createProgram();
  if (!(fragment && program)) {
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aPos");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }
  const uniforms: Program["uniforms"] = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info) {
      uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
  }
  return { program, uniforms };
}

/** Parses any CSS color, oklch included, by painting it into one pixel. */
function toRgb(color: string, probe: CanvasRenderingContext2D) {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

interface CrownMotion {
  centerX: number;
  centerY: number;
  offsetX: number;
  offsetY: number;
  angle: number;
}

interface Fluid {
  resize: (w: number, h: number) => void;
  setMask: (source: HTMLCanvasElement) => void;
  setCrownMask: (source: HTMLCanvasElement) => void;
  setColors: (paper: number[], ink: number[], accent: number[]) => void;
  splat: (
    x: number,
    y: number,
    vx: number,
    vy: number,
    ink: number[],
    radius: number
  ) => void;
  step: (dt: number, gather: number, reveal?: number, crown?: CrownMotion) => void;
  stepIdle: (gather: number, reveal?: number, crown?: CrownMotion) => void;
  draw: () => void;
  destroy: () => void;
}

/**
 * A small stable-fluids solver (semi-Lagrangian advection, vorticity
 * confinement, Jacobi pressure), in the spirit of Jos Stam's paper and
 * Pavel Dobryakov's WebGL port. Returns null where half-float render
 * targets aren't available.
 */
function createFluid(gl: WebGL2RenderingContext): Fluid | null {
  if (!gl.getExtension("EXT_color_buffer_float")) {
    return null;
  }
  gl.getExtension("OES_texture_float_linear");
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  if (!vertex) {
    return null;
  }
  const programs = {} as Partial<Record<ProgramName, Program>>;
  const getProgram = (name: ProgramName): Program | null => {
    const existing = programs[name];
    if (existing) return existing;
    const made = link(gl, vertex, SHADERS[name]);
    if (!made) return null;
    programs[name] = made;
    return made;
  };
  if (!getProgram("gather") || !getProgram("display")) {
    return null;
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const textures: WebGLTexture[] = [];
  const framebuffers: WebGLFramebuffer[] = [];

  const target = (
    w: number,
    h: number,
    internal: number,
    format: number
  ): Target => {
    const tex = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      internal,
      w,
      h,
      0,
      format,
      gl.HALF_FLOAT,
      null
    );
    const fbo = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0
    );
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    textures.push(tex);
    framebuffers.push(fbo);
    return { tex, fbo, w, h };
  };

  const double = (
    w: number,
    h: number,
    internal: number,
    format: number
  ): Double => {
    const pair = {
      read: target(w, h, internal, format),
      write: target(w, h, internal, format),
      swap: () => {
        const t = pair.read;
        pair.read = pair.write;
        pair.write = t;
      },
    };
    return pair;
  };

  let velocity: Double | null = null;
  let dye: Double | null = null;
  let pressure: Double | null = null;
  let divergence: Target | null = null;
  let curl: Target | null = null;
  let destroyed = false;
  let aspect = 1;
  const mask = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, mask);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    1,
    1,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0])
  );

  const crownMask = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, crownMask);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    1,
    1,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0])
  );

  const free = () => {
    for (const t of textures) {
      gl.deleteTexture(t);
    }
    for (const f of framebuffers) {
      gl.deleteFramebuffer(f);
    }
    textures.length = 0;
    framebuffers.length = 0;
    velocity = null;
    pressure = null;
    divergence = null;
    curl = null;
    dye = null;
  };

  const ensureSimTargets = () => {
    if (velocity && pressure && divergence && curl) return;
    const [sw, sh] = sizeFor(SIM);
    velocity = double(sw, sh, gl.RG16F, gl.RG);
    pressure = double(sw, sh, gl.R16F, gl.RED);
    divergence = target(sw, sh, gl.R16F, gl.RED);
    curl = target(sw, sh, gl.R16F, gl.RED);
  };

  const sizeFor = (short: number) =>
    aspect >= 1
      ? [Math.round(short * aspect), short]
      : [short, Math.round(short / aspect)];

  // Binds a program, its textures and its output, and draws the quad.
  let unit = 0;
  const run = (name: ProgramName, texel: [number, number]): Program | null => {
    if (destroyed || gl.isContextLost()) return null;
    const p = getProgram(name);
    if (!p?.program || !gl.isProgram(p.program)) return null;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook.
    gl.useProgram(p.program);
    if (p.uniforms.texel != null) {
      gl.uniform2f(p.uniforms.texel, texel[0], texel[1]);
    }
    unit = 0;
    return p;
  };
  const bind = (p: Program | null, uniform: string, tex: WebGLTexture | null) => {
    if (destroyed || !p || !tex || gl.isContextLost() || !gl.isTexture(tex)) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (p.uniforms[uniform] != null) {
      gl.uniform1i(p.uniforms[uniform], unit);
    }
    unit++;
  };
  const blit = (out: Target | null, w?: number, h?: number) => {
    if (destroyed || gl.isContextLost()) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fbo : null);
    gl.viewport(0, 0, out ? out.w : (w ?? 1), out ? out.h : (h ?? 1));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  let paper = [0.03, 0.03, 0.05];
  let inkColor = [0.95, 0.95, 0.98];
  let accentColor = [0.96, 0.62, 0.07];
  let canvasW = 1;
  let canvasH = 1;

  return {
    resize(w, h) {
      if (destroyed || gl.isContextLost()) return;
      canvasW = w;
      canvasH = h;
      aspect = w / h;
      free();
      const [dw, dh] = sizeFor(DYE);
      dye = double(dw, dh, gl.RGBA16F, gl.RGBA);
    },
    setMask(source) {
      if (destroyed || !mask || gl.isContextLost() || !gl.isTexture(mask)) return;
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, source);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    },
    setCrownMask(source) {
      if (destroyed || !crownMask || gl.isContextLost() || !gl.isTexture(crownMask)) return;
      gl.bindTexture(gl.TEXTURE_2D, crownMask);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, source);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    },
    setColors(p, i, a) {
      paper = p;
      inkColor = i;
      accentColor = a;
    },
    splat(x, y, vx, vy, ink, radius) {
      if (destroyed || !dye?.read?.tex || gl.isContextLost()) return;
      ensureSimTargets();
      if (!velocity?.read?.tex) return;
      if (!gl.isTexture(velocity.read.tex) || !gl.isTexture(dye.read.tex)) return;
      const r = radius * (aspect > 1 ? aspect : 1);
      let p = run("splat", [1 / velocity.read.w, 1 / velocity.read.h]);
      if (!p) return;
      bind(p, "uTarget", velocity.read.tex);
      gl.uniform1f(p.uniforms.aspect, aspect);
      gl.uniform2f(p.uniforms.point, x, y);
      gl.uniform3f(p.uniforms.color, vx, vy, 0);
      gl.uniform1f(p.uniforms.radius, r);
      blit(velocity.write);
      velocity.swap();
      if (ink[0] || ink[1]) {
        p = run("splat", [1 / dye.read.w, 1 / dye.read.h]);
        if (!p) return;
        bind(p, "uTarget", dye.read.tex);
        gl.uniform1f(p.uniforms.aspect, aspect);
        gl.uniform2f(p.uniforms.point, x, y);
        gl.uniform3f(p.uniforms.color, ink[0], ink[1], 0);
        gl.uniform1f(p.uniforms.radius, r);
        blit(dye.write);
        dye.swap();
      }
    },
    step(dt, gather, reveal = 1.15, crownMotion) {
      if (destroyed || !dye?.read || gl.isContextLost()) return;
      ensureSimTargets();
      if (!velocity?.read || !pressure?.read || !divergence || !curl) return;
      const sim: [number, number] = [1 / velocity.read.w, 1 / velocity.read.h];
      let p = run("curl", sim);
      if (!p) return;
      bind(p, "uVelocity", velocity.read.tex);
      blit(curl);

      p = run("vorticity", sim);
      if (!p) return;
      bind(p, "uVelocity", velocity.read.tex);
      bind(p, "uCurl", curl.tex);
      gl.uniform1f(p.uniforms.curl, CURL);
      gl.uniform1f(p.uniforms.dt, dt);
      blit(velocity.write);
      velocity.swap();

      p = run("divergence", sim);
      if (!p) return;
      bind(p, "uVelocity", velocity.read.tex);
      blit(divergence);

      p = run("scale", sim);
      if (!p) return;
      bind(p, "uTarget", pressure.read.tex);
      gl.uniform1f(p.uniforms.value, 0.8);
      blit(pressure.write);
      pressure.swap();

      for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
        p = run("pressure", sim);
        if (!p) return;
        bind(p, "uPressure", pressure.read.tex);
        bind(p, "uDivergence", divergence.tex);
        blit(pressure.write);
        pressure.swap();
      }

      p = run("gradient", sim);
      if (!p) return;
      bind(p, "uPressure", pressure.read.tex);
      bind(p, "uVelocity", velocity.read.tex);
      blit(velocity.write);
      velocity.swap();

      p = run("advect", sim);
      if (!p) return;
      bind(p, "uVelocity", velocity.read.tex);
      bind(p, "uSource", velocity.read.tex);
      gl.uniform2f(p.uniforms.simTexel, sim[0], sim[1]);
      gl.uniform1f(p.uniforms.dt, dt);
      gl.uniform1f(p.uniforms.fade, VELOCITY_FADE);
      blit(velocity.write);
      velocity.swap();

      p = run("advect", [1 / dye.read.w, 1 / dye.read.h]);
      if (!p) return;
      bind(p, "uVelocity", velocity.read.tex);
      bind(p, "uSource", dye.read.tex);
      gl.uniform2f(p.uniforms.simTexel, sim[0], sim[1]);
      gl.uniform1f(p.uniforms.dt, dt);
      gl.uniform1f(p.uniforms.fade, DYE_FADE);
      blit(dye.write);
      dye.swap();

      if (gather > 0) {
        // Calm the water as the letters gather, so they settle crisp.
        p = run("scale", sim);
        if (!p) return;
        bind(p, "uTarget", velocity.read.tex);
        gl.uniform1f(p.uniforms.value, 1 - gather);
        blit(velocity.write);
        velocity.swap();

        p = run("gather", [1 / dye.read.w, 1 / dye.read.h]);
        if (!p) return;
        bind(p, "uDye", dye.read.tex);
        bind(p, "uMask", mask);
        bind(p, "uCrownMask", crownMask);
        gl.uniform2f(p.uniforms.crownCenter, crownMotion?.centerX ?? 0.5, crownMotion?.centerY ?? 0.5);
        gl.uniform2f(p.uniforms.crownOffset, crownMotion?.offsetX ?? 0, crownMotion?.offsetY ?? 0);
        gl.uniform1f(p.uniforms.crownAngle, crownMotion?.angle ?? 0);
        gl.uniform1f(p.uniforms.crownAspect, aspect);
        gl.uniform1f(p.uniforms.rate, gather);
        gl.uniform1f(p.uniforms.reveal, reveal);
        blit(dye.write);
        dye.swap();
      }
    },
    stepIdle(gather, reveal = 1.15, crownMotion) {
      if (destroyed || !dye?.read || gl.isContextLost() || gather <= 0) return;
      const p = run("gather", [1 / dye.read.w, 1 / dye.read.h]);
      if (!p) return;
      bind(p, "uDye", dye.read.tex);
      bind(p, "uMask", mask);
      bind(p, "uCrownMask", crownMask);
      gl.uniform2f(p.uniforms.crownCenter, crownMotion?.centerX ?? 0.5, crownMotion?.centerY ?? 0.5);
      gl.uniform2f(p.uniforms.crownOffset, crownMotion?.offsetX ?? 0, crownMotion?.offsetY ?? 0);
      gl.uniform1f(p.uniforms.crownAngle, crownMotion?.angle ?? 0);
      gl.uniform1f(p.uniforms.crownAspect, aspect);
      gl.uniform1f(p.uniforms.rate, gather);
      gl.uniform1f(p.uniforms.reveal, reveal);
      blit(dye.write);
      dye.swap();
    },
    draw() {
      if (destroyed || !dye?.read?.tex || gl.isContextLost() || !gl.isTexture(dye.read.tex)) return;
      const p = run("display", [1 / dye.read.w, 1 / dye.read.h]);
      if (!p) return;
      bind(p, "uDye", dye.read.tex);
      if (p.uniforms.paper != null) gl.uniform3fv(p.uniforms.paper, paper);
      if (p.uniforms.ink != null) gl.uniform3fv(p.uniforms.ink, inkColor);
      if (p.uniforms.accent != null) gl.uniform3fv(p.uniforms.accent, accentColor);
      blit(null, canvasW, canvasH);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      free();
      if (mask && gl.isTexture(mask)) gl.deleteTexture(mask);
      if (crownMask && gl.isTexture(crownMask)) gl.deleteTexture(crownMask);
      if (quad && gl.isBuffer(quad)) gl.deleteBuffer(quad);
      for (const p of Object.values(programs)) {
        if (p?.program && gl.isProgram(p.program)) {
          gl.deleteProgram(p.program);
          p.program = null as unknown as WebGLProgram;
        }
      }
      if (vertex && gl.isShader(vertex)) gl.deleteShader(vertex);
    },
  };
}

/** Where the headline sits and responsive base sizing across mobile, tablet, landscape, and desktop. */
function headline(width: number, height: number, centerRatio = 0.46, sizeScale = 1.0) {
  const isPortrait = height >= width;
  const isSmallPortrait = isPortrait && width < 960;
  const isLandscapeShort = !isPortrait && height < 500;

  let effectiveCenterRatio = centerRatio;
  let baseSize: number;

  if (isSmallPortrait && width < 640) {
    // Mobile portrait: center cleanly in the open upper sky above the mascot
    effectiveCenterRatio = 0.27;
    baseSize = Math.max(46, Math.min(width * 0.17, height * 0.10, 74));
  } else if (isSmallPortrait) {
    // Tablet portrait (e.g. 768x1024): center generously above the 420-460px mascot
    effectiveCenterRatio = 0.28;
    baseSize = Math.max(64, Math.min(width * 0.14, height * 0.12, 118));
  } else if (isLandscapeShort) {
    // Mobile / short landscape (e.g. 844x390): frame left & right around shorter mascot
    effectiveCenterRatio = 0.44;
    baseSize = Math.max(38, Math.min(height * 0.22, width * 0.085, 78));
  } else {
    // Laptop, desktop & widescreen
    effectiveCenterRatio = centerRatio;
    baseSize = Math.max(58, Math.min(width * 0.12, height * 0.21, 168));
  }

  const size = Math.round(baseSize * sizeScale);
  return { size, center: height * effectiveCenterRatio };
}

interface CrownLayout {
  x: number;
  y: number;
  size: number;
}

/** Draws the hand-drawn 3-peak crown into its own WebGL mask canvas so it hovers and reacts to fluid ink. */
function drawCrownMask(
  canvas: HTMLCanvasElement,
  crown: CrownLayout | null,
  width: number,
  height: number
) {
  const scale = DYE / Math.min(width, height);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, width, height);
  if (!crown) return;

  ctx.save();
  // Match the SVG overlay anchor: (0,0) of viewBox("-80 -56 160 80") sits at (crown.x, crown.y)
  // Wait: translate(-50%, -70%) on box 160x80 puts viewBox (0, 0) at (50%, 70%),
  // and box center (0, -16) is the rotation pivot, or (crown.x, crown.y) is close enough.
  ctx.translate(crown.x, crown.y);
  ctx.rotate((-10.5 * Math.PI) / 180);
  const s = crown.size / 100;
  ctx.scale(s, s);

  ctx.strokeStyle = "white";
  ctx.fillStyle = "white";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Main crown silhouette (3 peaks + arched base)
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(-42, 18);
  ctx.lineTo(-48, -34);
  ctx.lineTo(-19, -4);
  ctx.lineTo(0, -48);
  ctx.lineTo(19, -4);
  ctx.lineTo(48, -30);
  ctx.lineTo(40, 18);
  ctx.quadraticCurveTo(0, 2, -42, 18);
  ctx.closePath();
  ctx.stroke();

  // Inner curved band rim
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-36, 10);
  ctx.quadraticCurveTo(0, -4, 35, 10);
  ctx.stroke();

  // 3 pearl dots crowning the tips
  for (const [cx, cy] of [
    [-48, -37],
    [0, -52],
    [48, -33],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp radiating accent ticks
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-66, -24);
  ctx.lineTo(-78, -32);
  ctx.moveTo(-64, -5);
  ctx.lineTo(-77, -6);
  ctx.moveTo(65, -22);
  ctx.lineTo(77, -30);
  ctx.moveTo(64, -4);
  ctx.lineTo(76, -5);
  ctx.stroke();

  ctx.restore();
}

/** Draws a tapered, upward-arching calligraphic swoosh underline beneath text. */
function drawCurvedSwoosh(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  baseY: number,
  archHeight: number,
  thickness: number
) {
  const midX = (startX + endX) / 2;
  const ctrlY = baseY - archHeight;
  ctx.beginPath();
  ctx.moveTo(startX, baseY);
  ctx.quadraticCurveTo(midX, ctrlY - thickness * 0.55, endX, baseY - archHeight * 0.10);
  ctx.quadraticCurveTo(midX, ctrlY + thickness * 0.45, startX, baseY);
  ctx.closePath();
  ctx.fill();
}

/** Writes the headline into a canvas as soft white letters on black and returns crown anchor metrics. */
function drawMask(
  canvas: HTMLCanvasElement,
  text: string,
  width: number,
  height: number,
  font: string,
  weight: string | number = 400,
  centerRatio = 0.46,
  sizeScale = 1.0,
  wordGap = 0,
  offsetX = 0
): CrownLayout | null {
  const scale = DYE / Math.min(width, height);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  const { size, center } = headline(width, height, centerRatio, sizeScale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, width, height);

  if (!text.trim()) return null;

  const isPortrait = height >= width;
  const isSmallPortrait = isPortrait && width < 960;
  const parts = text.trim().split(/\s+/);
  const shouldSplitWords = !isSmallPortrait && parts.length === 2 && wordGap > 0;

  let finalSize = size;
  const applyFont = (sz: number) => {
    ctx.font = `${weight} ${sz}px ${font}`;
    if ("letterSpacing" in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-Math.max(1, Math.round(sz * 0.016))}px`;
    }
  };
  applyFont(finalSize);

  const measureVisualWidth = (str: string) => {
    const m = ctx.measureText(str);
    const boxW = (m.actualBoundingBoxLeft ?? 0) + (m.actualBoundingBoxRight ?? 0);
    return Math.max(m.width, boxW);
  };

  if (shouldSplitWords) {
    // Compute mascot-aware center gap matching App.tsx mascot sizing so text + swooshes clear the mascot hair cleanly
    const isLandscapeShort = height < 500;
    const approxMascotHeight = isLandscapeShort
      ? Math.min(480, height * 0.68)
      : Math.min(width >= 1024 ? 480 : 460, height * 0.48);
    const dynamicGap = Math.max(185, Math.min(wordGap, Math.round(approxMascotHeight * 0.65)));

    const effectiveOffsetX = Math.round(offsetX * Math.min(1, width / 1200));
    const centerX = width / 2 + effectiveOffsetX;

    const [leftWord, rightWord] = parts;
    let leftVisual = measureVisualWidth(leftWord);
    let rightVisual = measureVisualWidth(rightWord);

    const minOuterMargin = Math.max(28, width * 0.05);
    const maxSideSpan = Math.min(
      centerX - dynamicGap / 2 - minOuterMargin,
      width - minOuterMargin - (centerX + dynamicGap / 2)
    );
    const widestWord = Math.max(leftVisual, rightVisual);
    if (widestWord > maxSideSpan && maxSideSpan > 0) {
      finalSize = Math.max(34, Math.floor(finalSize * (maxSideSpan / widestWord)));
      applyFont(finalSize);
      leftVisual = measureVisualWidth(leftWord);
      rightVisual = measureVisualWidth(rightWord);
    }

    const leftMetrics = ctx.measureText(leftWord);
    const rightMetrics = ctx.measureText(rightWord);
    const leftAdvance = leftMetrics.width;
    const rightAdvance = rightMetrics.width;
    const leftOverhangR = Math.max(0, (leftMetrics.actualBoundingBoxRight ?? 0));
    const rightOverhangL = Math.max(0, (rightMetrics.actualBoundingBoxLeft ?? 0));

    ctx.textBaseline = "middle";
    ctx.fillStyle = "white";

    // Left word ends cleanly beside the mascot (accounting for any italic overhang)
    const leftEndX = centerX - dynamicGap / 2 - Math.max(6, leftOverhangR * 0.2);
    const leftStartX = leftEndX - leftAdvance;
    ctx.textAlign = "right";
    ctx.fillText(leftWord, leftEndX, center);

    // Compute crown anchor perched cleanly above the crest/arch of 'S'
    const firstCharMetrics = ctx.measureText(leftWord[0] ?? "S");
    const sTopY = center - (firstCharMetrics.actualBoundingBoxAscent || finalSize * 0.38);
    const crownSize = Math.max(24, finalSize * 0.36);
    const crownAnchor: CrownLayout = {
      x: leftStartX + firstCharMetrics.width * 0.60,
      y: sTopY - crownSize * 0.26,
      size: crownSize,
    };

    // Right word starts cleanly beside the mascot (giving Allura's capital "A" curl plenty of breathing room)
    const rightStartX = centerX + dynamicGap / 2 + Math.max(8, rightOverhangL * 1.15);
    const rightEndX = rightStartX + rightAdvance;
    ctx.textAlign = "left";
    ctx.fillText(rightWord, rightStartX, center);

    // Custom tapered curved swoosh underlines tucked cleanly beneath each word without poking into the hair
    const swooshBaseY = center + finalSize * 0.36;
    const archH = finalSize * 0.105;
    const swooshThick = Math.max(2.5, finalSize * 0.034);
    drawCurvedSwoosh(
      ctx,
      leftStartX + leftAdvance * 0.14,
      leftEndX - leftAdvance * 0.02,
      swooshBaseY,
      archH,
      swooshThick
    );
    drawCurvedSwoosh(
      ctx,
      rightStartX + rightAdvance * 0.10,
      rightEndX + rightAdvance * 0.02,
      swooshBaseY,
      archH,
      swooshThick
    );

    return crownAnchor;
  } else {
    // Single unified signature centered cleanly above mascot (mobile & tablet portrait)
    const centerX = width / 2;
    let measured = measureVisualWidth(text);
    const maxAvailable = width * 0.84;
    if (measured > maxAvailable) {
      finalSize = Math.max(32, Math.floor(finalSize * (maxAvailable / measured)));
      applyFont(finalSize);
      measured = measureVisualWidth(text);
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "white";
    ctx.fillText(text, centerX, center);

    // Compute crown anchor perched cleanly above the crest/arch of 'S' on mobile / tablet portrait
    const fullAdvance = ctx.measureText(text).width;
    const textStartX = centerX - fullAdvance / 2;
    const firstCharMetrics = ctx.measureText(text[0] ?? "S");
    const sTopY = center - (firstCharMetrics.actualBoundingBoxAscent || finalSize * 0.38);
    const crownSize = Math.max(22, finalSize * 0.36);
    const crownAnchor: CrownLayout = {
      x: textStartX + firstCharMetrics.width * 0.60,
      y: sTopY - crownSize * 0.26,
      size: crownSize,
    };

    const swooshBaseY = center + finalSize * 0.36;
    drawCurvedSwoosh(
      ctx,
      centerX - measured * 0.42,
      centerX + measured * 0.42,
      swooshBaseY,
      finalSize * 0.095,
      Math.max(2, finalSize * 0.032)
    );

    return crownAnchor;
  }
}

export default function InkBackground({
  text = "Sohail Akhtar",
  fontFamily = "'Allura', cursive",
  fontWeight = 400,
  centerRatio = 0.46,
  sizeScale = 1.34,
  wordGap = 240,
  offsetX = 0,
  accent,
  children,
  interactive = true,
  className,
}: InkBackgroundProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paperRef = useRef<HTMLSpanElement>(null);
  const inkRef = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);
  const [vectorLayout, setVectorLayout] = useState<{
    size: number;
    center: number;
    measured: number;
  } | null>(null);
  const [contentTop, setContentTop] = useState<number | null>(null);
  const [crown, setCrown] = useState<CrownLayout | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const probe = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });
    if (!(root && canvas && probe)) {
      return;
    }

    const isMobile = (root.getBoundingClientRect().width || window.innerWidth) < 768;
    if (isMobile) {
      // On mobile viewports, render crisp Retina-sharp vector typography + SVG crown & swoosh
      // instead of low-res WebGL FBOs, eliminating blurriness and heavy mobile shader/TBT cost.
      const updateVectorLayout = () => {
        const rect = root.getBoundingClientRect();
        const w = rect.width || window.innerWidth;
        const h = rect.height || window.innerHeight;
        if (w < 2 || h < 2) return;
        const { size, center } = headline(w, h, centerRatio, sizeScale);
        let finalSize = size;
        const resolvedFont = fontFamily || getComputedStyle(root).fontFamily || "'Allura', cursive";
        const applyFont = (sz: number) => {
          probe.font = `${fontWeight} ${sz}px ${resolvedFont}`;
          if ("letterSpacing" in probe) {
            (probe as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-Math.max(1, Math.round(sz * 0.016))}px`;
          }
        };
        const measureVisualWidth = (str: string) => {
          const m = probe.measureText(str);
          const boxW = (m.actualBoundingBoxLeft ?? 0) + (m.actualBoundingBoxRight ?? 0);
          return Math.max(m.width, boxW);
        };
        applyFont(finalSize);
        let measured = measureVisualWidth(text);
        const maxAvailable = w * 0.84;
        if (measured > maxAvailable && measured > 0) {
          finalSize = Math.max(32, Math.floor(finalSize * (maxAvailable / measured)));
          applyFont(finalSize);
          measured = measureVisualWidth(text);
        }
        const fullAdvance = probe.measureText(text).width;
        const textStartX = w / 2 - fullAdvance / 2;
        const firstCharMetrics = probe.measureText(text[0] ?? "S");
        const sTopY = center - (firstCharMetrics.actualBoundingBoxAscent || finalSize * 0.38);
        const crownSize = Math.max(22, finalSize * 0.36);
        setCrown({
          x: textStartX + firstCharMetrics.width * 0.60,
          y: sTopY - crownSize * 0.26,
          size: crownSize,
        });
        setVectorLayout({ size: finalSize, center, measured });
        setContentTop(center + size * 0.62);
      };

      setFailed(true);
      updateVectorLayout();
      const targetFont = `${fontWeight || 400} 48px ${fontFamily || "'Allura', cursive"}`;
      if (document.fonts && !document.fonts.check(targetFont)) {
        document.fonts.load(targetFont).then(updateVectorLayout).catch(() => {});
      }
      const ro = new ResizeObserver(updateVectorLayout);
      ro.observe(root);
      return () => ro.disconnect();
    }

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: false,
    });
    const fluid = gl ? createFluid(gl) : null;
    if (!fluid) {
      setFailed(true);
      return;
    }
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const maskCanvas = document.createElement("canvas");
    const crownCanvas = document.createElement("canvas");
    let currentCrown: CrownLayout | null = null;

    let isDisposed = false;
    let width = 0;
    let height = 0;
    let raf = 0;
    let last = 0;
    let visible = true;
    let colorKey = "";
    // Time of the last stir.
    let touched = -Number.POSITIVE_INFINITY;
    let born = performance.now();
    const hand = { x: 0, y: 0, on: false, down: false };

    const readColors = () => {
      if (isDisposed) return false;
      const isDark = document.documentElement.classList.contains("dark");
      let paper = "";
      let ink = "";
      try {
        if (paperRef.current) paper = getComputedStyle(paperRef.current as Element).color;
        if (inkRef.current) ink = getComputedStyle(inkRef.current as Element).color;
      } catch {}
      if (!paper || paper === "rgba(0, 0, 0, 0)" || paper === "transparent") {
        paper = isDark ? "rgb(7, 8, 12)" : "rgb(248, 249, 251)";
      }
      if (!ink || ink === "rgba(0, 0, 0, 0)" || ink === "transparent" || ink === paper) {
        ink = isDark ? "rgb(255, 255, 255)" : "rgb(12, 13, 18)";
      }
      const key = `${paper}|${ink}|${accent}`;
      if (key === colorKey) {
        return false;
      }
      colorKey = key;
      const inkRgb = toRgb(ink, probe);
      fluid.setColors(
        toRgb(paper, probe),
        inkRgb,
        accent ? toRgb(accent, probe) : inkRgb
      );
      return true;
    };

    const build = () => {
      if (isDisposed) return;
      const rect = root.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (width < 2 || height < 2) {
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1 : 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      fluid.resize(canvas.width, canvas.height);
      const nextCrown = drawMask(
        maskCanvas,
        text,
        width,
        height,
        fontFamily || getComputedStyle(root).fontFamily,
        fontWeight,
        centerRatio,
        sizeScale,
        wordGap,
        offsetX
      );
      currentCrown = nextCrown;
      drawCrownMask(crownCanvas, nextCrown, width, height);
      if (nextCrown) {
        setCrown(prev =>
          prev &&
          Math.abs(prev.x - nextCrown.x) < 0.5 &&
          Math.abs(prev.y - nextCrown.y) < 0.5 &&
          Math.abs(prev.size - nextCrown.size) < 0.5
            ? prev
            : nextCrown
        );
      }
      fluid.setMask(maskCanvas);
      fluid.setCrownMask(crownCanvas);
      const { size, center } = headline(width, height, centerRatio, sizeScale);
      setContentTop(center + size * 0.62);
      const isPastIntro = (performance.now() - born) > 2100;
      const baseCrownMotion: CrownMotion | undefined = nextCrown
        ? {
            centerX: nextCrown.x / width,
            centerY: 1 - nextCrown.y / height,
            offsetX: 0,
            offsetY: 0,
            angle: 0,
          }
        : undefined;
      if (reduceMotion || isPastIntro) {
        if (width < 768 && performance.now() - touched >= 2600) {
          fluid.stepIdle(1.0, 1.15, baseCrownMotion);
        } else {
          fluid.step(1 / 60, 1.0, 1.15, baseCrownMotion);
        }
        fluid.draw();
      }
    };

    let lastIdleDraw = 0;

    const frame = (now: number) => {
      raf = 0;
      if (isDisposed || !visible) {
        return;
      }
      const dt = Math.min((now - (last || now - 16)) / 1000, 1 / 30);
      last = now;

      const age = now - born;
      let reveal = 1.18;
      let gather = 0.035;

      if (!reduceMotion && age < 1200) {
        // Fast, smooth calligraphy write-in across 0ms to 1100ms
        const progress = Math.max(0, Math.min(1, age / 1100));
        const eased = 0.5 - 0.5 * Math.cos(progress * Math.PI);
        reveal = 0.25 + eased * 0.93;
        gather = 0.38; // Solid, defined ink flow as the stroke moves

        // Subtle silk vapor trailing off the handwriting head
        if (progress > 0.04 && progress < 0.96 && Math.random() < 0.28) {
          const { center } = headline(width, height, centerRatio, sizeScale);
          const y = 1 - center / height;
          fluid.splat(
            Math.max(0, Math.min(1, reveal - 0.04)),
            y + (Math.random() - 0.5) * 0.02,
            (Math.random() - 0.5) * 35,
            12 + Math.random() * 20,
            [0.05, 0],
            DROP_RADIUS * 0.32
          );
        }
      } else {
        // Hold off while someone is stirring, then ease the letters back over 1.2s (2s total).
        // Continuous baseline gather ensures the text is magnetic and always gathers back in ~2s
        const idle = now - touched;
        if (idle > GATHER_AFTER) {
          gather = 0.035 + (GATHER - 0.035) * Math.min(1, (idle - GATHER_AFTER) / 1200);
        }
      }

      // Gentle continuous crown hover (3.2s period, ~4.5px lift + 2.5deg subtle tilt)
      let crownMotion: CrownMotion | undefined;
      if (currentCrown && width > 0 && height > 0) {
        const hoverPhase = 0.5 - 0.5 * Math.cos((age / 3200) * Math.PI * 2);
        const liftPx = reduceMotion ? 0 : hoverPhase * 4.5;
        const tiltRad = reduceMotion ? 0 : hoverPhase * ((2.5 * Math.PI) / 180);
        crownMotion = {
          centerX: currentCrown.x / width,
          centerY: 1 - currentCrown.y / height,
          offsetX: 0,
          offsetY: liftPx / height,
          angle: tiltRad,
        };
      }

      const isUserStirring = now - touched < 2600;
      const useFullNavierStokes = !reduceMotion && (isUserStirring || (width >= 768 && age < 1500));
      const isIntroAnimating = !reduceMotion && age < 1500;
      const isSettled = !useFullNavierStokes && !isIntroAnimating && age >= 1600;
      const frameInterval = width < 768 ? (isIntroAnimating || isUserStirring ? 33 : 66) : (useFullNavierStokes ? 0 : 40);
      if (frameInterval > 0 && now - lastIdleDraw < frameInterval) {
        if (!isDisposed && visible && !reduceMotion && !isSettled) {
          raf = requestAnimationFrame(frame);
        }
        return;
      }
      lastIdleDraw = now;

      const frameStart = performance.now();
      if (useFullNavierStokes) {
        fluid.step(dt, gather, reveal, crownMotion);
      } else {
        // Lightweight 1-pass gather for mobile intro & settled state (avoids 12+ Navier-Stokes passes)
        fluid.stepIdle(gather, reveal, crownMotion);
      }
      fluid.draw();
      const frameCost = performance.now() - frameStart;
      if (frameCost > 80 && isIntroAnimating && !isUserStirring) {
        // Software/severely throttled GPU: settle cleanly without queueing extra frames
        born = now - 1650;
        fluid.stepIdle(1.0, 1.18, crownMotion);
        fluid.draw();
        return;
      }
      if (!isDisposed && visible && !reduceMotion && !isSettled) {
        raf = requestAnimationFrame(frame);
      }
    };

    const start = () => {
      if (isDisposed || !initialized || !visible || reduceMotion) return;
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    readColors();
    let initialized = false;

    const initRender = () => {
      if (isDisposed || initialized) return;
      requestAnimationFrame(() => {
        if (isDisposed || initialized) return;
        initialized = true;
        born = performance.now();
        build();
        canvas.style.opacity = "1";
        if (!reduceMotion) {
          start();
        }
      });
    };

    const targetFont = `${fontWeight || 400} 48px ${fontFamily || "'Allura', cursive"}`;
    if (document.fonts && !document.fonts.check(targetFont)) {
      // Wait only for the signature font (not all page fonts) before first canvas draw
      Promise.race([
        document.fonts.load(targetFont),
        new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
      ]).then(initRender);
    } else {
      initRender();
    }

    const resizeObserver = new ResizeObserver(() => {
      if (isDisposed || !initialized) return;
      const rect = root.getBoundingClientRect();
      if (
        Math.abs(rect.width - width) > 1 ||
        Math.abs(rect.height - height) > 1
      ) {
        build();
        touched = -Number.POSITIVE_INFINITY;
        start();
      }
    });
    resizeObserver.observe(root);

    // A tab coming back must not wake a background that's scrolled away.
    let onScreen = true;
    const intersection = new IntersectionObserver(([entry]) => {
      if (isDisposed) return;
      onScreen = entry.isIntersecting;
      visible = onScreen && document.visibilityState === "visible";
      start();
    });
    intersection.observe(root);
    const onVisibility = () => {
      if (isDisposed) return;
      visible = onScreen && document.visibilityState === "visible";
      start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Instant theme change detection via class mutation on <html>
    const themeObserver = new MutationObserver(() => {
      if (isDisposed) return;
      if (readColors() && !raf) {
        fluid.draw();
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const local = (event: PointerEvent) => {
      const w = width || window.innerWidth || 1;
      const h = height || window.innerHeight || 1;
      return {
        x: event.clientX / w,
        y: 1 - event.clientY / h,
      };
    };

    let lastSplatTime = 0;
    const onMove = (event: PointerEvent) => {
      if (isDisposed) return;
      const now = performance.now();
      if (now - lastSplatTime < 14) return;
      lastSplatTime = now;

      const p = local(event);
      if (hand.on) {
        const dx = p.x - hand.x;
        const dy = p.y - hand.y;
        if (dx || dy) {
          // Hovering stirs the water; dragging also lays down ink.
          fluid.splat(
            p.x,
            p.y,
            dx * STIR_FORCE,
            dy * STIR_FORCE,
            hand.down ? [0, 0.08] : [0, 0],
            STIR_RADIUS
          );
          if (p.y >= 0.38) {
            touched = now;
          }
        }
      }
      hand.x = p.x;
      hand.y = p.y;
      hand.on = true;
      start();
    };
    const onLeave = () => {
      hand.on = false;
      hand.down = false;
    };
    const onDown = (event: PointerEvent) => {
      if (isDisposed) return;
      if ((event.target as HTMLElement).closest("a, button, input, textarea")) {
        return;
      }
      const p = local(event);
      hand.down = true;
      hand.on = true;
      hand.x = p.x;
      hand.y = p.y;
      // A drop: a gentle, beautiful water ripple
      fluid.splat(p.x, p.y, 0, 0, [0, 0.32], DROP_RADIUS * 0.65);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = 0.008;
        fluid.splat(
          p.x + Math.cos(a) * r * (height / width),
          p.y + Math.sin(a) * r,
          Math.cos(a) * 160,
          Math.sin(a) * 160,
          [0, 0],
          STIR_RADIUS * 0.45
        );
      }
      touched = performance.now();
      start();
    };
    const onUp = () => {
      hand.down = false;
    };
    if (interactive && !reduceMotion) {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointerup", onUp);
      root.addEventListener("pointercancel", onUp);
    }

    return () => {
      isDisposed = true;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      themeObserver.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      fluid.destroy();
    };
  }, [text, accent, interactive, fontFamily, fontWeight, centerRatio, sizeScale, wordGap, offsetX]);

  return (
    <div
      className={cn(
        "relative h-full w-full touch-none overflow-hidden bg-[#f8f9fb] dark:bg-[#07080c] text-zinc-950 dark:text-white transition-colors duration-500",
        className
      )}
      ref={rootRef}
    >
      {/* Theme colors for the shader: the paper and the ink. */}
      <span className="sr-only text-[#f8f9fb] dark:text-[#07080c]" ref={paperRef} />
      <span className="sr-only text-[#0c0d12] dark:text-white" ref={inkRef} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <canvas
          className="h-full w-full opacity-100 transition-opacity duration-300 ease-out"
          ref={canvasRef}
        />
      </div>
      {/* Fallback SVG crown only when WebGL2 is unavailable (otherwise rendered in fluid ink shader) */}
      {failed && crown && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 text-[#0c0d12] dark:text-white transition-colors duration-500"
          style={{
            left: `${crown.x}px`,
            top: `${crown.y}px`,
            width: `${crown.size * 1.6}px`,
            height: `${crown.size * 0.8}px`,
            transform: "translate(-50%, -70%)",
          }}
        >
          <div className="w-full h-full animate-crown-enter motion-reduce:animate-none">
            <svg
              viewBox="-80 -56 160 80"
              fill="none"
              className="w-full h-full overflow-visible animate-crown-hover motion-reduce:animate-none"
            >
              {/* Main crown silhouette (3 peaks + arched base) */}
              <path
                d="M -42 18 L -48 -34 L -19 -4 L 0 -48 L 19 -4 L 48 -30 L 40 18 Q 0 2 -42 18 Z"
                stroke="currentColor"
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Inner curved band rim */}
              <path
                d="M -36 10 Q 0 -4 35 10"
                stroke="currentColor"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
              {/* 3 pearl dots crowning the tips */}
              <circle cx="-48" cy="-37" r="4.4" fill="currentColor" />
              <circle cx="0" cy="-52" r="4.4" fill="currentColor" />
              <circle cx="48" cy="-33" r="4.4" fill="currentColor" />
              {/* Crisp radiating accent ticks */}
              <path
                d="M -66 -24 L -78 -32 M -64 -5 L -77 -6 M 65 -22 L 77 -30 M 64 -4 L 76 -5"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      )}
      {failed ? (
        vectorLayout ? (
          <div
            className="pointer-events-none absolute inset-x-0 flex flex-col items-center select-none animate-signature-reveal motion-reduce:animate-none"
            style={{
              top: `${vectorLayout.center}px`,
              transform: `translateY(-50%) translateX(${offsetX ?? 0}px)`,
            }}
          >
            <h1
              className="text-[#0c0d12] dark:text-white text-center whitespace-nowrap select-none leading-none transition-colors duration-500"
              style={{
                fontFamily: fontFamily || "'Allura', cursive",
                fontWeight: fontWeight || 400,
                fontSize: `${vectorLayout.size}px`,
                letterSpacing: `${-Math.max(1, Math.round(vectorLayout.size * 0.016))}px`,
              }}
            >
              {text}
            </h1>
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${Math.max(100, Math.round(vectorLayout.measured * 0.84))} ${Math.max(16, Math.round(vectorLayout.size * 0.16))}`}
              className="text-[#0c0d12] dark:text-white transition-colors duration-500 overflow-visible"
              style={{
                width: `${Math.max(100, Math.round(vectorLayout.measured * 0.84))}px`,
                height: `${Math.max(16, Math.round(vectorLayout.size * 0.16))}px`,
                marginTop: `${-Math.round(vectorLayout.size * 0.05)}px`,
              }}
            >
              {(() => {
                const w = Math.max(100, Math.round(vectorLayout.measured * 0.84));
                const baseY = Math.max(12, Math.round(vectorLayout.size * 0.12));
                const arch = vectorLayout.size * 0.095;
                const thick = Math.max(2, vectorLayout.size * 0.032);
                const mid = w / 2;
                const ctrlY = baseY - arch;
                return (
                  <path
                    d={`M 0 ${baseY} Q ${mid} ${ctrlY - thick * 0.55} ${w} ${baseY - arch * 0.1} Q ${mid} ${ctrlY + thick * 0.45} 0 ${baseY} Z`}
                    fill="currentColor"
                  />
                );
              })()}
            </svg>
          </div>
        ) : (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
          style={{
            top: `${(centerRatio ?? 0.44) * 100}%`,
            transform: `translateY(-50%) translateX(${offsetX ?? 0}px)`,
          }}
        >
          {text.trim().split(/\s+/).length === 2 && (wordGap ?? 0) > 0 ? (
            <div
              className="flex items-center justify-between w-full max-w-[1280px] px-8 text-[#0c0d12] dark:text-white font-bold select-none"
              style={{
                fontFamily: fontFamily || "'Allura', cursive",
                fontWeight: fontWeight || 400,
                fontSize: "clamp(3.5rem, 8.5vw, 7.5rem)",
              }}
            >
              <span className="flex-1 text-right pr-14 sm:pr-20 md:pr-28">
                {text.trim().split(/\s+/)[0]}
              </span>
              <span className="flex-1 text-left pl-14 sm:pl-20 md:pl-28">
                {text.trim().split(/\s+/)[1]}
              </span>
            </div>
          ) : (
            <h1
              className="text-[#0c0d12] dark:text-white text-center select-none"
              style={{
                fontFamily: fontFamily || "'Allura', cursive",
                fontWeight: fontWeight || 400,
                fontSize: "clamp(3.5rem, 8.5vw, 7.5rem)",
              }}
            >
              {text}
            </h1>
          )}
        </div>
        )
      ) : (
        <h1 className="sr-only">{text}</h1>
      )}
      {children && (
        <div
          className="pointer-events-none absolute inset-x-0 flex justify-center px-6"
          style={{ top: contentTop ?? "62%" }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
