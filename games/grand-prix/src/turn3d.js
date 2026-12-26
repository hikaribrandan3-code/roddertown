// The picker's turntable: a real 3D car, drawn by its own small renderer, so it turns as smoothly as the screen allows.
import { url, json } from './assets.js'; import { kit } from './decode.js';
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 c; layout(location=3) in vec4 k; uniform mat4 M,V; out vec3 o,w,N; out vec4 C; out float K; void main(){ o=p; vec4 q=M*vec4(p,1.); w=q.xyz; N=mat3(M)*n.xyz; C=c; K=k.x; gl_Position=V*q; }`;
const FS = pat => `#version 300 es
precision highp float; in vec3 o,w,N; in vec4 C; in float K; out vec4 f; uniform vec3 E,P; uniform float flat_;
float gt_(float a,float b){ float q=a-b; return clamp(q/(fwidth(q)+1e-5)+.5,0.,1.); }
float box(vec2 q,vec2 c,vec2 h,float s){ vec2 d=smoothstep(h+s,h-s,abs(q-c)); return d.x*d.y; }
// a sunny photo studio: warm floor, pale sky, long softboxes overhead and to the sides
vec3 env(vec3 d,float r){ float s=.03+r*.9; vec3 c=mix(vec3(.62,.33,.13),vec3(.50,.62,.74),smoothstep(-.12-r*.5,.10+r*.5,d.y)); c=mix(c,vec3(.34,.50,.72),smoothstep(.2,1.,d.y)*.7); float k=1.-r*.55; if(d.y>.0){ vec2 q=d.xz/max(d.y,.08); c+=vec3(3.4,3.1,2.6)*box(q,vec2(-.15,.35),vec2(1.5,.26),s)*k; c+=vec3(1.5,1.35,1.1)*box(q,vec2(.3,-.75),vec2(1.2,.12),s)*k; } float a=atan(d.x,d.z); c+=vec3(2.2,1.7,1.1)*box(vec2(a,d.y),vec2(-1.05,.30),vec2(.42,.10),s)*k+vec3(1.,1.3,1.6)*box(vec2(a,d.y),vec2(1.35,.34),vec2(.32,.13),s)*k; return c; }
void main(){ if(flat_>.5){ f=vec4(1.); return; } float k=floor(K+.5); vec3 cL=pow(C.rgb,vec3(2.2)); float rg=.75,mt=0.,cc=0.; vec3 em=vec3(0.),n=normalize(N),v=normalize(E-w); if(dot(n,v)<-.2) n=-n; if(k==1.) rg=.35; if(k==2.) cL=P*(C.r/.667); if(k==2.||k>=20.){ rg=.42; cc=1.; } if(k==3.){ rg=.06; mt=1.; cL=max(cL,vec3(.78)); if(C.r>C.b*1.3) cL=vec3(.95,.62,.22); } if(k==4.){ rg=.05; mt=.55; cL=mix(cL*.5,vec3(.42,.52,.58),.5); } if(k==5.) em=cL*.9;
 ${pat} vec3 L=normalize(vec3(-.45,.78,.52)),h=normalize(L+v),r=reflect(-v,n); float nv=max(dot(n,v),.02),nl=max(dot(n,L),0.),ao=C.a; float sh=smoothstep(.25,.75,ao); vec3 amb=mix(vec3(.60,.38,.20),vec3(.78,.84,.92),n.y*.5+.5)*.80*ao; vec3 dif=cL*(1.-mt)*(amb+vec3(2.1,1.9,1.55)*nl*mix(.35,1.,sh));
 float fr=.04+.96*pow(1.-nv,5.); vec3 F=mix(vec3(.04),cL,mt),R=env(r,rg); R=mix(R,vec3(dot(R,vec3(.34,.42,.24))),mt*.55); vec3 s=R*(F+(1.-F)*pow(1.-nv,5.)*(1.-rg))*mix(.35,1.,ao)*(mt>.5?1.:1.-rg*.7); float e=exp2(9.*(1.-rg)+1.); s+=vec3(2.6,2.3,1.9)*pow(max(dot(n,h),0.),e)*(1.-rg)*nl*mix(.05,.8,mt); vec3 c=dif+s; if(cc>0.) c=c*(1.-fr*.8)+env(r,.02)*fr*1.15*mix(.4,1.,ao)+vec3(5.)*pow(max(dot(n,h),0.),900.)*sh; c+=em;
 c*=.92; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); f=vec4(clamp(mix(vec3(l),c,1.12),0.,1.),1.); }`;
const GV = `#version 300 es
layout(location=0) in vec2 q; uniform mat4 V; uniform vec4 G; out vec2 u,w; void main(){ u=q*.5+.5; w=q; vec2 r=q*3.6; vec3 p=vec3(r.x*G.x-r.y*G.y,G.z,r.x*G.y+r.y*G.x); p.xz+=vec2(.0,-.0); gl_Position=V*vec4(p.x,p.y,-p.z,1.); }`;
const GF = `#version 300 es
precision highp float; in vec2 u,w; out vec4 f; uniform sampler2D t; uniform vec4 G; void main(){ float a=0.,b=0.; for(int i=0;i<28;i++){ float r=sqrt((float(i)+.5)/28.),g=float(i)*2.39996; vec2 o=vec2(cos(g),sin(g))*r; a+=texture(t,u+o*.028).r; b+=texture(t,u+o*.105+vec2(.0)).r; } f=vec4(0.,0.,0.,clamp(a/28.*.62+b/28.*.34,0.,.86)*G.w); }`;
const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
const turn = (a, x = 0, y = 0, z = 0, roll = 0) => { const c = Math.cos(a), s = Math.sin(a), cr = Math.cos(roll), sr = Math.sin(roll); return new Float32Array([c, 0, -s, 0, s * sr, cr, c * sr, 0, s * cr, -sr, c * cr, 0, x, y, z, 1]); };
const ID = turn(0);
export class Turntable {
  constructor() { this.cv = document.createElement('canvas'); this.kits = {}; this.cars = {}; this.pr = {}; this.cv.setAttribute('aria-hidden', 'true'); this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.g = null; }); this.cv.addEventListener('webglcontextrestored', () => { this.cars = {}; this.pr = {}; this.init(); }); this.init(); }
  init() {
    const g = this.g = this.cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!g) return; g.enable(g.DEPTH_TEST); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    this.gp = this.prog(GV, GF, ['V', 'G', 't']); const b = g.createBuffer(); this.ga = g.createVertexArray(); g.bindVertexArray(this.ga); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindVertexArray(null);
  }
  prog(v, f, un) { const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || 'shader'); const u = { p }; for (const n of un) u[n] = g.getUniformLocation(p, n); return u; }
  /** the chosen car first, the others quietly after it */
  async fetch(ids, first) { for (const id of [first, ...ids.filter(i => i !== first)]) await this.load(id); }
  load(id) { return this.kits[id] ||= (async () => { const f = `models/${id}.json`; try { const o = await kit(url(f), () => json(f), !!window.__RGP_ASSETS); this.kits[id].o = o; } catch { delete this.kits[id]; } })(); }
  ready(id) {
    if (this.cars[id]) return this.cars[id]; const o = this.kits[id]?.o, g = this.g; if (!o) { this.load(id); return null; } const pat = JSON.parse(typeof o[id].m.pat === 'string' ? o[id].m.pat : JSON.stringify(o[id].m.pat || [])), v3 = h => `vec3(${lin(h).map(x => x.toFixed(4))})`, src = `{ float x_=o.x,y_=-o.z,z_=o.y; ${pat.map((L, i) => `if(k==${20 + i}.){ vec3 q=P; ${L.map(([e, h]) => `q=mix(q,${v3(h)},${e});`).join(' ')} cL=q; }`).join(' ')} }`;
    this.pr[src] ||= this.prog(VS, FS(src), ['M', 'V', 'E', 'P', 'flat_']); const mesh = m => { const a = g.createVertexArray(); g.bindVertexArray(a); [[m.pos, 3, g.FLOAT, false], [m.nor, 4, g.BYTE, true], [m.col, 4, g.UNSIGNED_BYTE, true], [m.kd, 4, g.UNSIGNED_BYTE, false]].forEach(([d, n, t, z], i) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, t, z, 0, 0); }); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.ix, g.STATIC_DRAW); g.bindVertexArray(null); return { a, n: m.ix.length, t: m.ix instanceof Uint32Array ? g.UNSIGNED_INT : g.UNSIGNED_SHORT }; };
    const c = { p: this.pr[src], body: mesh(o[id]), wf: mesh(o[id + '_wf']), wr: mesh(o[id + '_wr']), w: o[id].m.wheels }; this.shade(c); return this.cars[id] = c;
  }
  parts(c, B, spin) { const g = this.g, one = (m, M) => { g.uniformMatrix4fv(c.p.M, false, M); g.bindVertexArray(m.a); g.drawElements(g.TRIANGLES, m.n, m.t, 0); }; one(c.body, B); c.w.forEach(([x, y, z], i) => one(i < 2 ? c.wf : c.wr, mul(spin, turn((i % 2 ? Math.PI : 0) + (i < 2 ? .28 : 0), x, z, -y)))); }
  /** the car seen from straight above, kept as the shape of its shadow */
  shade(c) {
    const g = this.g, S = 128, t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, S, S, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.viewport(0, 0, S, S); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(c.p.p); g.uniform1f(c.p.flat_, 1); const k = 1 / 3.6; g.uniformMatrix4fv(c.p.V, false, new Float32Array([k, 0, 0, 0, 0, 0, .1, 0, 0, -k, 0, 0, 0, 0, 0, 1])); this.parts(c, ID, ID); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.enable(g.DEPTH_TEST); c.sh = t;
  }
  /** false while the car is still on its way */
  draw(id, hex, S, w, h) {
    const g = this.g; if (!g) return false; let c; try { c = this.ready(id); } catch (e) { console.warn(e); this.g = null; return false; } if (!c) return false; const cv = this.cv; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const el = .33, D = 15, e = [0, Math.sin(el) * D + .5, Math.cos(el) * D], fy = 1 / Math.tan(.140), asp = w / h, ce = Math.cos(el), se = Math.sin(el), V = mul(new Float32Array([fy / asp, 0, 0, 0, 0, fy, 0, 0, 0, 0, -1.105, -1, 0, -.17 * fy, -4.2, 0]), mul(new Float32Array([1, 0, 0, 0, 0, ce, se, 0, 0, -se, ce, 0, 0, 0, 0, 1]), turn(0, 0, -e[1] , -e[2])));
    const a = S.a, lift = S.lift, B = turn(a, 0, lift, 0, S.shake), W = turn(a, 0, lift, 0); g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.useProgram(this.gp.p); g.uniformMatrix4fv(this.gp.V, false, V); g.uniform4f(this.gp.G, Math.cos(a), Math.sin(a), 0, 1 - lift * 1.4); g.bindTexture(g.TEXTURE_2D, c.sh); g.bindVertexArray(this.ga); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.enable(g.DEPTH_TEST); g.disable(g.BLEND);
    g.useProgram(c.p.p); g.uniform1f(c.p.flat_, 0); g.uniformMatrix4fv(c.p.V, false, V); g.uniform3f(c.p.E, ...e); g.uniform3f(c.p.P, ...lin(hex)); this.parts(c, B, W); g.bindVertexArray(null); return true;
  }
}
