import { CH, CR, CW, FOCAL } from "@/components/ui/warp-carousel-paint";

/* ------------------------------------------------------------------ */
/* Lean WebGL2 renderer:                                               */
/* - 1 scene() / 4 shadeCard() calls (down from 32 inlined copies!)    */
/* - 1D 256-sample texelFetch LUT for lensH() (0 loops, 0 arrays)      */
/* - Scissor-rect colorMask passes for RGB chromatic flare on edges    */
/* - CONSTANT_ALPHA two-draw crossfade (replaces uMix AST doubling)    */
/* - KHR_parallel_shader_compile non-blocking link check               */
/* ------------------------------------------------------------------ */

const LENS_MIN = 232.0;
const LENS_MAX = 361.0;
const LENS_SAMPLES = 256;

const LENS_K = [232.0, 238.0, 245.0, 253.0, 262.0, 275.0, 295.0, 325.0, 360.0];
const LENS_D = [1.1759, 1.0671, 1.0156, 1.0965, 0.6487, 0.2700, -0.1991, -0.4782, -0.0318];

function evalLensDeltaFull(a: number): number {
  if (a <= LENS_MIN) return 0;
  let s = LENS_MIN;
  for (let i = 0; i < 8; i++) {
    if (a <= LENS_K[i]) break;
    const x = Math.min(a, LENS_K[i + 1]);
    const t = (x - LENS_K[i]) / (LENS_K[i + 1] - LENS_K[i]);
    const slope = LENS_D[i] + (LENS_D[i + 1] - LENS_D[i]) * (t * 0.5);
    s += (x - LENS_K[i]) * slope;
  }
  if (a > 360.0) s += (a - 360.0) * LENS_D[8];
  return s - a;
}

function buildLensLutBytes(): Uint8Array {
  // Encodes delta in [-128, +128] into 16-bit (R=hi, G=lo) for exact texelFetch interpolation.
  const data = new Uint8Array(LENS_SAMPLES * 4);
  for (let i = 0; i < LENS_SAMPLES; i++) {
    const a = LENS_MIN + ((LENS_MAX - LENS_MIN) * i) / (LENS_SAMPLES - 1);
    const delta = evalLensDeltaFull(a);
    const norm = Math.max(0, Math.min(1, (delta + 128.0) / 256.0));
    const q = Math.round(norm * 65535);
    data[i * 4] = (q >> 8) & 255;
    data[i * 4 + 1] = q & 255;
    data[i * 4 + 2] = 0;
    data[i * 4 + 3] = 255;
  }
  return data;
}

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uTex;
uniform sampler2D uLensLut;
uniform vec2 uRes;
uniform float uUnit;
uniform vec4 uPose[4];
uniform vec3 uGlowCol[4];
uniform vec3 uGlowShape[4];
uniform vec3 uBg;
uniform float uWarp;
uniform int uChannel;
out vec4 outColor;

const float F = ${FOCAL.toFixed(2)};
const float CW = ${CW.toFixed(1)};
const float CH = ${CH.toFixed(1)};
const float CR = ${CR.toFixed(1)};
const float LENS_MIN = ${LENS_MIN.toFixed(1)};
const float LENS_INV_SPAN = ${(1 / (LENS_MAX - LENS_MIN)).toFixed(8)};
const float LENS_LAST = ${(LENS_SAMPLES - 1).toFixed(1)};

float decodeLens(int idx){
  vec4 t = texelFetch(uLensLut, ivec2(idx, 0), 0);
  float q = (t.r * 65280.0 + t.g * 255.0) / 65535.0;
  return q * 256.0 - 128.0;
}

float lensH(float a){
  if (a <= LENS_MIN) return a;
  float pos = clamp((a - LENS_MIN) * LENS_INV_SPAN, 0.0, 1.0) * LENS_LAST;
  int i0 = int(floor(pos));
  int i1 = min(i0 + 1, ${LENS_SAMPLES - 1});
  float d = mix(decodeLens(i0), decodeLens(i1), fract(pos));
  return a + uWarp * d;
}

float lensS(float a){
  float t = clamp((a - 262.0) / 93.0, 0.0, 2.0);
  return 1.0 + uWarp * (0.42 * pow(t, 1.5) + 0.045 * smoothstep(320.0, 360.0, a));
}

float sdRound(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

vec4 shadeCard(vec4 pose, vec2 ps, float fx, float fy, out float depth){
  depth = 1e9;
  if (pose.w < 0.0) return vec4(0.0);
  float k = ps.x / F;
  float c = cos(pose.z), sn = sin(pose.z);
  float den = sn * k - c;
  if (abs(den) < 1e-5) return vec4(0.0);
  float A = pose.x, B = F + pose.y;
  float s = (A - B * k) / den;
  float t = B + s * sn;
  if (t < 4.0) return vec4(0.0);
  float y = t * ps.y / F;
  float dsdk = (B * c - A * sn) / (den * den);
  float fs = min(abs(dsdk / F) * fx, 48.0);
  float fyc = min(t / F * fy, 48.0);
  vec2 p = vec2(s, y);
  float d = sdRound(p, vec2(CW, CH) * 0.5, CR);
  vec2 q = abs(p) - vec2(CW, CH) * 0.5 + CR;
  vec2 n = q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  if (q.x > 0.0 && q.y > 0.0) n = normalize(q);
  float fp = length(vec2(fs * n.x, fyc * n.y)) + 1e-4;
  if (d > fp) return vec4(0.0);
  float cov = clamp(0.5 - d / fp, 0.0, 1.0);
  if (cov <= 0.0) return vec4(0.0);
  vec2 uv = vec2(s / CW + 0.5, 0.5 - y / CH);
  vec4 tex = textureGrad(uTex, vec3(uv, pose.w), vec2(fs / CW, 0.0), vec2(0.0, fyc / CH));
  depth = t;
  return vec4(tex.rgb, 1.0) * cov;
}

vec4 scene(vec2 ps, float fx, float fy){
  vec4 col[4];
  float dep[4];
  col[0] = shadeCard(uPose[0], ps, fx, fy, dep[0]);
  col[1] = shadeCard(uPose[1], ps, fx, fy, dep[1]);
  col[2] = shadeCard(uPose[2], ps, fx, fy, dep[2]);
  col[3] = shadeCard(uPose[3], ps, fx, fy, dep[3]);
  // Sorting network for 4 cards (5 compare-swaps, zero nested loops).
  if (dep[0] > dep[1]) { float td = dep[0]; dep[0] = dep[1]; dep[1] = td; vec4 tc = col[0]; col[0] = col[1]; col[1] = tc; }
  if (dep[2] > dep[3]) { float td = dep[2]; dep[2] = dep[3]; dep[3] = td; vec4 tc = col[2]; col[2] = col[3]; col[3] = tc; }
  if (dep[0] > dep[2]) { float td = dep[0]; dep[0] = dep[2]; dep[2] = td; vec4 tc = col[0]; col[0] = col[2]; col[2] = tc; }
  if (dep[1] > dep[3]) { float td = dep[1]; dep[1] = dep[3]; dep[3] = td; vec4 tc = col[1]; col[1] = col[3]; col[3] = tc; }
  if (dep[1] > dep[2]) { float td = dep[1]; dep[1] = dep[2]; dep[2] = td; vec4 tc = col[1]; col[1] = col[2]; col[2] = tc; }
  vec4 acc = col[0];
  acc += (1.0 - acc.a) * col[1];
  acc += (1.0 - acc.a) * col[2];
  acc += (1.0 - acc.a) * col[3];
  return acc;
}

vec4 glowAt(vec2 pu, float halfH){
  vec4 sum = vec4(0.0);
  float gH = min(halfH, 288.0);
  float dy = min(abs((gH - 11.0) - pu.y), abs(pu.y + (gH - 12.0)));
  if (dy > 40.0) return sum;
  for (int i = 0; i < 4; i++){
    vec3 sh = uGlowShape[i];
    if (sh.z <= 0.0) continue;
    float E = exp(-pow(abs(pu.x - sh.x) / sh.y, 4.0));
    if (E < 0.002) continue;
    float v = exp(-pow(dy / (18.5 * (0.45 + 0.55 * sqrt(E))), 3.0));
    float w = sh.z * E * v;
    sum += vec4(uGlowCol[i] * w, w);
  }
  return sum;
}

vec3 stage(vec2 pu, float halfH){
  vec4 g = glowAt(pu, halfH);
  if (g.a <= 0.0) return uBg;
  float I = clamp(g.a, 0.0, 1.0);
  vec3 drop = uBg - g.rgb / g.a;
  return uBg - drop * pow(vec3(I), vec3(0.8, 1.6, 1.0));
}

void main(){
  vec2 pu = (gl_FragCoord.xy - 0.5 * uRes) / uUnit;
  float halfH = 0.5 * uRes.y / uUnit;
  float au = min(abs(pu.x), 360.0);
  float px = 1.0 / uUnit;
  vec3 bg = stage(pu, halfH);

  if (au < 236.0 || uWarp <= 0.0) {
    vec4 c = scene(pu, px, px);
    outColor = vec4(c.rgb + (1.0 - c.a) * bg, 1.0);
    return;
  }

  float e = 0.064 * uWarp * smoothstep(275.0, 360.0, au);
  float S0 = lensS(au);
  float sg = pu.x < 0.0 ? -1.0 : 1.0;
  float blur = 1.0 + 30.0 * pow(smoothstep(240.0, 340.0, au), 1.5) * uWarp;
  float fyb = 1.0 + 15.0 * smoothstep(280.0, 352.0, au) * uWarp;
  float gain = 1.0 + 0.17 * smoothstep(285.0, 350.0, au) * uWarp;
  float off = uWarp * (uChannel == 0 ? -20.92 : (uChannel == 1 ? 0.0 : 11.91));
  float h = lensH(au) + off * smoothstep(289.8, 344.9, au);
  float h0 = lensH(au - 0.5) + off * smoothstep(289.8, 344.9, au - 0.5);
  float h1 = lensH(au + 0.5) + off * smoothstep(289.8, 344.9, au + 0.5);
  float fx = px * max(abs(h1 - h0), 0.02) * blur;
  float S = S0 * (uChannel == 0 ? 1.0 + e : (uChannel == 1 ? 1.0 : 1.0 - e));
  vec4 c = scene(vec2(sg * h, pu.y / S), fx, px / S * fyb);
  c.rgb = min(c.rgb * gain, vec3(c.a));
  vec3 res = c.rgb + (1.0 - c.a) * bg;
  float v = uChannel == 0 ? res.r : (uChannel == 1 ? res.g : res.b);
  outColor = vec4(v, v, v, 1.0);
}`;

export interface GLState {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  tex: WebGLTexture;
  lensTex: WebGLTexture;
  vao: WebGLVertexArrayObject | null;
  buf: WebGLBuffer | null;
  loc: Record<string, WebGLUniformLocation | null>;
  aniso: { TEXTURE_MAX_ANISOTROPY_EXT: number } | null;
  parallelExt: { COMPLETION_STATUS_KHR: number } | null;
  ready: boolean;
  failed: boolean;
  layers: number;
  texW: number;
  texH: number;
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

export function createGL(canvas: HTMLCanvasElement): GLState | null {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
  });
  if (!gl || gl.isContextLost()) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    if (prog) gl.deleteProgram(prog);
    return null;
  }

  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  const parallelExt = gl.getExtension("KHR_parallel_shader_compile") as {
    COMPLETION_STATUS_KHR: number;
  } | null;

  const vao = gl.createVertexArray();
  const buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture()!;
  const lensTex = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, lensTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, LENS_SAMPLES, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildLensLutBytes());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const aniso = gl.getExtension("EXT_texture_filter_anisotropic") as {
    TEXTURE_MAX_ANISOTROPY_EXT: number;
  } | null;

  return {
    gl,
    prog,
    tex,
    lensTex,
    vao,
    buf,
    loc: {},
    aniso,
    parallelExt,
    ready: false,
    failed: false,
    layers: 0,
    texW: 0,
    texH: 0,
  };
}

export function pollGLReady(st: GLState): boolean {
  if (st.ready) return true;
  if (st.failed) return false;
  const { gl, prog, parallelExt } = st;
  if (parallelExt && !gl.getProgramParameter(prog, parallelExt.COMPLETION_STATUS_KHR)) {
    return false;
  }
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    st.failed = true;
    return false;
  }
  for (const n of ["uTex", "uLensLut", "uRes", "uUnit", "uPose", "uGlowCol", "uGlowShape", "uBg", "uWarp", "uChannel"]) {
    st.loc[n] = gl.getUniformLocation(prog, n);
  }
  gl.useProgram(prog);
  gl.uniform1i(st.loc.uTex, 0);
  gl.uniform1i(st.loc.uLensLut, 1);
  st.ready = true;
  return true;
}

export function allocateCardArray(st: GLState, w: number, h: number, count: number) {
  if (count <= 0) return;
  const { gl, aniso } = st;
  if (st.texW !== w || st.texH !== h || st.layers !== count) {
    // texStorage3D creates immutable storage once per dimension tuple (cannot be resized in place).
    gl.deleteTexture(st.tex);
    st.tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, st.tex);
    const levels = Math.floor(Math.log2(Math.max(w, h))) + 1;
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, w, h, count);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    st.layers = count;
    st.texW = w;
    st.texH = h;
  } else {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, st.tex);
  }
}

export function uploadCardLayer(
  st: GLState,
  layerIndex: number,
  source: HTMLCanvasElement | ImageBitmap,
  finalizeMipmap: boolean,
) {
  const { gl, tex } = st;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texSubImage3D(
    gl.TEXTURE_2D_ARRAY,
    0,
    0,
    0,
    layerIndex,
    source.width,
    source.height,
    1,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    source,
  );
  if (finalizeMipmap) gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
}

export function drawGLSet(
  st: GLState,
  W: number,
  H: number,
  unit: number,
  warpClamped: number,
  bg: [number, number, number],
  poseArr: Float32Array,
  glowArr: Float32Array,
  shapeArr: Float32Array,
) {
  const { gl, prog, loc } = st;
  gl.useProgram(prog);
  gl.bindVertexArray(st.vao);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, st.tex);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, st.lensTex);
  gl.uniform2f(loc.uRes, W, H);
  gl.uniform1f(loc.uUnit, unit);
  gl.uniform4fv(loc.uPose, poseArr);
  gl.uniform3fv(loc.uGlowCol, glowArr);
  gl.uniform3fv(loc.uGlowShape, shapeArr);
  gl.uniform3f(loc.uBg, bg[0] / 255, bg[1] / 255, bg[2] / 255);
  gl.uniform1f(loc.uWarp, warpClamped);

  if (warpClamped <= 0) {
    gl.disable(gl.SCISSOR_TEST);
    gl.colorMask(true, true, true, true);
    gl.uniform1i(loc.uChannel, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return;
  }

  // Expand the edge bands 2px inward toward center so every pixel with au >= 236 is covered
  // by Red, Green, and Blue passes with zero (G,G,G) seam at any DPR or viewport width.
  const centerStart = Math.min(W, Math.max(0, Math.ceil(0.5 * W - 236.0 * unit) + 2));
  const centerEnd = Math.max(0, Math.min(W, Math.floor(0.5 * W + 236.0 * unit) - 2));
  if (centerStart <= 0 && centerEnd >= W) {
    gl.disable(gl.SCISSOR_TEST);
    gl.colorMask(true, true, true, true);
    gl.uniform1i(loc.uChannel, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return;
  }

  // Partition into disjoint center [centerStart, centerEnd) + left/right edge bands so every
  // pixel is written exactly once per channel — prevents Green from clobbering R/B during crossfade.
  gl.enable(gl.SCISSOR_TEST);
  if (centerEnd > centerStart) {
    gl.colorMask(true, true, true, true);
    gl.uniform1i(loc.uChannel, 1);
    gl.scissor(centerStart, 0, centerEnd - centerStart, H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const drawBands = (channel: 0 | 1 | 2, maskR: boolean, maskG: boolean, maskB: boolean, maskA: boolean) => {
    gl.colorMask(maskR, maskG, maskB, maskA);
    gl.uniform1i(loc.uChannel, channel);
    if (centerStart > 0) {
      gl.scissor(0, 0, centerStart, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (centerEnd < W) {
      gl.scissor(centerEnd, 0, W - centerEnd, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
  drawBands(1, false, true, false, true);
  drawBands(0, true, false, false, false);
  drawBands(2, false, false, true, false);
  gl.disable(gl.SCISSOR_TEST);
  gl.colorMask(true, true, true, true);
}

export function disposeGL(st: GLState) {
  const { gl } = st;
  gl.deleteTexture(st.tex);
  gl.deleteTexture(st.lensTex);
  if (st.buf) gl.deleteBuffer(st.buf);
  if (st.vao) gl.deleteVertexArray(st.vao);
  gl.deleteProgram(st.prog);
}
