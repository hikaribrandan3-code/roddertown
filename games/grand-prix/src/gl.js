// A tiny WebGL sprite batcher: one shader, premultiplied alpha, alpha=0 colours are additive.
const VS = 'attribute vec2 p;attribute vec2 t;attribute vec4 c;uniform vec4 v;varying vec2 u;varying vec4 k;void main(){u=t;k=c;gl_Position=vec4(p*v.xy+v.zw,0.,1.);}';
const FS = 'precision mediump float;varying vec2 u;varying vec4 k;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,u)*k;}';
export class GL {
  constructor(canvas) {
    const opt = { alpha: false, antialias: false, powerPreference: 'high-performance', desynchronized: false, preserveDrawingBuffer: false };
    this.canvas = canvas; this.g = canvas.getContext('webgl2', opt) || canvas.getContext('webgl', opt); if (!this.g) throw new Error('webgl'); this.max = 3000; this.f = new Float32Array(this.max * 32); this.n = 0; this.calls = 0; this.tex = null; this.texs = new Set(); this.bytes = 0; this.init();
  }
  init() {
    const g = this.g, sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); ['p', 't', 'c'].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); g.useProgram(p); this.uv = g.getUniformLocation(p, 'v');
    const ix = new Uint16Array(this.max * 6); for (let i = 0, v = 0; i < ix.length; i += 6, v += 4) { ix[i] = v; ix[i + 1] = v + 1; ix[i + 2] = v + 2; ix[i + 3] = v; ix[i + 4] = v + 2; ix[i + 5] = v + 3; }
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, this.f.byteLength, g.DYNAMIC_DRAW);
    [[0, 2, 0], [1, 2, 8], [2, 4, 16]].forEach(([i, n, o]) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 32, o); }); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.disable(g.DEPTH_TEST);
  }
  texture(src, smooth = true) {
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, smooth && g instanceof (self.WebGL2RenderingContext || Object) ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); if (smooth && g instanceof (self.WebGL2RenderingContext || Object)) g.generateMipmap(g.TEXTURE_2D);
    this.tex = null; const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, o = { t, w, h, b: w * h * 4 }; this.bytes += o.b; this.texs.add(o); return o;
  }
  free(o) { if (!o || !this.texs.delete(o)) return; this.g.deleteTexture(o.t); this.bytes -= o.b; }
  /** world px -> clip space. cx,cy = camera centre, z = device px per world px */
  begin(w, h, cx, cy, z, ox = 0, oy = 0) { const g = this.g; if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } g.viewport(0, 0, w, h); g.clearColor(.45, .6, .3, 1); g.clear(g.COLOR_BUFFER_BIT); this.calls = 0; const sx = 2 * z / w, sy = -2 * z / h; g.uniform4f(this.uv, sx, sy, -cx * sx + 2 * ox / w, -cy * sy - 2 * oy / h); }
  flush() { if (!this.n) return; const g = this.g; g.bufferSubData(g.ARRAY_BUFFER, 0, this.f.subarray(0, this.n * 32)); g.drawElements(g.TRIANGLES, this.n * 6, g.UNSIGNED_SHORT, 0); this.n = 0; this.calls++; }
  bind(o) { if (this.tex !== o) { this.flush(); this.tex = o; this.g.bindTexture(this.g.TEXTURE_2D, o.t); } else if (this.n >= this.max) this.flush(); }
  /** arbitrary quad: corners tl,tr,br,bl, uv rect in texels */
  quad(o, x0, y0, x1, y1, x2, y2, x3, y3, u, v, w, h, r = 1, g = 1, b = 1, a = 1) {
    this.bind(o); const f = this.f; let i = this.n++ * 32; const u0 = u / o.w, v0 = v / o.h, u1 = (u + w) / o.w, v1 = (v + h) / o.h;
    f[i++] = x0; f[i++] = y0; f[i++] = u0; f[i++] = v0; f[i++] = r; f[i++] = g; f[i++] = b; f[i++] = a; f[i++] = x1; f[i++] = y1; f[i++] = u1; f[i++] = v0; f[i++] = r; f[i++] = g; f[i++] = b; f[i++] = a;
    f[i++] = x2; f[i++] = y2; f[i++] = u1; f[i++] = v1; f[i++] = r; f[i++] = g; f[i++] = b; f[i++] = a; f[i++] = x3; f[i++] = y3; f[i++] = u0; f[i++] = v1; f[i++] = r; f[i++] = g; f[i++] = b; f[i] = a;
  }
  rect(o, x, y, w, h, u, v, uw, vh, r, g, b, a) { this.quad(o, x, y, x + w, y, x + w, y + h, x, y + h, u, v, uw, vh, r, g, b, a); }
  /** centred, rotated sprite */
  spr(o, x, y, w, h, rot, u, v, uw, vh, r, g, b, a) { const c = Math.cos(rot), s = Math.sin(rot), hw = w / 2, hh = h / 2, ax = c * hw, ay = s * hw, bx = -s * hh, by = c * hh; this.quad(o, x - ax - bx, y - ay - by, x + ax - bx, y + ay - by, x + ax + bx, y + ay + by, x - ax + bx, y - ay + by, u, v, uw, vh, r, g, b, a); }
}
