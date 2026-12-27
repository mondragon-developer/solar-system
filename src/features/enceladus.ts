/**
 * Enceladus — ice geysers over a hidden ocean.
 *
 * A trigger appears when Enceladus is focused; opening it shows curtains of
 * water-ice jets spraying from the south-pole "tiger stripes" out toward space
 * (they feed Saturn's E-ring), with ringed Saturn in the sky. Cold blue palette.
 * HUD gives the numbers; the closing card frames it as a prime place to look for
 * life beyond Earth.
 *
 * Pure overlay — reads only window.HELIOS_APP. Bilingual.
 */
// @ts-nocheck
import * as THREE from 'three';

const isES = () => { try { return (window as any).HELIOS_I18N?.v === 'es'; } catch { return false; } };

let running = false;
let autoOffered = false;
const T = { watch: () => (isES() ? 'GÉISERES DE ENCÉLADO' : 'ENCELADUS GEYSERS') };

export function initEnceladus(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) { setTimeout(initEnceladus, 400); return; }
  injectStyles();
  const btn = document.createElement('button');
  btn.id = 'enc-btn'; btn.type = 'button';
  btn.innerHTML = `<span class="encb-ico">❄️</span><span class="encb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openEnceladus());
  document.body.appendChild(btn);
  const isEnc = () => { const sel = app.state.get('selected'); return !!(sel && sel.def && sel.def.id === 'enceladus'); };
  const refresh = () => { btn.querySelector('.encb-tx')!.textContent = T.watch(); btn.classList.toggle('show', isEnc() && !running); };
  app.state.on('selected', () => { autoOffered = false; refresh(); });
  app.state.on('level', (lvl: number) => { refresh(); if (lvl >= 1 && isEnc() && !running && !autoOffered) { autoOffered = true; btn.classList.add('pulse'); setTimeout(() => btn.classList.remove('pulse'), 4000); } });
  refresh();
}

export function openEnceladus(): void {
  if (running) return;
  running = true;
  document.getElementById('enc-btn')?.classList.remove('show');
  const es = isES();

  const root = document.createElement('div');
  root.id = 'enc-overlay';
  root.innerHTML = `
    <canvas class="enc-canvas"></canvas>
    <div class="enc-hud">
      <div class="enc-row"><label>${es ? 'GÉISERES' : 'GEYSERS'}</label><b>100+</b><i>${es ? 'desde las “rayas de tigre”' : 'from the “tiger stripes”'}</i></div>
      <div class="enc-row"><label>${es ? 'BAJO EL HIELO' : 'UNDER THE ICE'}</label><b>${es ? 'un océano global' : 'a global ocean'}</b></div>
      <div class="enc-row"><label>${es ? 'ALIMENTA' : 'IT FEEDS'}</label><b>${es ? 'el anillo E de Saturno' : 'Saturn’s E-ring'}</b></div>
    </div>
    <div class="enc-result"><h3>${es ? '¿UN OCÉANO CON VIDA?' : 'AN OCEAN THAT MIGHT HOLD LIFE?'}</h3>
      <p>${es
        ? 'Encélado es una luna diminuta cubierta de hielo, pero debajo esconde un océano de agua líquida y salada. Por grietas en el polo sur brotan géiseres que lanzan ese agua al espacio — y la sonda Cassini voló a través de ellos y encontró sales y moléculas orgánicas. Es uno de los lugares más prometedores para buscar vida fuera de la Tierra.'
        : 'Enceladus is a tiny ice-covered moon, but beneath the shell hides a salty liquid-water ocean. Through cracks at the south pole, geysers jet that water into space — and the Cassini spacecraft flew through them and found salts and organic molecules. It’s one of the most promising places to search for life beyond Earth.'}</p></div>
    <div class="enc-titlecard"><h2>${es ? 'LOS GÉISERES DE ENCÉLADO' : 'THE GEYSERS OF ENCELADUS'}</h2><p>${es ? 'un océano escondido en una luna de Saturno' : 'a hidden ocean on a moon of Saturn'}</p></div>
    <button class="enc-skip" type="button">${es ? 'Cerrar' : 'Close'} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.enc-canvas') as HTMLCanvasElement;
  const skipBtn = root.querySelector('.enc-skip') as HTMLButtonElement;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03050c);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  camera.position.set(0, 8, 56);

  const sg = new THREE.BufferGeometry(); const sp = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) { sp[i * 3] = (Math.random() - 0.5) * 800; sp[i * 3 + 1] = (Math.random() - 0.5) * 800; sp[i * 3 + 2] = -200 - Math.random() * 400; }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcdd6ec, size: 1.0, sizeAttenuation: false, transparent: true, opacity: 0.8 })));

  // Saturn with rings in the sky
  const satTex = saturnFace();
  const saturn = new THREE.Mesh(new THREE.SphereGeometry(34, 64, 48), new THREE.MeshStandardMaterial({ map: satTex, roughness: 1, emissive: 0x2a2416, emissiveIntensity: 0.2 }));
  saturn.position.set(40, 66, -170); saturn.rotation.z = 0.2; scene.add(saturn);
  const ringGeo = new THREE.RingGeometry(40, 66, 96);
  const ringTex = ringTexture();
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  ring.position.copy(saturn.position); ring.rotation.x = Math.PI / 2 - 0.42; ring.rotation.y = 0.1; scene.add(ring);
  const sl = new THREE.DirectionalLight(0xdfeaff, 1.1); sl.position.set(1, 1, 1); scene.add(sl);
  scene.add(new THREE.AmbientLight(0x2a3450, 0.7));

  // Enceladus icy surface (foreground horizon) — bright, lit blue-white ice
  const enc = new THREE.Mesh(new THREE.SphereGeometry(150, 96, 64), new THREE.MeshStandardMaterial({ color: 0xeaf3fb, roughness: 1, emissive: 0x3b5574, emissiveIntensity: 0.55 }));
  enc.position.set(0, -149, 0); scene.add(enc);
  const encFill = new THREE.DirectionalLight(0xdce8ff, 0.9); encFill.position.set(0, 1, 2); scene.add(encFill);
  // tiger stripes (dark bluish cracks the jets erupt from)
  for (let i = -2; i <= 2; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 26), new THREE.MeshBasicMaterial({ color: 0x2a6390, transparent: true, opacity: 0.7 }));
    stripe.position.set(i * 7, 0.7, 0); stripe.rotation.y = 0.2 * i; scene.add(stripe);
  }

  // geyser jets from several vents along the stripes — thin, mostly escaping
  const vents = [-14, -7, 0, 7, 14];
  const N = 1000;
  const pg = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), vent = new Int8Array(N);
  const seed = (vi: number) => {
    const vx = vents[vi];
    const up = 34 + Math.random() * 18;
    const sx = (Math.random() - 0.5) * 2.4 - 1.5; // slight lean (plume tilts)
    const sz = (Math.random() - 0.5) * 3.5;
    return [vx + (Math.random() - 0.5) * 1.2, 0.6, 0, sx, up, sz];
  };
  for (let i = 0; i < N; i++) {
    const vi = i % vents.length; vent[i] = vi;
    const s = seed(vi); pos[i * 3] = s[0]; pos[i * 3 + 1] = s[1]; pos[i * 3 + 2] = s[2];
    vel[i * 3] = s[3]; vel[i * 3 + 1] = s[4]; vel[i * 3 + 2] = s[5]; life[i] = Math.random();
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const jets = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xcfeaff, size: 2.2, map: glowTex(), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(jets);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const resize = () => { const w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.enc-titlecard')!.classList.add('fade'), 2600);
  setTimeout(() => root.classList.add('show-result'), 8500);

  const G = 9; // very low gravity — jets mostly escape
  const start = performance.now(); let prev = start; let raf = 0;
  const posAttr = pg.attributes.position;
  const tick = () => {
    const now = performance.now(); const dt = Math.min(0.05, (now - prev) / 1000); prev = now; const t = (now - start) / 1000;
    for (let i = 0; i < N; i++) {
      life[i] += dt * 0.32;
      let x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
      x += vel[i * 3] * dt; y += vel[i * 3 + 1] * dt; z += vel[i * 3 + 2] * dt;
      vel[i * 3 + 1] -= G * dt;
      if (y < 0 || life[i] > 1.9) { const s = seed(vent[i]); x = s[0]; y = 0; z = s[2]; vel[i * 3] = s[3]; vel[i * 3 + 1] = s[4]; vel[i * 3 + 2] = s[5]; life[i] = 0; }
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
    camera.position.x = Math.sin(t * 0.07) * 9; camera.lookAt(0, 22, 0);
    saturn.rotation.y = t * 0.01;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      scene.traverse((o: any) => { o.geometry?.dispose?.(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => { m.map?.dispose?.(); m.dispose?.(); }); });
      satTex.dispose(); ringTex.dispose(); renderer.dispose(); root.remove(); running = false;
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'enceladus') document.getElementById('enc-btn')?.classList.add('show');
    }, 600);
  };
  skipBtn.addEventListener('click', close);
}

function saturnFace(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!;
  const bands = ['#e4d2a8', '#d8c49a', '#c9b088', '#e0cda0', '#d0bc92', '#c2a880'];
  const bh = 256 / bands.length; bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * bh, 512, bh + 1); });
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; return tex;
}
function ringTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 8; const g = c.getContext('2d')!;
  for (let x = 0; x < 256; x++) { const a = 0.2 + 0.6 * Math.abs(Math.sin(x * 0.4)); const div = (x > 150 && x < 165) ? 0.1 : 1; g.fillStyle = `rgba(${210 - x * 0.2},${195 - x * 0.2},${160 - x * 0.1},${a * div})`; g.fillRect(x, 0, 1, 8); }
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; return tex;
}
function glowTex(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(210,235,255,0.6)'); grad.addColorStop(1, 'rgba(200,230,255,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(32, 32, 32, 0, 6.28); g.fill(); return new THREE.CanvasTexture(c);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return; stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #enc-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#cfeaff;background:linear-gradient(180deg,rgba(16,34,52,.92),rgba(8,18,30,.94));border:1px solid rgba(110,180,230,.5);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #enc-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #enc-btn:hover{color:#fff;border-color:rgba(150,205,255,.85);}
  #enc-btn .encb-ico{font-size:15px;}
  #enc-btn.pulse{animation:encpulse 1.1s ease-in-out infinite;}
  @keyframes encpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(110,180,230,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(110,180,230,0)}}
  #enc-overlay{position:fixed;inset:0;z-index:201;background:#03050c;opacity:0;transition:opacity .55s ease;font-family:'IBM Plex Mono',ui-monospace,monospace;}
  #enc-overlay.visible{opacity:1;}
  #enc-overlay .enc-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #enc-overlay .enc-hud{position:absolute;left:30px;bottom:30px;z-index:3;display:flex;flex-direction:column;gap:13px;color:#e6f2ff;text-shadow:0 2px 10px rgba(0,0,0,.9);transition:opacity .5s;}
  #enc-overlay.show-result .enc-hud{opacity:0;}
  #enc-overlay .enc-row label{display:block;font-size:10px;letter-spacing:.2em;color:#8fcaff;opacity:.85;}
  #enc-overlay .enc-row b{font-size:22px;font-weight:600;}
  #enc-overlay .enc-row i{font-size:11px;font-style:normal;opacity:.7;margin-left:8px;}
  #enc-overlay .enc-titlecard{position:absolute;left:0;right:0;top:34%;text-align:center;color:#fff;z-index:4;transition:opacity 1.1s ease;}
  #enc-overlay .enc-titlecard.fade{opacity:0;}
  #enc-overlay .enc-titlecard h2{font-size:36px;letter-spacing:.16em;margin:0;text-shadow:0 2px 26px rgba(0,0,0,.95);}
  #enc-overlay .enc-titlecard p{font-size:13px;letter-spacing:.13em;opacity:.88;margin-top:12px;}
  #enc-overlay .enc-result{position:absolute;left:0;right:0;bottom:8vh;z-index:4;max-width:730px;margin:0 auto;padding:0 28px;text-align:center;color:#eef5ff;opacity:0;transform:translateY(16px);transition:opacity 1.2s ease,transform 1.2s ease;pointer-events:none;}
  #enc-overlay.show-result .enc-result{opacity:1;transform:translateY(0);}
  #enc-overlay .enc-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.2em;color:#9fd2ff;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #enc-overlay .enc-result p{margin:0;font-size:15px;line-height:1.65;text-shadow:0 2px 14px rgba(0,0,0,.95);}
  #enc-overlay .enc-skip{position:absolute;top:22px;right:24px;z-index:5;padding:9px 16px;border-radius:999px;font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#d6ecff;cursor:pointer;background:rgba(8,14,24,.6);border:1px solid rgba(120,185,235,.4);backdrop-filter:blur(6px);}
  #enc-overlay .enc-skip:hover{color:#fff;border-color:rgba(150,205,255,.8);}
  @media (max-width:640px){#enc-overlay .enc-titlecard h2{font-size:23px}#enc-overlay .enc-row b{font-size:18px}}
  `;
  document.head.appendChild(s);
}
