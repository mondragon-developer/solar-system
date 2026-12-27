/**
 * Perseverance "seven minutes of terror" — the sky-crane landing on Mars.
 *
 * A button appears when Mars is focused. The overlay runs its own scene: the
 * descent stage fires its retrorockets, lowers the Perseverance rover on cables
 * toward Jezero Crater, sets it down in a cloud of dust, cuts the bridle and
 * flies away — while a HUD ticks through the terror. It resolves to the story:
 * 18 Feb 2021, a car-sized rover hunting for ancient life, that also carried
 * Ingenuity, the first aircraft to fly on another world.
 *
 * Standalone module like the other mission animations.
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

const T = {
  watch: () => (isES() ? 'VER ATERRIZAJE DE PERSEVERANCE' : 'WATCH PERSEVERANCE LANDING'),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  alt: () => (isES() ? 'ALTITUD' : 'ALTITUDE'),
  vel: () => (isES() ? 'VELOCIDAD' : 'VELOCITY'),
  title: () => 'PERSEVERANCE',
  subtitle: () =>
    isES() ? 'Aterrizaje en el cráter Jezero · 18 de febrero de 2021' : 'Landing in Jezero Crater · 18 February 2021',
  phases: () =>
    isES()
      ? ['DESCENSO PROPULSADO', 'MANIOBRA DE LA GRÚA AÉREA', 'ROVER DESPLEGADO', 'CONTACTO']
      : ['POWERED DESCENT', 'SKY-CRANE MANEUVER', 'ROVER LOWERED', 'TOUCHDOWN'],
  resultTitle: () => (isES() ? 'ATERRIZAJE CONFIRMADO' : 'TOUCHDOWN CONFIRMED'),
  result: () =>
    isES()
      ? 'Tras «siete minutos de terror», un rover del tamaño de un auto se posó en un antiguo delta fluvial a buscar señales de vida microbiana — y trajo a Ingenuity, el primer aparato en volar en otro mundo.'
      : 'After "seven minutes of terror", a car-sized rover set down in an ancient river delta to hunt for signs of microbial life — and carried Ingenuity, the first aircraft to fly on another world.',
  caption: () =>
    isES()
      ? 'La grúa aérea bajó el rover con cables y voló lejos para no levantar polvo sobre él. NASA/JPL.'
      : 'The sky crane lowered the rover on cables, then flew off so its rockets would not blast dust over it. NASA/JPL.',
};

let running = false;
let autoOffered = false;

export function initPerseverance(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initPerseverance, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'psv-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="pb-ico">▼</span><span class="pb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isMars = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'mars');
  };
  const refresh = () => {
    btn.querySelector('.pb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isMars() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isMars() && !running && !autoOffered) {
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
  document.getElementById('psv-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'psv-overlay';
  root.innerHTML = `
    <canvas class="pv-canvas"></canvas>
    <div class="pv-vignette"></div>
    <div class="pv-hud">
      <div class="pv-phase"></div>
      <div class="pv-gauges">
        <div class="pv-gauge"><label>${T.alt()}</label><b class="pv-alt">1,200 m</b></div>
        <div class="pv-gauge"><label>${T.vel()}</label><b class="pv-vel">22 m/s</b></div>
      </div>
    </div>
    <div class="pv-result">
      <h3>${T.resultTitle()}</h3>
      <p class="pv-rt">${T.result()}</p>
      <p class="pv-cap">${T.caption()}</p>
    </div>
    <div class="pv-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="pv-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.pv-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.pv-phase') as HTMLElement;
  const altEl = root.querySelector('.pv-alt') as HTMLElement;
  const velEl = root.querySelector('.pv-vel') as HTMLElement;
  const skipBtn = root.querySelector('.pv-skip') as HTMLButtonElement;

  const S = buildScene();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    S.camera.aspect = w / h;
    S.camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.pv-titlecard')!.classList.add('fade'), 2500);

  const phases = T.phases();
  const DURATION = 8.6;
  const start = performance.now();
  let raf = 0;
  let done = false;

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    const eased = p * p * (3 - 2 * p);
    S.update(eased, t);
    renderer.render(S.scene, S.camera);

    const altM = Math.max(0, 1200 * (1 - eased) - (eased > 0.8 ? 0 : 0));
    altEl.textContent = altM > 1 ? `${Math.round(altM)} m` : `0 m`;
    const vel = eased < 0.9 ? Math.max(0.1, 22 * (1 - eased)) : 0;
    velEl.textContent = `${vel < 1 ? vel.toFixed(1) : Math.round(vel)} m/s`;
    const phase = eased < 0.45 ? phases[0] : eased < 0.72 ? phases[1] : eased < 0.95 ? phases[2] : phases[3];
    if (phaseEl.textContent !== phase) phaseEl.textContent = phase;

    if (p >= 1 && !done) {
      done = true;
      root.classList.add('show-result');
      setTimeout(() => (skipBtn.textContent = `${T.close()} ✕`), 300);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      S.dispose();
      renderer.dispose();
      root.remove();
      running = false;
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'mars')
        document.getElementById('psv-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

function buildScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc8a070); // butterscotch Mars sky
  scene.fog = new THREE.FogExp2(0xcaa478, 0.012);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  camera.position.set(5, 3.5, 9);
  camera.lookAt(0, 2, 0);

  scene.add(new THREE.HemisphereLight(0xffe0b0, 0x7a4a24, 1.1));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.3);
  sun.position.set(6, 10, 5);
  scene.add(sun);

  // ---- Mars ground (Jezero) ----
  const groundTex = makeMarsGround();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -6;
  scene.add(ground);

  // ---- Descent stage (sky crane) ----
  const crane = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xb8b0a0, metalness: 0.5, roughness: 0.55, emissive: 0x1e1a12 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 1.6), metal);
  crane.add(deck);
  // fuel tanks
  for (const sx of [-0.7, 0.7]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.0, 14), metal);
    tank.position.set(sx, 0.4, 0);
    crane.add(tank);
  }
  // retrorocket nozzles + jets
  const jets: THREE.Mesh[] = [];
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const sx of [-1, 1]) {
    for (const sz of [-0.55, 0.55]) {
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.3, 10), metal);
      noz.position.set(sx * 0.9, -0.35, sz);
      crane.add(noz);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.4, 12), jetMat.clone());
      jet.position.set(sx * 0.9, -1.15, sz);
      jet.rotation.x = Math.PI;
      jets.push(jet);
      crane.add(jet);
    }
  }
  crane.position.y = 9;
  scene.add(crane);

  // ---- Rover (lowered on cables) ----
  const rover = new THREE.Group();
  const rbody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.5), new THREE.MeshStandardMaterial({ color: 0xcfc6b4, metalness: 0.4, roughness: 0.6, emissive: 0x1c1810 }));
  rover.add(rbody);
  // wheels
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.55, 0, 0.55]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.9 }));
      w.rotation.z = Math.PI / 2;
      w.position.set(sx, -0.34, sz);
      rover.add(w);
    }
  }
  // mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), metal);
  mast.position.set(0.3, 0.5, -0.5);
  rover.add(mast);
  scene.add(rover);

  // cables
  const cableMat = new THREE.LineBasicMaterial({ color: 0xe0d6c0, transparent: true, opacity: 0.8 });
  const cables: THREE.Line[] = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const l = new THREE.Line(g, cableMat);
    cables.push(l);
    scene.add(l);
  }
  const cableTop = [new THREE.Vector3(-0.5, -0.3, 0), new THREE.Vector3(0.5, -0.3, 0), new THREE.Vector3(0, -0.3, 0.4)];
  const cableBot = [new THREE.Vector3(-0.4, 0.25, 0), new THREE.Vector3(0.4, 0.25, 0), new THREE.Vector3(0, 0.25, 0.4)];

  // ---- Dust (kicked up at touchdown) ----
  const DUST = 900;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST * 3);
  const dustVel: number[] = [];
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = dustPos[i * 3 + 1] = dustPos[i * 3 + 2] = 0;
    const a = Math.random() * Math.PI * 2;
    const r = 1 + Math.random() * 6;
    dustVel.push(Math.cos(a) * r, 0.5 + Math.random() * 2.5, Math.sin(a) * r);
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xc8a06a, size: 0.14, map: makeDot(), transparent: true, opacity: 0, depthWrite: false }));
  dust.visible = false;
  scene.add(dust);
  let touchT = -1;

  const update = (eased: number, t: number) => {
    // The whole assembly descends; ground is fixed at y=-6, touchdown ~ rover y=-5.5.
    const topY = 9 - eased * 11; // crane goes 9 -> -2
    crane.position.y = topY;
    crane.position.x = Math.sin(t * 0.5) * 0.15 * (1 - eased);

    // Rover lowers on cables during the sky-crane phase (eased 0.45 -> 0.9).
    const lower = Math.min(1, Math.max(0, (eased - 0.45) / 0.45));
    rover.position.set(crane.position.x, topY - 1.4 - lower * 2.2, 0);
    rover.rotation.y = Math.sin(t * 0.4) * 0.05 * (1 - lower);

    // touchdown
    if (rover.position.y <= -5.5 && touchT < 0) {
      touchT = 0;
      rover.position.y = -5.5;
      dust.visible = true;
      dust.position.set(rover.position.x, -5.9, 0);
    }
    if (touchT >= 0) {
      touchT += 0.016;
      rover.position.y = -5.5;
      const pos = dustGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < DUST; i++) {
        pos[i * 3] = dustVel[i * 3] * touchT;
        pos[i * 3 + 1] = Math.max(0, dustVel[i * 3 + 1] * touchT - 1.2 * touchT * touchT);
        pos[i * 3 + 2] = dustVel[i * 3 + 2] * touchT;
      }
      dustGeo.attributes.position.needsUpdate = true;
      (dust.material as any).opacity = Math.min(0.7, touchT * 2) * Math.max(0, 1 - touchT / 3);
      // sky crane cuts cables and climbs away
      crane.position.y = -2 + touchT * 5;
      crane.position.x += 0.02;
      cables.forEach((c) => (c.visible = false));
    } else {
      // update cables between crane and rover
      cables.forEach((c, k) => {
        const top = crane.localToWorld(cableTop[k].clone());
        const bot = rover.localToWorld(cableBot[k].clone());
        (c.geometry as THREE.BufferGeometry).setFromPoints([top, bot]);
      });
    }

    // jets flicker while firing (before touchdown)
    const firing = touchT < 0;
    for (const j of jets) {
      j.visible = firing;
      (j.material as any).opacity = firing ? 0.6 + Math.random() * 0.35 : 0;
      j.scale.y = 0.8 + Math.random() * 0.5;
    }

    // Camera tracks the descent, then holds on the landed rover.
    const focusY = touchT >= 0 ? -5.2 : rover.position.y + 0.5;
    camera.position.set(5 - eased * 1.2, Math.max(-2.5, 3.5 - eased * 4) + (touchT >= 0 ? 1 : 0), 9 - eased * 2.5);
    camera.lookAt(0, focusY, 0);
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
    groundTex.dispose();
  };

  return { scene, camera, update, dispose };
}

function makeMarsGround(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9a5a30';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 12;
    const dark = Math.random() < 0.5;
    g.beginPath();
    g.fillStyle = dark ? `rgba(90,48,22,${0.06 + Math.random() * 0.12})` : `rgba(192,120,70,${0.05 + Math.random() * 0.1})`;
    g.ellipse(x, y, r, r * 0.7, Math.random() * 6.28, 0, 6.28);
    g.fill();
  }
  // scattered rocks
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 7;
    g.beginPath();
    g.fillStyle = `rgba(${70 + Math.random() * 40},${40 + Math.random() * 26},${20 + Math.random() * 18},0.5)`;
    g.arc(x, y, r, 0, 6.28);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  return tex;
}

function makeDot(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(210,170,120,0.9)');
  grad.addColorStop(1, 'rgba(210,170,120,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(16, 16, 16, 0, 6.28);
  g.fill();
  return new THREE.CanvasTexture(c);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #psv-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffcba0;
    background:linear-gradient(180deg,rgba(52,28,14,.92),rgba(28,14,6,.94));
    border:1px solid rgba(230,150,90,.45);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #psv-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #psv-btn:hover{color:#fff;border-color:rgba(240,175,120,.8);}
  #psv-btn .pb-ico{font-size:11px;opacity:.85;animation:pbobb 1.8s ease-in-out infinite;}
  #psv-btn.pulse{animation:ppulse 1.1s ease-in-out infinite;}
  @keyframes pbobb{0%,100%{transform:translateY(-1px)}50%{transform:translateY(2px)}}
  @keyframes ppulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(230,150,90,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(230,150,90,0)}}

  #psv-overlay{position:fixed;inset:0;z-index:200;background:#241307;opacity:0;transition:opacity .55s ease;}
  #psv-overlay.visible{opacity:1;}
  #psv-overlay .pv-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #psv-overlay .pv-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 44%,transparent 56%,rgba(20,8,2,.66) 100%);}
  #psv-overlay .pv-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#ffddb8;background:linear-gradient(0deg,rgba(24,10,3,.78),transparent);transition:opacity .6s;}
  #psv-overlay.show-result .pv-hud{opacity:0;}
  #psv-overlay .pv-phase{font-size:13px;letter-spacing:.3em;opacity:.95;margin-bottom:12px;text-shadow:0 1px 8px rgba(0,0,0,.8);}
  #psv-overlay .pv-gauges{display:flex;gap:34px;}
  #psv-overlay .pv-gauge label{display:block;font-size:10px;letter-spacing:.22em;opacity:.6;margin-bottom:4px;}
  #psv-overlay .pv-gauge b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.7);}

  #psv-overlay .pv-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #psv-overlay .pv-titlecard.fade{opacity:0;}
  #psv-overlay .pv-titlecard h2{font-size:44px;letter-spacing:.26em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.8);}
  #psv-overlay .pv-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #psv-overlay .pv-result{position:absolute;left:0;right:0;bottom:7vh;z-index:3;max-width:680px;margin:0 auto;padding:0 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#ffe6cc;opacity:0;transform:translateY(16px);
    transition:opacity 1s ease,transform 1s ease;pointer-events:none;}
  #psv-overlay.show-result .pv-result{opacity:1;transform:translateY(0);}
  #psv-overlay .pv-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.3em;color:#ffb780;text-shadow:0 2px 14px rgba(0,0,0,.8);}
  #psv-overlay .pv-result .pv-rt{margin:0 0 9px;font-size:15px;line-height:1.6;text-shadow:0 2px 12px rgba(0,0,0,.85);}
  #psv-overlay .pv-result .pv-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #psv-overlay .pv-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffcba0;cursor:pointer;
    background:rgba(28,14,6,.7);border:1px solid rgba(230,150,90,.35);backdrop-filter:blur(6px);}
  #psv-overlay .pv-skip:hover{color:#fff;border-color:rgba(240,175,120,.75);}
  @media (max-width:640px){#psv-overlay .pv-titlecard h2{font-size:28px}#psv-overlay .pv-gauge b{font-size:20px}}
  `;
  document.head.appendChild(s);
}
