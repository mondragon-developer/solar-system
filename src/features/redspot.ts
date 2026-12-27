/**
 * The Great Red Spot — dive into Jupiter's 350-year-old storm.
 *
 * A trigger button appears when Jupiter is focused; opening it runs a full-screen
 * procedural vortex (a churning, differentially-rotating fluid shader in Jovian
 * reds and tans, framed by the planet's cloud bands) with a data HUD, a title
 * card, an Earth-to-scale overlay showing the whole planet would fit inside, and
 * a closing explanation. Pure overlay — reads only window.HELIOS_APP.
 */
// @ts-nocheck
import * as THREE from 'three';

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

let running = false;
let autoOffered = false;

const T = {
  watch: () => (isES() ? 'LA GRAN MANCHA ROJA' : 'THE GREAT RED SPOT'),
};

export function initRedSpot(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initRedSpot, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'grs-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="grsb-ico">🌀</span><span class="grsb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isJupiter = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'jupiter');
  };
  const refresh = () => {
    btn.querySelector('.grsb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isJupiter() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isJupiter() && !running && !autoOffered) {
      autoOffered = true;
      btn.classList.add('pulse');
      setTimeout(() => btn.classList.remove('pulse'), 4000);
    }
  });
  refresh();
}

export function openSequence(): void {
  if (running) return;
  running = true;
  document.getElementById('grs-btn')?.classList.remove('show');
  const es = isES();

  const root = document.createElement('div');
  root.id = 'grs-overlay';
  root.innerHTML = `
    <canvas class="grs-canvas"></canvas>
    <div class="grs-earth"><span class="grs-earth-dot"></span><span class="grs-earth-lbl">${es ? '🌍 La Tierra, a escala' : '🌍 Earth, to scale'}</span></div>
    <div class="grs-hud">
      <div class="grs-row"><label>${es ? 'DIÁMETRO' : 'DIAMETER'}</label><b>~16 000 km</b><i>${es ? '1.3× la Tierra' : '1.3× Earth'}</i></div>
      <div class="grs-row"><label>${es ? 'VIENTOS' : 'WINDS'}</label><b>~680 km/h</b><i>${es ? 'en el borde' : 'at the rim'}</i></div>
      <div class="grs-row"><label>${es ? 'ANTIGÜEDAD' : 'AGE'}</label><b>350+ ${es ? 'años' : 'years'}</b><i>${es ? 'y encogiéndose' : 'and shrinking'}</i></div>
    </div>
    <div class="grs-result"><h3>${es ? 'UNA TORMENTA MÁS GRANDE QUE UN PLANETA' : 'A STORM LARGER THAN A PLANET'}</h3>
      <p>${es
        ? 'La Gran Mancha Roja es un anticiclón colosal que lleva girando al menos desde que tenemos telescopios para verlo. Da una vuelta cada ~6 días terrestres y sus vientos nunca tocan tierra: Júpiter no tiene superficie. Hoy se encoge lentamente, y nadie sabe aún por qué.'
        : 'The Great Red Spot is a colossal anticyclone that has been spinning since at least the first telescopes turned on it. It rotates once every ~6 Earth days, and its winds never touch ground — Jupiter has no surface. Today it is slowly shrinking, and no one yet knows why.'}</p></div>
    <div class="grs-titlecard"><h2>${es ? 'LA GRAN MANCHA ROJA' : 'THE GREAT RED SPOT'}</h2><p>${es ? 'Júpiter · una tormenta de siglos' : 'Jupiter · a storm of centuries'}</p></div>
    <button class="grs-skip" type="button">${es ? 'Cerrar' : 'Close'} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.grs-canvas') as HTMLCanvasElement;
  const skipBtn = root.querySelector('.grs-skip') as HTMLButtonElement;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = { uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.0);}',
      fragmentShader: FRAG,
    })
  );
  scene.add(quad);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.grs-titlecard')!.classList.add('fade'), 2600);
  setTimeout(() => root.classList.add('show-earth'), 3400);
  setTimeout(() => root.classList.add('show-result'), 7000);

  const start = performance.now();
  let raf = 0;
  const tick = () => {
    uniforms.uT.value = (performance.now() - start) / 1000;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      quad.geometry.dispose();
      (quad.material as any).dispose();
      renderer.dispose();
      root.remove();
      running = false;
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'jupiter')
        document.getElementById('grs-btn')?.classList.add('show');
    }, 600);
  };
  skipBtn.addEventListener('click', close);
}

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uT;
uniform vec2 uRes;

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  float a=hash(i), b=hash(i+vec2(1.,0.)), c=hash(i+vec2(0.,1.)), d=hash(i+vec2(1.,1.));
  vec2 u=f*f*(3.-2.*f);
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
float fbm(vec2 p){
  float v=0., a=0.55;
  for(int i=0;i<6;i++){ v+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; }
  return v;
}

void main(){
  vec2 uv=(vUv-0.5); uv.x*=uRes.x/uRes.y;
  // --- cloud bands behind everything (horizontal jovian flow) ---
  float by = uv.y*7.0 + 0.5*fbm(vec2(uv.x*1.3 - uT*0.05, uv.y*2.0));
  float band = fbm(vec2(uv.x*2.2 + uT*0.12, by));
  vec3 bandcol = mix(vec3(0.84,0.72,0.54), vec3(0.58,0.42,0.30), smoothstep(0.25,0.8,band));
  bandcol = mix(bandcol, vec3(0.74,0.58,0.42), 0.4*fbm(vec2(uv.x*0.8-uT*0.07, uv.y*4.0)));

  // --- the spot: differentially-rotating vortex ---
  vec2 c = uv;
  float r = length(c*vec2(1.0,1.35));         // slightly elliptical
  float ang = atan(c.y, c.x);
  float swirl = uT*0.35 + 0.9/(r+0.18);       // inner rotates faster -> spiral
  ang += swirl;
  vec2 q = vec2(cos(ang), sin(ang))*r;
  vec2 warp = vec2(fbm(q*3.0+uT*0.05), fbm(q*3.0+vec2(5.2,1.3)-uT*0.04));
  float f = fbm(q*4.2 + warp*1.6);

  vec3 core = vec3(0.52,0.11,0.05);
  vec3 mid  = vec3(0.80,0.33,0.15);
  vec3 pale = vec3(0.92,0.70,0.48);
  vec3 spotcol = mix(core, mid, smoothstep(0.1,0.6,f));
  spotcol = mix(spotcol, pale, smoothstep(0.55,0.95,f));
  // bright churning eye
  spotcol += vec3(0.25,0.08,0.02)*smoothstep(0.35,0.0,r)*(0.6+0.4*sin(uT*0.8));

  float mask = smoothstep(0.46, 0.30, r);     // soft edge of the spot
  vec3 col = mix(bandcol, spotcol, mask);

  col *= 1.0 - 0.32*smoothstep(0.55,1.15,length(uv));  // vignette
  gl_FragColor = vec4(col, 1.0);
}
`;

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #grs-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffd9b0;
    background:linear-gradient(180deg,rgba(60,28,16,.92),rgba(30,14,8,.94));
    border:1px solid rgba(230,130,80,.5);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #grs-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #grs-btn:hover{color:#fff;border-color:rgba(255,160,110,.85);}
  #grs-btn .grsb-ico{font-size:15px;}
  #grs-btn.pulse{animation:grspulse 1.1s ease-in-out infinite;}
  @keyframes grspulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(230,130,80,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(230,130,80,0)}}

  #grs-overlay{position:fixed;inset:0;z-index:200;background:#1a0f08;opacity:0;transition:opacity .55s ease;
    font-family:'IBM Plex Mono',ui-monospace,monospace;}
  #grs-overlay.visible{opacity:1;}
  #grs-overlay .grs-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}

  #grs-overlay .grs-earth{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
    display:flex;flex-direction:column;align-items:center;gap:10px;opacity:0;transition:opacity 1.1s ease;pointer-events:none;z-index:2;}
  #grs-overlay.show-earth .grs-earth{opacity:.92;}
  #grs-overlay.show-result .grs-earth{opacity:0;}
  #grs-overlay .grs-earth-dot{width:30vh;height:30vh;border-radius:50%;
    background:radial-gradient(circle at 38% 34%, #9fd0ff 0%, #3f7fd0 42%, #1b4e8f 70%, #103a6e 100%);
    border:2px dashed rgba(255,255,255,.85);box-shadow:0 0 50px rgba(120,180,255,.5), inset -10px -14px 30px rgba(0,0,0,.4);}
  #grs-overlay .grs-earth-lbl{font-size:13px;letter-spacing:.16em;color:#eaf2ff;text-shadow:0 2px 12px rgba(0,0,0,.9);}

  #grs-overlay .grs-hud{position:absolute;left:30px;bottom:30px;z-index:3;display:flex;flex-direction:column;gap:14px;
    color:#ffe9d6;text-shadow:0 2px 10px rgba(0,0,0,.85);transition:opacity .5s;}
  #grs-overlay.show-result .grs-hud{opacity:0;}
  #grs-overlay .grs-row label{display:block;font-size:10px;letter-spacing:.22em;color:#ffb98a;opacity:.85;}
  #grs-overlay .grs-row b{font-size:24px;font-weight:600;}
  #grs-overlay .grs-row i{font-size:11px;font-style:normal;opacity:.7;margin-left:8px;}

  #grs-overlay .grs-titlecard{position:absolute;left:0;right:0;top:36%;text-align:center;color:#fff;z-index:4;transition:opacity 1.1s ease;}
  #grs-overlay .grs-titlecard.fade{opacity:0;}
  #grs-overlay .grs-titlecard h2{font-size:40px;letter-spacing:.2em;margin:0;text-shadow:0 2px 26px rgba(0,0,0,.95);}
  #grs-overlay .grs-titlecard p{font-size:13px;letter-spacing:.16em;opacity:.88;margin-top:12px;}

  #grs-overlay .grs-result{position:absolute;left:0;right:0;bottom:8vh;z-index:4;max-width:720px;margin:0 auto;padding:0 28px;
    text-align:center;color:#fdeede;opacity:0;transform:translateY(16px);transition:opacity 1.2s ease,transform 1.2s ease;pointer-events:none;}
  #grs-overlay.show-result .grs-result{opacity:1;transform:translateY(0);}
  #grs-overlay .grs-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.24em;color:#ffc89a;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #grs-overlay .grs-result p{margin:0;font-size:15px;line-height:1.65;text-shadow:0 2px 14px rgba(0,0,0,.95);}

  #grs-overlay .grs-skip{position:absolute;top:22px;right:24px;z-index:5;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffdcc2;cursor:pointer;
    background:rgba(30,16,9,.6);border:1px solid rgba(230,150,100,.4);backdrop-filter:blur(6px);}
  #grs-overlay .grs-skip:hover{color:#fff;border-color:rgba(255,180,130,.8);}
  @media (max-width:640px){#grs-overlay .grs-titlecard h2{font-size:25px}#grs-overlay .grs-row b{font-size:18px}#grs-overlay .grs-earth-dot{width:24vh;height:24vh}}
  `;
  document.head.appendChild(s);
}
