/**
 * Io — the most volcanic world in the Solar System.
 *
 * A trigger appears when Io is focused; opening it shows an umbrella-shaped
 * volcanic plume fountaining hundreds of km off the sulfur surface in Io's low
 * gravity, with Jupiter looming huge in the sky. Ballistic particle plume (no
 * atmosphere, so ejecta arc high and fall back). HUD gives the numbers, the
 * closing card explains the tidal heating that drives it.
 *
 * Pure overlay — reads only window.HELIOS_APP. Bilingual.
 */
// @ts-nocheck
import * as THREE from 'three';

const isES = () => {
  try { return (window as any).HELIOS_I18N?.v === 'es'; } catch { return false; }
};

let running = false;
let autoOffered = false;

const T = { watch: () => (isES() ? 'VOLCANES DE ÍO' : 'IO’S VOLCANOES') };

export function initIo(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) { setTimeout(initIo, 400); return; }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'io-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="iob-ico">🌋</span><span class="iob-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openIo());
  document.body.appendChild(btn);

  const isIo = () => { const sel = app.state.get('selected'); return !!(sel && sel.def && sel.def.id === 'io'); };
  const refresh = () => { btn.querySelector('.iob-tx')!.textContent = T.watch(); btn.classList.toggle('show', isIo() && !running); };
  app.state.on('selected', () => { autoOffered = false; refresh(); });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isIo() && !running && !autoOffered) { autoOffered = true; btn.classList.add('pulse'); setTimeout(() => btn.classList.remove('pulse'), 4000); }
  });
  refresh();
}

export function openIo(): void {
  if (running) return;
  running = true;
  document.getElementById('io-btn')?.classList.remove('show');
  const es = isES();

  const root = document.createElement('div');
  root.id = 'io-overlay';
  root.innerHTML = `
    <canvas class="io-canvas"></canvas>
    <div class="io-hud">
      <div class="io-row"><label>${es ? 'VOLCANES ACTIVOS' : 'ACTIVE VOLCANOES'}</label><b>400+</b></div>
      <div class="io-row"><label>${es ? 'ALTURA DEL PENACHO' : 'PLUME HEIGHT'}</label><b>~500 km</b><i>${es ? '60× el Everest' : '60× Everest'}</i></div>
      <div class="io-row"><label>${es ? 'CALOR' : 'HEAT SOURCE'}</label><b>${es ? 'mareas de Júpiter' : 'Jupiter’s tides'}</b></div>
    </div>
    <div class="io-result"><h3>${es ? 'UN MUNDO EXPRIMIDO' : 'A WORLD BEING SQUEEZED'}</h3>
      <p>${es
        ? 'Ío es el objeto más volcánico del Sistema Solar. No lo calienta el Sol, sino la gravedad: atrapada entre Júpiter y las otras lunas, Ío es amasada sin descanso y su interior se derrite por la fricción. Sus penachos suben tan alto que escapan casi al espacio, pintando la luna de azufre amarillo, rojo y blanco.'
        : 'Io is the most volcanic body in the Solar System. It isn’t heated by the Sun but by gravity: caught between Jupiter and the other moons, Io is kneaded relentlessly and its interior melts from the friction. Its plumes rise so high they nearly reach space, painting the moon in sulfur yellow, red and white.'}</p></div>
    <div class="io-titlecard"><h2>${es ? 'LOS VOLCANES DE ÍO' : 'THE VOLCANOES OF IO'}</h2><p>${es ? 'la luna más infernal de Júpiter' : 'Jupiter’s most hellish moon'}</p></div>
    <button class="io-skip" type="button">${es ? 'Cerrar' : 'Close'} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.io-canvas') as HTMLCanvasElement;
  const skipBtn = root.querySelector('.io-skip') as HTMLButtonElement;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05040a);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  camera.position.set(0, 16, 60);
  camera.lookAt(0, 24, 0);

  // stars
  const sg = new THREE.BufferGeometry(); const sp = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) { sp[i * 3] = (Math.random() - 0.5) * 800; sp[i * 3 + 1] = (Math.random() - 0.5) * 800; sp[i * 3 + 2] = -200 - Math.random() * 400; }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcdd6ec, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.8 })));

  // Jupiter looming in the sky
  const jupTex = jupiterFace();
  const jupiter = new THREE.Mesh(new THREE.SphereGeometry(42, 64, 48), new THREE.MeshStandardMaterial({ map: jupTex, roughness: 1, emissive: 0x3a2a1a, emissiveIntensity: 0.25 }));
  jupiter.position.set(-34, 78, -150);
  scene.add(jupiter);
  const jlight = new THREE.DirectionalLight(0xfff0dd, 1.2); jlight.position.set(-1, 1, 1); scene.add(jlight);
  scene.add(new THREE.AmbientLight(0x3a2e3a, 0.6));

  // Io surface — big sphere, we see the limb as foreground ground
  const ioTex = ioFace();
  const io = new THREE.Mesh(new THREE.SphereGeometry(140, 96, 64), new THREE.MeshStandardMaterial({ map: ioTex, roughness: 1, metalness: 0 }));
  io.position.set(0, -140, 0); // top of sphere near origin -> horizon across the view
  scene.add(io);

  // volcanic plume — ballistic particle fountain from a vent at origin
  const N = 900;
  const pg = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const life = new Float32Array(N);
  const seed = () => {
    const ang = Math.random() * 6.28;
    const spread = 0.18 + Math.random() * 0.5; // radial spread -> umbrella
    const up = 26 + Math.random() * 10;
    return [Math.cos(ang) * spread * up * 0.7, up, Math.sin(ang) * spread * up * 0.7];
  };
  for (let i = 0; i < N; i++) {
    pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0;
    const v = seed(); vel[i * 3] = v[0]; vel[i * 3 + 1] = v[1]; vel[i * 3 + 2] = v[2];
    life[i] = Math.random(); // staggered
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const plume = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xfff0c0, size: 2.6, map: glowTex(), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(plume);

  // vent glow
  const vent = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd080, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  vent.scale.setScalar(16); vent.position.set(0, 1, 0); scene.add(vent);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const resize = () => { const w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.io-titlecard')!.classList.add('fade'), 2600);
  setTimeout(() => root.classList.add('show-result'), 8500);

  const G = 34; // gravity (scaled); low -> tall arcs
  const start = performance.now(); let prev = start; let raf = 0;
  const posAttr = pg.attributes.position;
  const tick = () => {
    const now = performance.now(); const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    const t = (now - start) / 1000;
    for (let i = 0; i < N; i++) {
      life[i] += dt * 0.5;
      let x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
      x += vel[i * 3] * dt; y += vel[i * 3 + 1] * dt; z += vel[i * 3 + 2] * dt;
      vel[i * 3 + 1] -= G * dt;
      if (y < 0 || life[i] > 1.6) { // recycle at vent
        x = (Math.random() - 0.5) * 1.5; y = 0; z = (Math.random() - 0.5) * 1.5;
        const v = seed(); vel[i * 3] = v[0]; vel[i * 3 + 1] = v[1]; vel[i * 3 + 2] = v[2]; life[i] = 0;
      }
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
    (vent.material as any).opacity = 0.8 + 0.2 * Math.sin(t * 6);
    jupiter.rotation.y = t * 0.01;
    camera.position.x = Math.sin(t * 0.08) * 8;
    camera.lookAt(0, 26, 0);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      scene.traverse((o: any) => { o.geometry?.dispose?.(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => { m.map?.dispose?.(); m.dispose?.(); }); });
      ioTex.dispose(); jupTex.dispose(); renderer.dispose(); root.remove(); running = false;
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'io') document.getElementById('io-btn')?.classList.add('show');
    }, 600);
  };
  skipBtn.addEventListener('click', close);
}

function ioFace(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#d8c468'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 512, y = Math.random() * 256, r = 4 + Math.random() * 26;
    const roll = Math.random();
    g.beginPath();
    g.fillStyle = roll < 0.4 ? `rgba(${200 + Math.random() * 40},${60 + Math.random() * 60},${30 + Math.random() * 30},0.5)` : roll < 0.7 ? `rgba(${90 + Math.random() * 40},${60 + Math.random() * 30},${30},0.45)` : `rgba(255,255,255,0.3)`;
    g.ellipse(x, y, r, r * (0.6 + Math.random() * 0.6), Math.random() * 6.28, 0, 6.28); g.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; return tex;
}

function jupiterFace(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!;
  const bands = ['#c9a87a', '#b5895a', '#d8c0a0', '#a87850', '#e0cdb0', '#b5895a', '#c9a87a'];
  const bh = 256 / bands.length;
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * bh, 512, bh + 1); });
  for (let i = 0; i < 120; i++) { const y = Math.random() * 256; g.fillStyle = `rgba(${120 + Math.random() * 100},${90 + Math.random() * 60},${60 + Math.random() * 40},0.18)`; g.beginPath(); g.ellipse(Math.random() * 512, y, 30 + Math.random() * 60, 4 + Math.random() * 7, 0, 0, 6.28); g.fill(); }
  // great red spot
  g.fillStyle = 'rgba(190,90,60,0.8)'; g.beginPath(); g.ellipse(360, 165, 34, 18, 0, 0, 6.28); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; return tex;
}

function glowTex(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(255,230,180,0.6)'); grad.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(32, 32, 32, 0, 6.28); g.fill();
  return new THREE.CanvasTexture(c);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return; stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #io-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffe3a0;background:linear-gradient(180deg,rgba(54,40,16,.92),rgba(28,20,8,.94));border:1px solid rgba(240,180,70,.5);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #io-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #io-btn:hover{color:#fff;border-color:rgba(255,205,110,.85);}
  #io-btn .iob-ico{font-size:15px;}
  #io-btn.pulse{animation:iopulse 1.1s ease-in-out infinite;}
  @keyframes iopulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(240,180,70,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(240,180,70,0)}}
  #io-overlay{position:fixed;inset:0;z-index:201;background:#05040a;opacity:0;transition:opacity .55s ease;font-family:'IBM Plex Mono',ui-monospace,monospace;}
  #io-overlay.visible{opacity:1;}
  #io-overlay .io-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #io-overlay .io-hud{position:absolute;left:30px;bottom:30px;z-index:3;display:flex;flex-direction:column;gap:13px;color:#ffeccb;text-shadow:0 2px 10px rgba(0,0,0,.9);transition:opacity .5s;}
  #io-overlay.show-result .io-hud{opacity:0;}
  #io-overlay .io-row label{display:block;font-size:10px;letter-spacing:.2em;color:#ffc877;opacity:.85;}
  #io-overlay .io-row b{font-size:23px;font-weight:600;}
  #io-overlay .io-row i{font-size:11px;font-style:normal;opacity:.7;margin-left:8px;}
  #io-overlay .io-titlecard{position:absolute;left:0;right:0;top:34%;text-align:center;color:#fff;z-index:4;transition:opacity 1.1s ease;}
  #io-overlay .io-titlecard.fade{opacity:0;}
  #io-overlay .io-titlecard h2{font-size:38px;letter-spacing:.18em;margin:0;text-shadow:0 2px 26px rgba(0,0,0,.95);}
  #io-overlay .io-titlecard p{font-size:13px;letter-spacing:.14em;opacity:.88;margin-top:12px;}
  #io-overlay .io-result{position:absolute;left:0;right:0;bottom:8vh;z-index:4;max-width:720px;margin:0 auto;padding:0 28px;text-align:center;color:#fdeede;opacity:0;transform:translateY(16px);transition:opacity 1.2s ease,transform 1.2s ease;pointer-events:none;}
  #io-overlay.show-result .io-result{opacity:1;transform:translateY(0);}
  #io-overlay .io-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.22em;color:#ffcf8c;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #io-overlay .io-result p{margin:0;font-size:15px;line-height:1.65;text-shadow:0 2px 14px rgba(0,0,0,.95);}
  #io-overlay .io-skip{position:absolute;top:22px;right:24px;z-index:5;padding:9px 16px;border-radius:999px;font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffdca2;cursor:pointer;background:rgba(24,16,6,.6);border:1px solid rgba(240,190,110,.4);backdrop-filter:blur(6px);}
  #io-overlay .io-skip:hover{color:#fff;border-color:rgba(255,210,140,.8);}
  @media (max-width:640px){#io-overlay .io-titlecard h2{font-size:24px}#io-overlay .io-row b{font-size:18px}}
  `;
  document.head.appendChild(s);
}
