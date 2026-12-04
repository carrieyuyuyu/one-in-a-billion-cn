/**
 * 3D 卡包的 WebGL 渲染器：枕形鼓起的铝箔包、锯齿封边、可沿撕口卷起的顶条。
 * 大卡包与托盘/市场里的小卡包共用同一套着色器。
 */
import { PackDef, Rarity } from '../types/game';
import { loadPackArtFonts, paintPackArt } from './packArt';

const PACK_VS = `
attribute vec3 aP;
uniform mat3 uM;
uniform float uTear, uPass, uFly, uAspect, uKappa, uScale;
varying vec2 vUV;
varying float vSide, vTheta;
const float HH = 1.4423;
const float V0 = 0.125;

float pillow(vec2 uv) {
  float x = abs(uv.x * 2.0 - 1.0);
  float fu = pow(max(1.0 - x * x * x, 0.0), 0.72);
  float gv = smoothstep(0.085, 0.22, uv.y) * smoothstep(0.915, 0.78, uv.y);
  return 0.185 * fu * gv + 0.005;
}

void main() {
  vec2 uv = aP.xy;
  vec3 p = vec3(uv.x * 2.0 - 1.0, (1.0 - 2.0 * uv.y) * HH, aP.z * pillow(uv));
  float th = 0.0;
  if (uPass > 0.5) {
    float px = uTear * 2.0 - 1.0;
    float yl = (1.0 - 2.0 * V0) * HH;
    float d = max(0.0, px - p.x);
    float k = max(uKappa, 0.001);
    float h = p.y - yl;
    th = k * d;
    if (d > 0.0) {
      p.xy = vec2(px, yl) + vec2(-sin(th) / k, (1.0 - cos(th)) / k) + h * vec2(sin(th), cos(th));
      p.z += d * 0.26;
    }
    p.xy += uFly * vec2(1.5, 2.5);
    p.z += uFly * 0.95;
  }
  vTheta = th;
  vUV = uv;
  vSide = aP.z;
  vec3 q = uM * (p * uScale);
  float w = 9.0 - q.z;
  gl_Position = vec4(q.x * 4.25 / uAspect, q.y * 4.25, -q.z * 0.3, w);
}
`;

const PACK_FS = `
precision highp float;
uniform sampler2D uTex, uTexB;
uniform mat3 uM;
uniform float uTear, uPass, uTime, uAlpha;
uniform vec3 uGlow;
varying vec2 vUV;
varying float vSide, vTheta;
const float HH = 1.4423;
const float V0 = 0.125;

float tri(float x) {
  return abs(fract(x) - 0.5) * 2.0;
}

float pillow(vec2 uv) {
  float x = abs(uv.x * 2.0 - 1.0);
  float fu = pow(max(1.0 - x * x * x, 0.0), 0.72);
  float gv = smoothstep(0.085, 0.22, uv.y) * smoothstep(0.915, 0.78, uv.y);
  return 0.185 * fu * gv + 0.005;
}

float height(vec2 uv) {
  float h = pillow(uv);
  float seal = 1.0 - smoothstep(0.083, 0.092, uv.y) * smoothstep(0.917, 0.908, uv.y);
  h += seal * 0.0055 * sin(uv.x * 276.46);
  float dS = min(abs(uv.y - 0.09), abs(uv.y - 0.91));
  h += (1.0 - seal) * 0.0024 * sin(uv.x * 58.0 + sin(uv.y * 9.0) * 1.6) * exp(-dS * 11.0);
  h += 0.0032 * sin(uv.x * 7.0 + uv.y * 5.0 + sin(uv.y * 11.0) * 2.0);
  return h;
}

void main() {
  vec2 uv = vUV;
  float zz = 0.011 * tri(uv.x * 26.0);
  if (uv.y < zz || uv.y > 1.0 - zz) discard;

  float jag = V0 + 0.008 * (tri(uv.x * 23.7) - 0.5) + 0.005 * (tri(uv.x * 61.3 + 0.3) - 0.5);
  bool strip = uv.y < jag;
  if (uPass < 0.5) {
    if (strip && uv.x < uTear) discard;
  } else {
    if (!strip || uv.x > uTear) discard;
  }

  float e = 0.0022;
  float hx = (height(uv + vec2(e, 0.0)) - height(uv - vec2(e, 0.0))) / (4.0 * e);
  float hy = -(height(uv + vec2(0.0, e)) - height(uv - vec2(0.0, e))) / (4.0 * e * HH);
  vec3 N = normalize(vec3(-hx, -hy, 1.0));
  if (uPass > 0.5) {
    float c = cos(vTheta), s = sin(vTheta);
    N.xy = vec2(N.x * c + N.y * s, -N.x * s + N.y * c);
  }
  if (vSide < 0.0) N = -N;
  vec3 Nw = normalize(uM * N);
  bool inner = Nw.z < 0.0;
  if (inner) Nw = -Nw;

  vec3 alb = vSide > 0.0
    ? texture2D(uTex, uv).rgb
    : texture2D(uTexB, vec2(1.0 - uv.x, uv.y)).rgb;

  vec3 L1 = normalize(vec3(-0.45, 0.72, 0.85));
  vec3 L2 = normalize(vec3(0.75, 0.18, 0.55));
  vec3 V = vec3(0.0, 0.0, 1.0);

  // 哑光印刷纸：漫反射为主，只留一层很淡的覆膜高光
  float diff = 0.76 + 0.24 * max(dot(Nw, L1), 0.0) + 0.06 * max(dot(Nw, L2), 0.0);
  float sp = pow(max(dot(Nw, normalize(L1 + V)), 0.0), 80.0) * 0.42
           + pow(max(dot(Nw, normalize(L2 + V)), 0.0), 24.0) * 0.08;
  vec3 R = reflect(-V, Nw);
  float env = pow(0.5 + 0.5 * sin(R.y * 7.0 + R.x * 3.5 + 1.2), 8.0) * 0.09;
  float fres = pow(1.0 - Nw.z, 3.0);

  vec3 col = alb * diff + (sp + env) * vec3(1.0, 0.97, 0.9) + fres * uGlow * 0.6;
  if (inner) {
    col = vec3(0.95, 0.91, 0.84) * (0.35 + 0.35 * diff) + uGlow * 0.85 + sp * 0.2;
  }

  float edge = smoothstep(0.006, 0.0, abs(uv.y - jag)) * step(uv.x, uTear + 0.005);
  col = mix(col, vec3(1.0, 0.98, 0.92) + uGlow * 0.3, edge * 0.9);
  gl_FragColor = vec4(col * uAlpha, uAlpha);
}
`;

export const RARITY_GLOW_RGB: Record<Rarity, [number, number, number]> = {
  N: [0.86, 0.84, 0.78], // 宣纸白
  R: [0.24, 0.52, 0.95], // 石青
  SR: [0.62, 0.38, 1.0], // 紫藤
  SSR: [1.0, 0.72, 0.18], // 鎏金
  UR: [1.0, 0.36, 0.42] // 朱砂（UR 另有五彩光）
};


export interface PackDrawParams {
  pack: PackDef;
  /** 俯仰 / 偏航（弧度） */
  pitch: number;
  yaw: number;
  roll?: number;
  tear?: number;
  fly?: number;
  alpha?: number;
  /** 撕口透光颜色（已乘以强度） */
  glow?: [number, number, number];
  /** 卡包占画布的比例；0.94 时包体约占 64% */
  scale?: number;
}

export interface PackRenderer {
  gl: WebGLRenderingContext;
  draw(p: PackDrawParams, width: number, height: number): void;
  dispose(): void;
}

let fontsReady = false;
const renderers = new Set<{ clearTextures: () => void }>();
loadPackArtFonts().then(() => {
  fontsReady = true;
  renderers.forEach((r) => r.clearTextures());
});
export const packFontsReady = () => fontsReady;

export function createPackRenderer(canvas: HTMLCanvasElement): PackRenderer | null {
  let gl: WebGLRenderingContext | null;
  try {
    gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  } catch {
    return null;
  }
  if (!gl) return null;
  const shaders: WebGLShader[] = [];
  const compile = (type: number, code: string) => {
    const sh = gl.createShader(type)!;
    shaders.push(sh);
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader error');
    return sh;
  };
  let prog: WebGLProgram | null = null;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, PACK_VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, PACK_FS));
    gl.bindAttribLocation(prog, 0, 'aP');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link error');
  } catch {
    if (prog) gl.deleteProgram(prog);
    return null;
  } finally {
    shaders.forEach((shader) => gl.deleteShader(shader));
  }
  gl.useProgram(prog);
  const NU = 44;
  const NV = 72;
  const verts: number[] = [];
  for (const side of [1, -1]) {
    for (let j = 0; j < NV; j++) {
      for (let i = 0; i < NU; i++) {
        const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV, v1 = (j + 1) / NV;
        verts.push(u0, v0, side, u1, v0, side, u1, v1, side, u0, v0, side, u1, v1, side, u0, v1, side);
      }
    }
  }
  const count = verts.length / 3;
  // The flap pass draws only the top strip rows. Bending the whole pack and
  // relying on fragment discard showed a giant curled pack on some mobile GPUs.
  const stripRows = Math.ceil(0.15 * NV); // jagged tear line peaks near v = 0.132
  for (const side of [1, -1]) {
    for (let j = 0; j < stripRows; j++) {
      for (let i = 0; i < NU; i++) {
        const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV, v1 = (j + 1) / NV;
        verts.push(u0, v0, side, u1, v0, side, u1, v1, side, u0, v0, side, u1, v1, side, u0, v1, side);
      }
    }
  }
  const stripCount = verts.length / 3 - count;
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const name of ['uM', 'uTear', 'uPass', 'uFly', 'uAspect', 'uKappa', 'uScale', 'uTime', 'uAlpha', 'uGlow', 'uTex', 'uTexB'])
    u[name] = gl.getUniformLocation(prog, name);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const textures = new Map<string, { front: WebGLTexture; back: WebGLTexture }>();
  const makeTexture = (src: HTMLCanvasElement) => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    return tex;
  };
  const handle = {
    clearTextures: () => {
      for (const pair of textures.values()) {
        gl.deleteTexture(pair.front);
        gl.deleteTexture(pair.back);
      }
      textures.clear();
    }
  };
  renderers.add(handle);

  return {
    gl,
    draw(p, width, height) {
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      let pair = textures.get(p.pack.id);
      if (!pair) {
        pair = { front: makeTexture(paintPackArt(p.pack, false)), back: makeTexture(paintPackArt(p.pack, true)) };
        textures.set(p.pack.id, pair);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pair.front);
      gl.uniform1i(u.uTex, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, pair.back);
      gl.uniform1i(u.uTexB, 1);
      const cx = Math.cos(p.pitch), sx = Math.sin(p.pitch);
      const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
      const roll = p.roll ?? 0;
      const cz = Math.cos(roll), sz = Math.sin(roll);
      // M = Ry * Rx * Rz（列主序）
      const m = new Float32Array([
        cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
        -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
        sy * cx, -sx, cy * cx
      ]);
      const tear = p.tear ?? 0;
      const glow = p.glow ?? [0, 0, 0];
      gl.uniformMatrix3fv(u.uM, false, m);
      gl.uniform1f(u.uAspect, width / height);
      gl.uniform1f(u.uScale, p.scale ?? 0.94);
      gl.uniform1f(u.uTime, performance.now() / 1000);
      gl.uniform1f(u.uAlpha, p.alpha ?? 1);
      gl.uniform3f(u.uGlow, glow[0], glow[1], glow[2]);
      gl.uniform1f(u.uTear, tear);
      gl.uniform1f(u.uPass, 0);
      gl.uniform1f(u.uFly, 0);
      gl.uniform1f(u.uKappa, 0);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      if (tear > 0) {
        gl.uniform1f(u.uPass, 1);
        gl.uniform1f(u.uFly, p.fly ?? 0);
        gl.uniform1f(u.uKappa, 0.72 + tear * 1.15);
        gl.drawArrays(gl.TRIANGLES, count, stripCount);
      }
    },
    dispose() {
      handle.clearTextures();
      renderers.delete(handle);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      // Repeated returns to the stage must not exhaust mobile context slots.
      // Keep a connected canvas usable during React StrictMode's effect replay.
      if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}

// ==================== 小卡包：共用一个 WebGL 上下文，逐个画到各自的 2D 画布 ====================

interface MiniEntry {
  canvas: HTMLCanvasElement;
  pack: PackDef;
  phase: number;
  lastDrawn: number;
  visible: boolean;
}
const minis = new Set<MiniEntry>();
let miniGL: { canvas: HTMLCanvasElement; r: PackRenderer } | null | undefined;
let miniRaf = 0;
const io =
  typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => {
        for (const e of entries) for (const m of minis) if (m.canvas === e.target) m.visible = e.isIntersecting;
      })
    : null;

function miniLoop(now: number) {
  miniRaf = 0;
  if (!minis.size) return;
  if (miniGL === undefined) {
    const c = document.createElement('canvas');
    const r = createPackRenderer(c);
    miniGL = r ? { canvas: c, r } : null;
  }
  if (!miniGL) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = now / 1000;
  for (const m of minis) {
    if (!m.visible || !m.canvas.isConnected) continue;
    // 约 30 帧，让手机保持凉快
    if (now - m.lastDrawn < 33) continue;
    m.lastDrawn = now;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(m.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(m.canvas.clientHeight * dpr));
    if (m.canvas.width !== w || m.canvas.height !== h) {
      m.canvas.width = w;
      m.canvas.height = h;
    }
    if (miniGL.canvas.width !== w || miniGL.canvas.height !== h) {
      miniGL.canvas.width = w;
      miniGL.canvas.height = h;
    }
    const sway = reduce ? 0 : 1;
    miniGL.r.draw(
      {
        pack: m.pack,
        yaw: -0.22 + Math.sin(t * 0.8 + m.phase) * 0.26 * sway,
        pitch: 0.06 + Math.sin(t * 0.55 + m.phase * 1.7) * 0.05 * sway,
        roll: -0.08 + (m.phase % 1) * 0.06,
        scale: 1.36
      },
      w,
      h
    );
    const ctx = m.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(miniGL.canvas, 0, 0);
  }
  miniRaf = requestAnimationFrame(miniLoop);
}

/** 把一个 2D 画布注册为小卡包；返回注销函数 */
export function mountMiniPack(canvas: HTMLCanvasElement, pack: PackDef, phase: number): () => void {
  const entry: MiniEntry = { canvas, pack, phase, lastDrawn: 0, visible: true };
  minis.add(entry);
  io?.observe(canvas);
  if (!miniRaf) miniRaf = requestAnimationFrame(miniLoop);
  return () => {
    minis.delete(entry);
    io?.unobserve(canvas);
  };
}
