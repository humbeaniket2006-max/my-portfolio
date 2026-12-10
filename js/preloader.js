// Intro gate: a countdown runs over a frozen-ice backdrop, then the visitor
// draws a zero. When the loop closes, the ice whites out from the loop and
// the site opens. Same export as before, so main.js needs no changes.

const CREAM = [245 / 255, 242 / 255, 235 / 255]; // matches --bg
const SEEN_KEY = 'intro-seen';

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG = `
precision highp float;
uniform vec2 uRes;uniform float uTime,uIn,uFlash;uniform vec2 uC;uniform vec3 uCream;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+1.7;a*=.5;}return v;}
float frostMask(vec2 p){return .4+.6*n(p*3.);}
float edge(vec2 p){vec2 g=floor(p),f=fract(p);float a=8.,b=8.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j);vec2 r=o+h2(g+o)-f;float d=dot(r,r);
    if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return sqrt(b)-sqrt(a);}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  float t=uTime*.04;
  vec2 w=p+.12*vec2(fbm(p*2.2+t),fbm(p*2.2-t+4.));
  float patch=.25+.75*smoothstep(.3,.62,fbm(p*1.4+3.1));
  float big=(1.-smoothstep(0.,.024,edge(w*2.6)))*patch;
  float fine=(1.-smoothstep(0.,.014,edge(w*7.+7.)))*(.35+.65*smoothstep(.3,.8,fbm(p*2.1-4.)));
  float spark=smoothstep(.93,1.,n(gl_FragCoord.xy*.35))*frostMask(p);
  float frost=fbm(p*5.5+vec2(t*.6,-t*.4));
  float glow=1.-smoothstep(0.,1.25,length(p-vec2(0.,-.72)));
  float ripple=pow(abs(sin(fbm(p*2.6+uTime*.06)*8.)),7.);
  vec3 deep=vec3(.024,.11,.075),mid=vec3(.13,.38,.27),pale=vec3(.74,.9,.83);
  vec3 col=mix(deep,mid,clamp(frost*.9+glow*.75-.15,0.,1.));
  col=mix(col,pale,glow*glow*.55);
  col+=pale*(big*.42+fine*.13+ripple*.06+spark*.12);
  col*=1.-.35*dot(p*.8,p*.8);
  col*=uIn;
  if(uFlash>0.){
    float d=length(gl_FragCoord.xy-uC)/uRes.y;
    float r=uFlash*uFlash*2.4;
    float m=smoothstep(r,r-.3,d);
    float rim=smoothstep(.12,0.,abs(d-r))*(1.-uFlash);
    col=mix(col,uCream,m)+rim*.6;
    col=mix(col,uCream,smoothstep(.75,1.,uFlash));
  }
  gl_FragColor=vec4(col,1.);
}`;

export function runPreloader(onDone) {
  const root = document.getElementById('preloader');
  const ice = document.getElementById('plice');
  const ink = document.getElementById('plink');
  const count = document.getElementById('plcount');
  const prompt = document.getElementById('plprompt');
  const hint = document.getElementById('plhint');
  const skip = document.getElementById('plskip');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let done = false;
  let raf = 0;
  let gl = null;

  // Returning visitors in the same tab session go straight in.
  let seen = false;
  try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
  if (seen) { root.classList.add('pl-gone'); finish(); return; }

  /* ---------- ice backdrop (WebGL, with CSS fallback) ---------- */
  gl = ice.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  let U = null;
  const state = { inFade: 0, flash: 0, cx: 0, cy: 0 };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function size() {
    const w = innerWidth, h = innerHeight;
    for (const c of [ice, ink]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    if (gl) gl.viewport(0, 0, ice.width, ice.height);
    const ctx = ink.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      U = {};
      for (const k of ['uRes', 'uTime', 'uIn', 'uFlash', 'uC', 'uCream']) U[k] = gl.getUniformLocation(prog, k);
      gl.uniform3fv(U.uCream, CREAM);
    }
  }
  if (!U) root.classList.add('pl-nogl');

  size();
  addEventListener('resize', size);

  const t0 = performance.now();
  function frame(now) {
    if (U) {
      const t = reduced ? 0 : (now - t0) / 1000;
      gl.uniform2f(U.uRes, ice.width, ice.height);
      gl.uniform1f(U.uTime, t);
      gl.uniform1f(U.uIn, state.inFade);
      gl.uniform1f(U.uFlash, state.flash);
      gl.uniform2f(U.uC, state.cx * dpr, (innerHeight - state.cy) * dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!done) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  /* ---------- countdown 99 -> 0, never ending before the page has loaded ---------- */
  let pageLoaded = document.readyState === 'complete';
  if (!pageLoaded) addEventListener('load', () => { pageLoaded = true; }, { once: true });
  const MIN_MS = reduced ? 600 : 2200;
  let shown = 99;
  const start = performance.now();

  (function countdown(now) {
    const p = Math.min((now - start) / MIN_MS, 1);
    state.inFade = Math.min(1, p * 1.6);
    const target = Math.round(99 * (1 - easeInOut(p)));
    // Hold at 1 until the page has actually loaded.
    shown = Math.max(pageLoaded ? target : Math.max(target, 1), 0);
    count.textContent = String(shown);
    if (shown > 0 || p < 1) return requestAnimationFrame(countdown);
    count.classList.add('out');
    setTimeout(armDrawing, 350);
  })(performance.now());

  /* ---------- drawing ---------- */
  const ctx = ink.getContext('2d');
  let pts = [];
  let drawing = false;
  let armed = false;
  let succeeded = false; // succeed() runs once, whichever way the intro ends

  function armDrawing() {
    if (succeeded) return;
    armed = true;
    prompt.classList.add('show');
    skip.classList.add('show');
    root.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }

  function down(e) {
    if (!armed || done || e.target === skip) return;
    drawing = true;
    pts = [{ x: e.clientX, y: e.clientY }];
    clearInk();
    hint.textContent = '';
    prompt.classList.add('drawing');
  }

  function move(e) {
    if (!drawing) return;
    const evts = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evts) {
      const last = pts[pts.length - 1];
      const x = ev.clientX, y = ev.clientY;
      if (Math.hypot(x - last.x, y - last.y) < 2) continue;
      pts.push({ x, y });
      stroke(last, { x, y });
    }
    // Trigger as soon as the loop closes, like the reference.
    if (pts.length > 16 && isZero(pts, true)) succeed();
  }

  function up() {
    if (!drawing) return;
    drawing = false;
    if (isZero(pts, false)) return succeed();
    prompt.classList.remove('drawing');
    hint.textContent = pts.length < 8 ? '' : 'close the loop';
    root.classList.remove('pl-shake'); void root.offsetWidth; root.classList.add('pl-shake');
    fadeInk();
  }

  function stroke(a, b) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.shadowColor = 'rgba(220,255,240,.9)';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  function clearInk() {
    ink.style.transition = 'none';
    ink.style.opacity = '1';
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function fadeInk() {
    ink.style.transition = 'opacity .5s ease';
    ink.style.opacity = '0';
  }

  /* A stroke counts as a zero when it goes most of the way around its own
     centre, is reasonably round (ovals are fine) and is big enough. */
  function isZero(p, live) {
    if (p.length < 12) return false;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, cx = 0, cy = 0;
    for (const q of p) {
      cx += q.x; cy += q.y;
      if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x;
      if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y;
    }
    cx /= p.length; cy /= p.length;
    const w = maxX - minX, h = maxY - minY;
    const minSize = Math.min(innerWidth, innerHeight) * 0.08;
    if (Math.min(w, h) < minSize) return false;
    const aspect = w / h;
    if (aspect < 0.35 || aspect > 2.8) return false;

    // Roundness, measured against an ellipse so tall zeros pass.
    const rx = w / 2, ry = h / 2, ex = (minX + maxX) / 2, ey = (minY + maxY) / 2;
    let dev = 0;
    for (const q of p) dev += Math.abs(Math.hypot((q.x - ex) / rx, (q.y - ey) / ry) - 1);
    if (dev / p.length > 0.28) return false;

    // How far around the centre the stroke travels.
    let sweep = 0;
    let prev = Math.atan2(p[0].y - cy, p[0].x - cx);
    for (let i = 1; i < p.length; i++) {
      const a = Math.atan2(p[i].y - cy, p[i].x - cx);
      let d = a - prev;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      sweep += d; prev = a;
    }
    sweep = Math.abs(sweep);
    const gap = Math.hypot(p[p.length - 1].x - p[0].x, p[p.length - 1].y - p[0].y);
    const r = (rx + ry) / 2;
    if (live) return sweep > Math.PI * 1.9 && gap < r * 0.6;
    return sweep > Math.PI * 1.7 && gap < r * 0.9;
  }

  function succeed(x, y) {
    // The Skip click, Enter/Escape and a drawn loop can all land together
    // (Enter on the focused Skip button fires keydown and click), so only
    // the first call counts.
    if (done || succeeded) return;
    succeeded = true;
    drawing = false;
    armed = false;
    if (x === undefined) {
      let sx = 0, sy = 0;
      for (const q of pts) { sx += q.x; sy += q.y; }
      x = sx / pts.length; y = sy / pts.length;
    }
    state.cx = x; state.cy = y;
    prompt.classList.remove('show', 'drawing');
    skip.classList.remove('show');
    hint.textContent = '';
    fadeInk();
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}

    const dur = reduced ? 400 : 1300;
    const s = performance.now();
    (function flash(now) {
      const k = Math.min((now - s) / dur, 1);
      state.flash = k;
      if (!U) root.style.background = k > 0.5 ? 'var(--bg)' : '';
      if (k < 1) return requestAnimationFrame(flash);
      showWelcome();
    })(s);
  }

  /* ---------- welcome line: words drop in out of a blur ---------- */
  function showWelcome() {
    const box = document.getElementById('plwelcome');
    const text = (box && box.dataset.text || '').trim();
    if (!text) return leave();
    box.textContent = '';
    const line = document.createElement('p');
    line.className = 'pl-line';
    box.appendChild(line);
    const words = text.split(/\s+/);
    const STAGGER = reduced ? 0 : 110;
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'pl-word';
      span.textContent = w;
      span.style.animationDelay = (i * STAGGER) + 'ms';
      line.appendChild(span);
      if (i < words.length - 1) line.appendChild(document.createTextNode(' '));
    });
    box.setAttribute('aria-hidden', 'false');
    root.classList.add('pl-welcoming');
    const total = (words.length - 1) * STAGGER + 700 + (reduced ? 900 : 1300);
    const timer = setTimeout(leave, total);
    const early = (e) => { if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== 'Escape') return; clearTimeout(timer); leave(); };
    root.addEventListener('pointerdown', early, { once: true });
    addEventListener('keydown', early);
    function leave() {
      removeEventListener('keydown', early);
      root.classList.add('pl-gone');
      setTimeout(finish, 650);
    }
  }

  // The button is invisible until drawing is armed, so ignore it before then.
  skip.addEventListener('click', () => { if (armed) succeed(innerWidth / 2, innerHeight / 2); });
  addEventListener('keydown', (e) => {
    if (armed && (e.key === 'Enter' || e.key === 'Escape')) succeed(innerWidth / 2, innerHeight / 2);
  });

  function finish() {
    done = true;
    cancelAnimationFrame(raf);
    removeEventListener('resize', size);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    root.style.display = 'none';
    if (gl) { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    document.body.classList.remove('loading');
    document.getElementById('nav').classList.add('vis');
    setTimeout(() => document.getElementById('hL1').classList.add('in'), 100);
    setTimeout(() => document.getElementById('hL2').classList.add('in'), 220);
    setTimeout(() => document.getElementById('hSub').classList.add('in'), 420);
    onDone();
  }
}

function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
