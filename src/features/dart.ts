/**
 * DART impact sequence — the Double Asteroid Redirection Test.
 *
 * A button appears when the Didymos system is focused. It opens a full-screen
 * overlay with its own three.js scene: the DART spacecraft (bus + two long
 * roll-out solar arrays) streaks toward the rocky moonlet Dimorphos while a HUD
 * counts down range and holds the 6.1 km/s closing speed. At contact the craft
 * vanishes in a white flash and an ejecta plume erupts — thousands of debris
 * particles blasted outward — then the scene settles into the mission's result:
 * humanity's first planetary-defense test, 26 Sep 2022, which shortened
 * Dimorphos's orbit by 32 minutes.
 *
 * Self-contained like the Venera sequence: owns its scene, only reads
 * window.HELIOS_APP for the reactive "which body is selected" state.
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
  watch: () => (isES() ? 'VER IMPACTO DART' : 'WATCH DART IMPACT'),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  range: () => (isES() ? 'DISTANCIA' : 'RANGE'),
  speed: () => (isES() ? 'VELOCIDAD DE CIERRE' : 'CLOSING SPEED'),
  title: () => 'DART',
  subtitle: () =>
    isES()
      ? 'Prueba de Redirección del Asteroide Doble · 26 de septiembre de 2022'
      : 'Double Asteroid Redirection Test · 26 September 2022',
  phases: () =>
    isES()
      ? ['APROXIMACIÓN', 'FASE TERMINAL', 'SEÑAL PERDIDA']
      : ['APPROACH', 'TERMINAL PHASE', 'SIGNAL LOST'],
  resultTitle: () => (isES() ? 'IMPACTO CONFIRMADO' : 'IMPACT CONFIRMED'),
  result: () =>
    isES()
      ? 'La primera prueba de defensa planetaria de la humanidad. El golpe acortó la órbita de Dimorphos alrededor de Didymos en 32 minutos.'
      : "Humanity's first planetary-defense test. The strike shortened Dimorphos's orbit around Didymos by 32 minutes.",
  caption: () =>
    isES()
      ? 'DART impactó a 6,1 km/s. Nunca antes habíamos movido un cuerpo celeste a propósito.'
      : 'DART hit at 6.1 km/s — the first time we ever moved a celestial body on purpose.',
};

let running = false;
let autoOffered = false;

const DIDYMOS_IDS = new Set(['didymos', 'dimorphos']);

export function initDart(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initDart, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'dart-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="db-ico">✦</span><span class="db-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openDartSequence());
  document.body.appendChild(btn);

  const onDidymos = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && DIDYMOS_IDS.has(sel.def.id));
  };
  const refresh = () => {
    btn.querySelector('.db-tx')!.textContent = T.watch();
    btn.classList.toggle('show', onDidymos() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && onDidymos() && !running && !autoOffered) {
      autoOffered = true;
      btn.classList.add('pulse');
      setTimeout(() => btn.classList.remove('pulse'), 4000);
    }
  });
  refresh();
}

export function openDartSequence(): void {
  if (running) return;
  running = true;
  document.getElementById('dart-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'dart-overlay';
  root.innerHTML = `
    <canvas class="do-canvas"></canvas>
    <div class="do-flash"></div>
    <div class="do-vignette"></div>
    <div class="do-hud">
      <div class="do-phase"></div>
      <div class="do-gauges">
        <div class="do-gauge"><label>${T.range()}</label><b class="do-range">920 km</b></div>
        <div class="do-gauge"><label>${T.speed()}</label><b class="do-speed">6.14 km/s</b></div>
      </div>
      <div class="do-reticle"><span></span><span></span><span></span><span></span></div>
    </div>
    <div class="do-result">
      <h3>${T.resultTitle()}</h3>
      <p class="do-rt">${T.result()}</p>
      <p class="do-cap">${T.caption()}</p>
    </div>
    <div class="do-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="do-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.do-canvas') as HTMLCanvasElement;
  const flash = root.querySelector('.do-flash') as HTMLElement;
  const phaseEl = root.querySelector('.do-phase') as HTMLElement;
  const rangeEl = root.querySelector('.do-range') as HTMLElement;
  const speedEl = root.querySelector('.do-speed') as HTMLElement;
  const skipBtn = root.querySelector('.do-skip') as HTMLButtonElement;

  const S = buildImpactScene();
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
  setTimeout(() => root.querySelector('.do-titlecard')!.classList.add('fade'), 2400);

  const phases = T.phases();
  const DURATION = 6.6;
  const start = performance.now();
  let raf = 0;
  let impacted = false;

  const doImpact = () => {
    if (impacted) return;
    impacted = true;
    phaseEl.textContent = phases[2];
    S.impact();
    flash.classList.add('go');
    root.classList.add('impacted');
    setTimeout(() => root.classList.add('show-result'), 1300);
    setTimeout(() => (skipBtn.textContent = `${T.close()} ✕`), 1300);
  };

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    const eased = Math.pow(p, 1.8); // accelerate into the target

    S.update(eased, t, impacted);
    renderer.render(S.scene, S.camera);

    if (!impacted) {
      const rangeKm = 920 * (1 - eased);
      rangeEl.textContent = rangeKm > 10 ? `${Math.round(rangeKm)} km` : `${(rangeKm * 1000).toFixed(0)} m`;
      speedEl.textContent = `${(6.14).toFixed(2)} km/s`;
      const phase = eased < 0.72 ? phases[0] : phases[1];
      if (phaseEl.textContent !== phase) phaseEl.textContent = phase;
      root.querySelector('.do-reticle')!.classList.toggle('lock', eased > 0.72);
    }

    if (p >= 1 && !impacted) doImpact();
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
      const app = (window as any).HELIOS_APP;
      const sel = app?.state?.get('selected');
      if (sel?.def && DIDYMOS_IDS.has(sel.def.id)) document.getElementById('dart-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

function buildImpactScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060a);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  camera.position.set(0, 1.4, 12.5);
  camera.lookAt(0, -0.3, -6);

  scene.add(new THREE.AmbientLight(0x404862, 0.55));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
  sun.position.set(-6, 4, 10);
  scene.add(sun);

  // Starfield
  const starGeo = new THREE.BufferGeometry();
  const starN = 1400;
  const sp = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) {
    const r = 300 + Math.random() * 400;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(Math.random() * 2 - 1);
    sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sp[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    sp[i * 3 + 2] = r * Math.cos(ph);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xcfd8e8, size: 1.4, sizeAttenuation: false })
  );
  scene.add(stars);

  // ---- Dimorphos (irregular rubble-pile moonlet) ----
  const astGeo = new THREE.IcosahedronGeometry(3.4, 5);
  deform(astGeo, 0.42);
  const astTex = makeRockTexture();
  const asteroid = new THREE.Mesh(
    astGeo,
    new THREE.MeshStandardMaterial({ map: astTex, roughness: 1, metalness: 0, color: 0x9a9088 })
  );
  asteroid.position.set(0.2, -0.3, -16); // a distinct moonlet ahead; approach brings it nearer
  asteroid.rotation.set(0.5, 0.3, 0.1);
  scene.add(asteroid);

  // ---- DART spacecraft (bus + two long solar arrays) ----
  const dart = new THREE.Group();
  const busMat = new THREE.MeshStandardMaterial({ color: 0xc9c2b4, metalness: 0.5, roughness: 0.5, emissive: 0x201c14 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x24406e, metalness: 0.3, roughness: 0.5, emissive: 0x0a1428 });
  const bus = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.9), busMat);
  dart.add(bus);
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, 0.9), panelMat);
    panel.position.x = s * 3.15;
    dart.add(panel);
    // panel grid lines
    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 0.06), busMat);
    frame.position.set(s * 3.15, 0, 0);
    dart.add(frame);
  }
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), busMat);
  antenna.rotation.x = Math.PI / 2;
  antenna.position.z = 0.7;
  dart.add(antenna);
  dart.position.set(-0.3, 0.4, 6);
  dart.scale.setScalar(0.8);
  scene.add(dart);

  // ---- Flash sprite + ejecta particles (hidden until impact) ----
  const dotTex = makeDotTexture();
  const flashSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: dotTex, color: 0xfff4e0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  flashSprite.scale.setScalar(0.1);
  flashSprite.visible = false;
  scene.add(flashSprite);

  const EJ = 2600;
  const ejGeo = new THREE.BufferGeometry();
  const ejPos = new Float32Array(EJ * 3);
  const ejVel: number[] = [];
  for (let i = 0; i < EJ; i++) {
    ejPos[i * 3] = ejPos[i * 3 + 1] = ejPos[i * 3 + 2] = 0;
    // cone of ejecta, biased back toward the camera (retrograde splash)
    const dir = new THREE.Vector3(
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 2,
      Math.random() * 1.4 + 0.2
    ).normalize();
    const sp2 = 4 + Math.random() * 20;
    ejVel.push(dir.x * sp2, dir.y * sp2, dir.z * sp2);
  }
  ejGeo.setAttribute('position', new THREE.BufferAttribute(ejPos, 3));
  const ejecta = new THREE.Points(
    ejGeo,
    new THREE.PointsMaterial({
      color: 0xe8ddc8, size: 0.09, map: dotTex, transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.NormalBlending,
    })
  );
  ejecta.visible = false;
  scene.add(ejecta);

  let impactT = -1;
  const impactPos = new THREE.Vector3();

  const impact = () => {
    impactT = 0;
    impactPos.copy(dart.position);
    flashSprite.position.copy(impactPos);
    flashSprite.visible = true;
    ejecta.position.copy(impactPos);
    ejecta.visible = true;
    dart.visible = false;
  };

  const update = (eased: number, t: number, impacted: boolean) => {
    stars.rotation.y = t * 0.004;
    asteroid.rotation.y += 0.0015;

    if (!impacted) {
      // Dimorphos drifts a little nearer but stays a distinct moonlet ahead.
      asteroid.position.z = -16 + eased * 9.5; // -> ~ -6.5
      asteroid.position.x = 0.2 - eased * 0.2;
      // Near surface point (toward camera) that DART will strike.
      const nearZ = asteroid.position.z + 3.0;
      // DART streaks away from us toward the strike point, shrinking with distance.
      dart.position.x = -0.3 + eased * 0.4;
      dart.position.y = 0.4 - eased * 0.5;
      dart.position.z = 6 + eased * (nearZ - 6);
      dart.lookAt(asteroid.position);
      dart.rotation.z = Math.sin(t * 3) * 0.04;
      dart.scale.setScalar(0.8 - eased * 0.3);
      // Camera holds back for the third-person "interceptor" view, easing in slightly.
      camera.position.set(0 - eased * 0.4, 1.4 - eased * 0.5, 12.5 - eased * 1.6);
      camera.lookAt(asteroid.position.x, asteroid.position.y, asteroid.position.z);
    } else {
      impactT += 0.016;
      // Flash bloom at the strike point.
      const fl = Math.max(0, 1 - impactT / 0.55);
      (flashSprite.material as any).opacity = fl;
      flashSprite.scale.setScalar(0.3 + impactT * 10);
      if (fl <= 0.001) flashSprite.visible = false;
      // Ejecta plume erupts from the strike point, biased back toward the camera.
      const pos = ejGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < EJ; i++) {
        pos[i * 3] = ejVel[i * 3] * impactT;
        pos[i * 3 + 1] = ejVel[i * 3 + 1] * impactT + 0.6 * impactT * impactT;
        pos[i * 3 + 2] = ejVel[i * 3 + 2] * impactT;
      }
      ejGeo.attributes.position.needsUpdate = true;
      (ejecta.material as any).opacity = Math.min(0.9, impactT * 4) * Math.max(0, 1 - impactT / 6);
      (ejecta.material as any).size = 0.07 + impactT * 0.02;
      // The struck moonlet recoils and spins up a touch.
      asteroid.rotation.y += 0.003;
      asteroid.position.z -= 0.015;
      // Camera eases back to reveal the whole plume.
      camera.position.z += 0.05;
      camera.position.y += 0.012;
      camera.lookAt(asteroid.position.x, asteroid.position.y, asteroid.position.z);
    }
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) {
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
          m.map?.dispose?.();
          m.dispose?.();
        });
      }
    });
    astTex.dispose();
  };

  return { scene, camera, update, impact, dispose };
}

/** Lumpy deform for an icosphere -> rubble-pile asteroid. */
function deform(geo: THREE.BufferGeometry, amp: number): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const axes = Array.from({ length: 6 }, () => ({
    a: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
    f: 1.2 + Math.random() * 2.4,
    p: Math.random() * 6.28,
  }));
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.clone().normalize();
    let b = 0;
    for (const o of axes) b += (amp / axes.length) * Math.sin(d.dot(o.a) * o.f * 2.2 + o.p);
    const s = 1 + b;
    pos.setXYZ(i, v.x * s * (1 + 0.1 * d.x * d.x), v.y * s, v.z * s);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function makeDotTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(240,228,205,0.85)');
  grad.addColorStop(1, 'rgba(240,228,205,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(24, 24, 24, 0, 6.28);
  g.fill();
  return new THREE.CanvasTexture(c);
}

function makeRockTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8c8279';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1.5 + Math.random() * 10;
    const dark = Math.random() < 0.5;
    g.beginPath();
    g.fillStyle = dark ? `rgba(60,54,48,${0.06 + Math.random() * 0.12})` : `rgba(180,172,160,${0.05 + Math.random() * 0.1})`;
    g.ellipse(x, y, r, r * (0.6 + Math.random() * 0.5), Math.random() * 6.28, 0, 6.28);
    g.fill();
  }
  // scattered boulders — kept a neutral grey-brown (Dimorphos is a dark rubble pile)
  for (let i = 0; i < 150; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 3 + Math.random() * 9;
    const base = 96 + Math.random() * 54;
    g.beginPath();
    g.fillStyle = `rgba(${base | 0},${(base * 0.95) | 0},${(base * 0.88) | 0},0.45)`;
    g.arc(x, y, r, 0, 6.28);
    g.fill();
    g.strokeStyle = 'rgba(44,38,30,0.4)';
    g.lineWidth = 1;
    g.stroke();
    // a soft highlight to give the boulder form
    g.beginPath();
    g.fillStyle = 'rgba(210,200,184,0.18)';
    g.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, 6.28);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #dart-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#bfe0ff;
    background:linear-gradient(180deg,rgba(16,30,52,.92),rgba(8,14,26,.94));
    border:1px solid rgba(120,180,255,.45);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5),inset 0 0 18px rgba(90,150,255,.12);backdrop-filter:blur(6px);}
  #dart-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #dart-btn:hover{color:#fff;border-color:rgba(160,205,255,.8);box-shadow:0 8px 30px rgba(0,0,0,.55),inset 0 0 22px rgba(110,170,255,.22);}
  #dart-btn .db-ico{font-size:12px;opacity:.9;}
  #dart-btn.pulse{animation:dpulse 1.1s ease-in-out infinite;}
  @keyframes dpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(110,170,255,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(110,170,255,0)}}

  #dart-overlay{position:fixed;inset:0;z-index:200;background:#05060a;opacity:0;transition:opacity .55s ease;}
  #dart-overlay.visible{opacity:1;}
  #dart-overlay .do-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #dart-overlay .do-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;}
  #dart-overlay .do-flash.go{animation:dflash 1.1s ease-out forwards;}
  @keyframes dflash{0%{opacity:0}8%{opacity:.95}100%{opacity:0}}
  #dart-overlay .do-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 46%,transparent 56%,rgba(2,3,6,.72) 100%);}
  #dart-overlay .do-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#cfe4ff;
    background:linear-gradient(0deg,rgba(4,6,12,.8),transparent);transition:opacity .6s;}
  #dart-overlay.impacted .do-hud{opacity:0;}
  #dart-overlay .do-phase{font-size:13px;letter-spacing:.3em;opacity:.9;margin-bottom:12px;text-shadow:0 1px 8px rgba(0,0,0,.8);}
  #dart-overlay .do-gauges{display:flex;gap:34px;}
  #dart-overlay .do-gauge label{display:block;font-size:10px;letter-spacing:.22em;opacity:.6;margin-bottom:4px;}
  #dart-overlay .do-gauge b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.7);}
  #dart-overlay .do-reticle{position:absolute;left:50%;top:46%;width:150px;height:150px;transform:translate(-50%,-50%);
    opacity:.35;transition:opacity .3s,width .5s,height .5s;}
  #dart-overlay .do-reticle.lock{opacity:.95;width:108px;height:108px;}
  #dart-overlay .do-reticle span{position:absolute;width:22px;height:22px;border:2px solid #7fd0ff;}
  #dart-overlay .do-reticle span:nth-child(1){left:0;top:0;border-right:0;border-bottom:0;}
  #dart-overlay .do-reticle span:nth-child(2){right:0;top:0;border-left:0;border-bottom:0;}
  #dart-overlay .do-reticle span:nth-child(3){left:0;bottom:0;border-right:0;border-top:0;}
  #dart-overlay .do-reticle span:nth-child(4){right:0;bottom:0;border-left:0;border-top:0;}
  #dart-overlay.impacted .do-reticle{opacity:0;}

  #dart-overlay .do-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #dart-overlay .do-titlecard.fade{opacity:0;}
  #dart-overlay .do-titlecard h2{font-size:52px;letter-spacing:.34em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.8);}
  #dart-overlay .do-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #dart-overlay .do-result{position:absolute;left:0;right:0;bottom:7vh;z-index:3;max-width:640px;margin:0 auto;padding:0 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#dceaff;opacity:0;transform:translateY(16px);
    transition:opacity 1s ease,transform 1s ease;pointer-events:none;}
  #dart-overlay.show-result .do-result{opacity:1;transform:translateY(0);}
  #dart-overlay .do-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.34em;color:#9fd0ff;text-shadow:0 2px 14px rgba(0,0,0,.8);}
  #dart-overlay .do-result .do-rt{margin:0 0 9px;font-size:15px;line-height:1.55;text-shadow:0 2px 12px rgba(0,0,0,.85);}
  #dart-overlay .do-result .do-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #dart-overlay .do-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#bfe0ff;cursor:pointer;
    background:rgba(8,14,26,.7);border:1px solid rgba(120,180,255,.35);backdrop-filter:blur(6px);}
  #dart-overlay .do-skip:hover{color:#fff;border-color:rgba(160,205,255,.75);}
  @media (max-width:640px){#dart-overlay .do-titlecard h2{font-size:34px}
    #dart-overlay .do-gauge b{font-size:20px}}
  `;
  document.head.appendChild(s);
}
