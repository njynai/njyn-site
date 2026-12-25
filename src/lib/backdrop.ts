/* Lit silk: one full-screen WebGL fragment shader behind every page.
   The heat colour lights it; the pointer moves the light; it quiets behind reading sections. */
import { reduce } from "./motion";

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform vec3 H0;vec3 H;uniform float D;uniform float Y;
float hgt(vec2 p,float t){
  vec2 q=p;
  q+=.38*vec2(sin(p.y*1.25+t*.6),sin(p.x*1.05-t*.5));
  q+=.14*vec2(sin(q.y*2.6-t*.4),sin(q.x*2.2+t*.7));
  float a=dot(q,vec2(.85,.53));
  float h=.8*sin(a*1.45+q.y*.7+t*.2);
  h+=.55*sin(a*3.1+t*.3);
  h+=.22*sin(a*5.6-t*.45+sin(q.y*1.7)*1.2);
  return h;
}
vec3 silk(vec2 p,float t){
  float e=.0025;
  float h=hgt(p,t);
  vec2 g=vec2(hgt(p+vec2(e,0.),t)-h,hgt(p+vec2(0.,e),t)-h)/e;
  vec3 n=normalize(vec3(-g*.24,1.));
  vec3 L=normalize(vec3(-.55+M.x*.45,.62+M.y*.35,.42));
  vec3 Hv=normalize(L+vec3(0.,0.,1.));
  float df=max(dot(n,L),0.);
  float nh=max(dot(n,Hv),0.);
  float sh=pow(nh,12.);
  float sp=pow(nh,56.);
  vec3 c=vec3(.010,.012,.019)*(1.+2.2*df);
  c+=H*(.26*pow(df,3.)+1.0*sh+2.1*sp);
  c*=.5+.5*smoothstep(-1.5,1.1,h);
  return c;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  float lum=dot(H0,vec3(.2126,.7152,.0722));
  H=H0*mix(1.,.85/max(lum,.2),.65)*1.22;
  p.y+=Y*.35;
  vec3 c=silk(p*2.5+vec2(.6,.2),T*.16);
  float v=smoothstep(1.3,.2,length(p*vec2(.82,1.05)));
  c*=mix(.45,1.,v)*D;
  float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+T*7.)*43758.5453);
  c+=(g-.5)*.016;
  c=c/(1.+c*.5);
  gl_FragColor=vec4(c,1.);
}`;

export const HEAT: Record<string, number[]> = { inc: [0.949, 0.933, 0.902], ember: [1, 0.29, 0.149], gold: [0.831, 0.686, 0.416] };

export function initBackdrop(cvs: HTMLCanvasElement | null, startHeat: string) {
  const root = document.documentElement;
  const api = { heat(_rgb: number[]) {}, film(_t: number) {} };
  const gl = cvs && (cvs.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" }) as WebGLRenderingContext | null);
  if (!cvs || !gl) { root.classList.add("no-gl"); return api; }

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  const prog = gl.createProgram()!;
  if (!v || !f) { root.classList.add("no-gl"); return api; }
  gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { root.classList.add("no-gl"); return api; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U: Record<string, WebGLUniformLocation | null> = {};
  ["R", "T", "M", "H0", "D", "Y"].forEach((k) => (U[k] = gl.getUniformLocation(prog, k)));

  const h0 = (HEAT[startHeat] || HEAT.inc).slice();
  const st = { heat: h0.slice(), heatT: h0.slice(), m: [0.2, 0.25], mT: [0.2, 0.25], y: 0, s: 0, t: 3.0, last: 0, film: false };
  const scale = () => (innerWidth < 760 ? 0.5 : 0.62);
  function size() {
    const s = scale();
    const w = Math.max(2, Math.round(innerWidth * s)), h = Math.max(2, Math.round(innerHeight * s));
    if (cvs!.width !== w || cvs!.height !== h) { cvs!.width = w; cvs!.height = h; gl!.viewport(0, 0, w, h); }
  }
  size();
  addEventListener("resize", () => { size(); if (reduce.matches) requestAnimationFrame(step); });
  addEventListener("pointermove", (e) => {
    if (reduce.matches) return;
    st.mT[0] = (e.clientX / innerWidth) * 2 - 1;
    st.mT[1] = -((e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });

  function draw() {
    gl!.uniform2f(U.R, cvs!.width, cvs!.height);
    gl!.uniform1f(U.T, st.t);
    gl!.uniform2f(U.M, st.m[0], st.m[1]);
    gl!.uniform3f(U.H0, st.heat[0], st.heat[1], st.heat[2]);
    /* quieter silk behind the reading sections */
    gl!.uniform1f(U.D, 1 - 0.35 * Math.min(1, Math.max(0, st.s - 0.25) / 0.75));
    gl!.uniform1f(U.Y, st.y);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  let raf = 0, visible = !document.hidden, acc = 0;
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; if (visible) kick(); });
  function step(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - (st.last || now)) / 1000); st.last = now;
    /* phones: the satin moves slowly, about 30 frames a second is plenty */
    if (innerWidth < 760 && !reduce.matches && !st.film) { acc += dt; if (acc < 1 / 31) { if (visible) kick(); return; } }
    acc = 0;
    if (!st.film) st.t += dt;
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
    const k = 1 - Math.pow(0.0015, dt);
    for (let i = 0; i < 3; i++) st.heat[i] = lerp(st.heat[i], st.heatT[i], k);
    const km = 1 - Math.pow(0.05, dt);
    st.m[0] = lerp(st.m[0], st.mT[0], km); st.m[1] = lerp(st.m[1], st.mT[1], km);
    st.s = scrollY / Math.max(1, innerHeight);
    st.y = reduce.matches ? 0 : st.s; /* no scroll parallax when motion is reduced */
    draw();
    if (!reduce.matches && visible) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(step); }
  if (reduce.matches) {
    requestAnimationFrame(step);
    addEventListener("scroll", () => requestAnimationFrame(step), { passive: true });
  } else kick();
  reduce.addEventListener?.("change", () => kick());

  api.heat = (rgb) => { st.heatT = rgb.slice(); if (reduce.matches) { st.heat = rgb.slice(); requestAnimationFrame(step); } };
  api.film = (t) => { st.film = true; st.t = t; };
  return api;
}
