/**
 * Apollo 11 — the first crewed landing on the Moon (1969).
 *
 * A button appears when the Moon is focused. The overlay runs its own scene:
 * the Lunar Module descends toward the grey, cratered surface, its descent
 * engine kicking up dust, and settles at Tranquility Base under a black sky.
 * A HUD ticks the altitude and velocity down through the final approach. It
 * resolves to the story: 20 July 1969, the first humans to stand on another
 * world — "one small step".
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
  watch: () => (isES() ? 'VER ALUNIZAJE DEL APOLO 11' : 'WATCH APOLLO 11 LANDING'),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  alt: () => (isES() ? 'ALTITUD' : 'ALTITUDE'),
  vel: () => (isES() ? 'VELOCIDAD' : 'VELOCITY'),
  title: () => 'APOLLO 11',
  subtitle: () => (isES() ? 'Base Tranquilidad · 20 de julio de 1969' : 'Tranquility Base · 20 July 1969'),
  phases: () => (isES() ? ['APROXIMACIÓN FINAL', 'TOMA DE CONTACTO', 'MOTOR APAGADO', 'BASE TRANQUILIDAD'] : ['FINAL APPROACH', 'CONTACT', 'ENGINE STOP', 'TRANQUILITY BASE']),
  resultTitle: () => (isES() ? 'EL ÁGUILA HA ALUNIZADO' : 'THE EAGLE HAS LANDED'),
  result: () =>
    isES()
      ? 'Los primeros seres humanos en pisar otro mundo. «Un pequeño paso para el hombre, un gran salto para la humanidad». Las huellas siguen ahí: no hay viento que las borre.'
      : 'The first humans to set foot on another world. "One small step for man, one giant leap for mankind." The footprints are still there — there is no wind to erase them.',
  caption: () =>
    isES()
      ? 'Quedaban solo ~25 segundos de combustible cuando Armstrong se posó. NASA.'
      : 'Only ~25 seconds of fuel remained when Armstrong touched down. NASA.',
};

let running = false;
let autoOffered = false;

export function initApollo(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initApollo, 400);
    return;
  }
  injectStyles();
  const btn = document.createElement('button');
  btn.id = 'apollo-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="apb-ico">▼</span><span class="apb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isMoon = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'moon');
  };
  const refresh = () => {
    btn.querySelector('.apb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isMoon() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isMoon() && !running && !autoOffered) {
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
  document.getElementById('apollo-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'apollo-overlay';
  root.innerHTML = `
    <canvas class="ap-canvas"></canvas>
    <div class="ap-vignette"></div>
    <div class="ap-hud">
      <div class="ap-phase"></div>
      <div class="ap-gauges">
        <div class="ap-gauge"><label>${T.alt()}</label><b class="ap-alt">300 m</b></div>
        <div class="ap-gauge"><label>${T.vel()}</label><b class="ap-vel">15 m/s</b></div>
      </div>
    </div>
    <div class="ap-result">
      <h3>${T.resultTitle()}</h3>
      <p class="ap-rt">${T.result()}</p>
      <p class="ap-cap">${T.caption()}</p>
    </div>
    <div class="ap-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="ap-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.ap-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.ap-phase') as HTMLElement;
  const altEl = root.querySelector('.ap-alt') as HTMLElement;
  const velEl = root.querySelector('.ap-vel') as HTMLElement;
  const skipBtn = root.querySelector('.ap-skip') as HTMLButtonElement;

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
  setTimeout(() => root.querySelector('.ap-titlecard')!.classList.add('fade'), 2500);

  const phases = T.phases();
  const DURATION = 8.4;
  const start = performance.now();
  let raf = 0;
  let done = false;

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    const eased = p * p * (3 - 2 * p);
    S.update(eased, t);
    renderer.render(S.scene, S.camera);

    const altM = Math.max(0, 300 * (1 - eased));
    altEl.textContent = altM > 1 ? `${Math.round(altM)} m` : `0 m`;
    const v = eased < 0.95 ? Math.max(0, 15 * (1 - eased)) : 0;
    velEl.textContent = `${v < 1 ? v.toFixed(1) : Math.round(v)} m/s`;
    const phase = eased < 0.7 ? phases[0] : eased < 0.9 ? phases[1] : eased < 0.98 ? phases[2] : phases[3];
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
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'moon')
        document.getElementById('apollo-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

function buildScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000); // airless black sky

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  camera.position.set(5, 3, 8);
  camera.lookAt(0, 2, 0);

  scene.add(new THREE.AmbientLight(0x30343c, 0.5));
  const sun = new THREE.DirectionalLight(0xfff6ea, 2.4); // harsh, raking sunlight
  sun.position.set(-8, 5, 6);
  scene.add(sun);

  // starfield
  const starGeo = new THREE.BufferGeometry();
  const sN = 900;
  const sp = new Float32Array(sN * 3);
  for (let i = 0; i < sN; i++) {
    const r = 200 + Math.random() * 200;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(Math.random() * 2 - 1);
    sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sp[i * 3 + 1] = Math.abs(r * Math.sin(ph) * Math.sin(th));
    sp[i * 3 + 2] = r * Math.cos(ph);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcfd8e8, size: 1.2, sizeAttenuation: false })));

  // ground (grey regolith)
  const groundTex = makeMoonGround();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, metalness: 0, color: 0x9a948c })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -6;
  scene.add(ground);

  // ---- Lunar Module ----
  const lm = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a94e, metalness: 0.6, roughness: 0.5, emissive: 0x241a08 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xbfb9ad, metalness: 0.6, roughness: 0.5, emissive: 0x1a1812 });
  // descent stage (octagonal box)
  const descent = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.7, 8), gold);
  lm.add(descent);
  // ascent stage (angular cabin)
  const ascent = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.7, 8), silver);
  ascent.position.y = 0.7;
  lm.add(ascent);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), silver);
  cabin.position.y = 1.1;
  lm.add(cabin);
  // descent engine bell
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.35, 0.5, 12), silver);
  bell.position.y = -0.55;
  lm.add(bell);
  // legs
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), silver);
    leg.position.set(Math.cos(a) * 0.9, -0.7, Math.sin(a) * 0.9);
    leg.rotation.z = -Math.cos(a) * 0.5;
    leg.rotation.x = Math.sin(a) * 0.5;
    lm.add(leg);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10), silver);
    pad.position.set(Math.cos(a) * 1.5, -1.45, Math.sin(a) * 1.5);
    lm.add(pad);
  }
  lm.position.y = 8;
  scene.add(lm);

  // engine plume + dust
  const plume = new THREE.Mesh(
    new THREE.ConeGeometry(0.3, 1.4, 14),
    new THREE.MeshBasicMaterial({ color: 0xaad0ff, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  plume.position.y = -1.3;
  plume.rotation.x = Math.PI;
  lm.add(plume);

  const DUST = 700;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST * 3);
  const dustVel: number[] = [];
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = dustPos[i * 3 + 1] = dustPos[i * 3 + 2] = 0;
    const a = Math.random() * Math.PI * 2;
    const r = 2 + Math.random() * 10;
    dustVel.push(Math.cos(a) * r, 0.1 + Math.random() * 0.6, Math.sin(a) * r); // low flat spray (no air)
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xbdb4a6, size: 0.1, map: makeDot(), transparent: true, opacity: 0, depthWrite: false }));
  dust.visible = false;
  scene.add(dust);
  let touchT = -1;

  const update = (eased: number, t: number) => {
    const y = 8 - eased * 13.5; // -> ~ -5.5 (pads on ground at y=-6)
    lm.position.y = y;
    lm.position.x = Math.sin(t * 0.4) * 0.2 * (1 - eased);
    lm.rotation.y = 0.3;

    if (lm.position.y <= -5.5 && touchT < 0) {
      touchT = 0;
      lm.position.y = -5.5;
      dust.visible = true;
      dust.position.set(lm.position.x, -5.9, 0);
    }
    if (touchT >= 0) {
      touchT += 0.016;
      lm.position.y = -5.5;
      plume.visible = false;
      const pos = dustGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < DUST; i++) {
        pos[i * 3] = dustVel[i * 3] * touchT;
        pos[i * 3 + 1] = Math.max(0, dustVel[i * 3 + 1] * touchT - 0.3 * touchT * touchT);
        pos[i * 3 + 2] = dustVel[i * 3 + 2] * touchT;
      }
      dustGeo.attributes.position.needsUpdate = true;
      (dust.material as any).opacity = Math.min(0.6, touchT * 2) * Math.max(0, 1 - touchT / 3);
    } else {
      (plume.material as any).opacity = 0.2 + Math.random() * 0.2;
      plume.scale.y = 0.85 + Math.random() * 0.4;
    }

    const focusY = touchT >= 0 ? -5 : lm.position.y;
    camera.position.set(5 - eased * 1.5, Math.max(-3, 3 - eased * 4.5), 8 - eased * 2);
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

function makeMoonGround(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8c877e';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 12;
    const dark = Math.random() < 0.5;
    g.beginPath();
    g.fillStyle = dark ? `rgba(60,56,50,${0.06 + Math.random() * 0.12})` : `rgba(178,172,160,${0.05 + Math.random() * 0.1})`;
    g.ellipse(x, y, r, r * 0.7, Math.random() * 6.28, 0, 6.28);
    g.fill();
  }
  // small craters
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 4 + Math.random() * 14;
    g.beginPath();
    g.strokeStyle = 'rgba(60,56,50,0.4)';
    g.lineWidth = 1.5;
    g.arc(x, y, r, 0, 6.28);
    g.stroke();
    g.beginPath();
    g.fillStyle = 'rgba(180,174,162,0.15)';
    g.arc(x - r * 0.2, y - r * 0.2, r * 0.6, 0, 6.28);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

function makeDot(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(200,192,178,0.9)');
  grad.addColorStop(1, 'rgba(200,192,178,0)');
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
  #apollo-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#dfe6ef;
    background:linear-gradient(180deg,rgba(26,28,34,.92),rgba(12,13,16,.94));
    border:1px solid rgba(190,200,215,.4);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #apollo-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #apollo-btn:hover{color:#fff;border-color:rgba(215,222,235,.8);}
  #apollo-btn .apb-ico{font-size:11px;opacity:.85;animation:apbobb 1.8s ease-in-out infinite;}
  #apollo-btn.pulse{animation:appulse 1.1s ease-in-out infinite;}
  @keyframes apbobb{0%,100%{transform:translateY(-1px)}50%{transform:translateY(2px)}}
  @keyframes appulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(200,210,225,.45)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(200,210,225,0)}}

  #apollo-overlay{position:fixed;inset:0;z-index:200;background:#000;opacity:0;transition:opacity .55s ease;}
  #apollo-overlay.visible{opacity:1;}
  #apollo-overlay .ap-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #apollo-overlay .ap-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 46%,transparent 58%,rgba(0,0,0,.72) 100%);}
  #apollo-overlay .ap-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#e6ecf4;background:linear-gradient(0deg,rgba(0,0,0,.72),transparent);transition:opacity .6s;}
  #apollo-overlay.show-result .ap-hud{opacity:0;}
  #apollo-overlay .ap-phase{font-size:13px;letter-spacing:.3em;opacity:.95;margin-bottom:12px;text-shadow:0 1px 8px rgba(0,0,0,.9);}
  #apollo-overlay .ap-gauges{display:flex;gap:34px;}
  #apollo-overlay .ap-gauge label{display:block;font-size:10px;letter-spacing:.22em;opacity:.6;margin-bottom:4px;}
  #apollo-overlay .ap-gauge b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.8);}

  #apollo-overlay .ap-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #apollo-overlay .ap-titlecard.fade{opacity:0;}
  #apollo-overlay .ap-titlecard h2{font-size:46px;letter-spacing:.3em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.9);}
  #apollo-overlay .ap-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #apollo-overlay .ap-result{position:absolute;left:0;right:0;bottom:7vh;z-index:3;max-width:680px;margin:0 auto;padding:0 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#eef2f8;opacity:0;transform:translateY(16px);
    transition:opacity 1s ease,transform 1s ease;pointer-events:none;}
  #apollo-overlay.show-result .ap-result{opacity:1;transform:translateY(0);}
  #apollo-overlay .ap-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.3em;color:#cfe0ff;text-shadow:0 2px 14px rgba(0,0,0,.9);}
  #apollo-overlay .ap-result .ap-rt{margin:0 0 9px;font-size:15px;line-height:1.6;text-shadow:0 2px 12px rgba(0,0,0,.9);}
  #apollo-overlay .ap-result .ap-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #apollo-overlay .ap-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#dfe6ef;cursor:pointer;
    background:rgba(12,13,16,.7);border:1px solid rgba(190,200,215,.35);backdrop-filter:blur(6px);}
  #apollo-overlay .ap-skip:hover{color:#fff;border-color:rgba(215,222,235,.75);}
  @media (max-width:640px){#apollo-overlay .ap-titlecard h2{font-size:30px}#apollo-overlay .ap-gauge b{font-size:20px}}
  `;
  document.head.appendChild(s);
}
