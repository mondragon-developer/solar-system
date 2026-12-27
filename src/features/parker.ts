/**
 * Parker Solar Probe — the dive into the Sun's corona.
 *
 * A button appears when the Sun is focused. The overlay runs its own scene: the
 * Parker Solar Probe, hiding behind its heat shield, dives toward a churning,
 * glowing Sun while streamers of corona rush past. A HUD counts the range down
 * to the 6.1-million-km perihelion, the shield temperature climbing past
 * 1,300 °C and the speed to a record 690,000 km/h. It resolves to the story: the
 * fastest object humans have ever built, the first spacecraft to "touch" the Sun.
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
  watch: () => (isES() ? 'VER INMERSIÓN PARKER' : 'WATCH PARKER DIVE'),
  skip: () => (isES() ? 'Saltar' : 'Skip'),
  close: () => (isES() ? 'Cerrar' : 'Close'),
  range: () => (isES() ? 'DISTANCIA AL SOL' : 'RANGE TO SUN'),
  temp: () => (isES() ? 'ESCUDO TÉRMICO' : 'HEAT SHIELD'),
  speed: () => (isES() ? 'VELOCIDAD' : 'SPEED'),
  title: () => 'PARKER SOLAR PROBE',
  subtitle: () => (isES() ? 'Perihelio · tocando la corona del Sol' : 'Perihelion · touching the Sun’s corona'),
  phases: () => (isES() ? ['APROXIMACIÓN', 'ENTRANDO EN LA CORONA', 'PERIHELIO'] : ['APPROACH', 'ENTERING THE CORONA', 'PERIHELION']),
  resultTitle: () => (isES() ? 'TOCANDO EL SOL' : 'TOUCHING THE SUN'),
  result: () =>
    isES()
      ? 'El objeto más rápido jamás construido — 690 000 km/h. Tras un escudo de carbono a 1 370 °C, su interior se mantiene a temperatura ambiente mientras vuela por la corona, más caliente que la propia superficie del Sol.'
      : 'The fastest object ever built — 690,000 km/h. Behind a carbon shield at 1,370 °C, its instruments stay at room temperature as it flies through the corona, which is hotter than the Sun’s own surface.',
  caption: () =>
    isES()
      ? 'La primera nave en «tocar» el Sol. Lleva el nombre de Eugene Parker, que predijo el viento solar.'
      : 'The first spacecraft to "touch" the Sun. Named for Eugene Parker, who predicted the solar wind.',
};

let running = false;
let autoOffered = false;

export function initParker(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initParker, 400);
    return;
  }
  injectStyles();
  const btn = document.createElement('button');
  btn.id = 'parker-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="pkb-ico">☀</span><span class="pkb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isSun = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'sol');
  };
  const refresh = () => {
    btn.querySelector('.pkb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isSun() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isSun() && !running && !autoOffered) {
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
  document.getElementById('parker-btn')?.classList.remove('show');

  const root = document.createElement('div');
  root.id = 'parker-overlay';
  root.innerHTML = `
    <canvas class="pk-canvas"></canvas>
    <div class="pk-vignette"></div>
    <div class="pk-hud">
      <div class="pk-phase"></div>
      <div class="pk-gauges">
        <div class="pk-gauge"><label>${T.range()}</label><b class="pk-range">24M km</b></div>
        <div class="pk-gauge"><label>${T.temp()}</label><b class="pk-temp">20 °C</b></div>
        <div class="pk-gauge"><label>${T.speed()}</label><b class="pk-speed">190,000 km/h</b></div>
      </div>
    </div>
    <div class="pk-result">
      <h3>${T.resultTitle()}</h3>
      <p class="pk-rt">${T.result()}</p>
      <p class="pk-cap">${T.caption()}</p>
    </div>
    <div class="pk-titlecard"><h2>${T.title()}</h2><p>${T.subtitle()}</p></div>
    <button class="pk-skip" type="button">${T.skip()} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.pk-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.pk-phase') as HTMLElement;
  const rangeEl = root.querySelector('.pk-range') as HTMLElement;
  const tempEl = root.querySelector('.pk-temp') as HTMLElement;
  const speedEl = root.querySelector('.pk-speed') as HTMLElement;
  const skipBtn = root.querySelector('.pk-skip') as HTMLButtonElement;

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
  setTimeout(() => root.querySelector('.pk-titlecard')!.classList.add('fade'), 2500);

  const phases = T.phases();
  const DURATION = 8.6;
  const start = performance.now();
  let raf = 0;
  let done = false;
  const fmt = (km: number) => (km >= 1e6 ? `${(km / 1e6).toFixed(1)}M km` : `${Math.round(km).toLocaleString('en-US')} km`);

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    const eased = Math.pow(p, 1.5);
    S.update(eased, t);
    renderer.render(S.scene, S.camera);

    const km = 24e6 - (24e6 - 6.1e6) * eased;
    rangeEl.textContent = fmt(km);
    const temp = Math.round(20 + 1350 * Math.pow(eased, 1.4));
    tempEl.textContent = `${temp} °C`;
    tempEl.classList.toggle('hot', eased > 0.6);
    const sp = Math.round((190000 + 500000 * eased) / 1000) * 1000;
    speedEl.textContent = `${sp.toLocaleString('en-US')} km/h`;
    const phase = eased < 0.4 ? phases[0] : eased < 0.9 ? phases[1] : phases[2];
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
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'sol')
        document.getElementById('parker-btn')?.classList.add('show');
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

function buildScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a0a02);

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 3000);
  camera.position.set(0, 1.2, 22);
  camera.lookAt(0, 0, -10);

  scene.add(new THREE.AmbientLight(0x5a2e10, 0.6));

  // ---- The Sun (glowing, churning sphere + corona glow) ----
  const sunGeo = new THREE.SphereGeometry(20, 64, 48);
  const sunMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec3 vP;uniform float uTime;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        float a=mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);return a;}
      void main(){vec3 p=normalize(vP);float g=n(p*8.+uTime*0.3)*0.6+n(p*20.+uTime*0.5)*0.4;
        vec3 c=mix(vec3(0.6,0.12,0.02),vec3(1.0,0.75,0.25),g);c=mix(c,vec3(1.0,0.95,0.7),pow(g,3.0));
        gl_FragColor=vec4(c,1.0);}`,
  });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.set(0, 0, -48);
  scene.add(sun);
  // corona glow shell
  const corona = new THREE.Mesh(
    new THREE.SphereGeometry(20 * 1.5, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
      uniforms: { c: { value: new THREE.Color(0xff9a44) } },
      vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vN;uniform vec3 c;void main(){float i=pow(1.-abs(vN.z),2.2);gl_FragColor=vec4(c,i*0.8);}',
    })
  );
  corona.position.copy(sun.position);
  scene.add(corona);

  // ---- Corona streamers (particles rushing past as we dive) ----
  const STR = 1800;
  const strGeo = new THREE.BufferGeometry();
  const strPos = new Float32Array(STR * 3);
  for (let i = 0; i < STR; i++) {
    strPos[i * 3] = (Math.random() - 0.5) * 60;
    strPos[i * 3 + 1] = (Math.random() - 0.5) * 40;
    strPos[i * 3 + 2] = -Math.random() * 60;
  }
  strGeo.setAttribute('position', new THREE.BufferAttribute(strPos, 3));
  const streamers = new THREE.Points(strGeo, new THREE.PointsMaterial({ color: 0xffc070, size: 0.3, map: dot(), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(streamers);

  // ---- Parker probe (heat shield disc + small bus behind) ----
  const probe = new THREE.Group();
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x000000, roughness: 0.6, metalness: 0.1 }));
  shield.rotation.x = Math.PI / 2;
  shield.position.z = 0.3;
  probe.add(shield);
  const bus = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.8), new THREE.MeshStandardMaterial({ color: 0xb8b0a0, metalness: 0.5, roughness: 0.5, emissive: 0x201c12 }));
  probe.add(bus);
  for (const sx of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.04), new THREE.MeshStandardMaterial({ color: 0x24406e, emissive: 0x0a1428 }));
    panel.position.set(sx * 0.9, 0, -0.3);
    probe.add(panel);
  }
  probe.position.set(2.5, -0.5, 8);
  probe.scale.setScalar(0.8);
  scene.add(probe);

  const shieldMat = shield.material as THREE.MeshStandardMaterial;

  const update = (eased: number, t: number) => {
    (sunMat.uniforms.uTime as any).value = t;
    sun.rotation.y = t * 0.05;
    // the Sun looms larger as we dive toward it (but never engulfs the camera)
    const sz = 1 + eased * 1.0;
    sun.scale.setScalar(sz);
    corona.scale.setScalar(sz);
    (corona.material as any).uniforms.c.value.setHSL(0.08, 1, 0.5 + eased * 0.1);

    // streamers rush toward the camera (we are diving in)
    const pos = strGeo.attributes.position.array as Float32Array;
    const spd = 10 + eased * 40;
    for (let i = 0; i < STR; i++) {
      pos[i * 3 + 2] += spd * 0.016;
      if (pos[i * 3 + 2] > 14) pos[i * 3 + 2] = -60;
    }
    strGeo.attributes.position.needsUpdate = true;
    (streamers.material as any).opacity = 0.4 + eased * 0.4;

    // probe dives across the foreground toward the Sun, heat shield glowing hotter
    probe.position.set(4 - eased * 3, -1 + eased * 0.8, 10 - eased * 5);
    probe.lookAt(sun.position);
    const glow = Math.max(0, eased - 0.3) / 0.7;
    shieldMat.emissive.setHSL(0.06, 1, glow * 0.55);
    shieldMat.color.setHSL(0.09, glow, 1 - glow * 0.25);

    // camera pushes toward the Sun but stays outside the photosphere
    camera.position.set(Math.sin(t * 0.2) * 1.5, 1.2 - eased * 0.4, 20 - eased * 7);
    camera.lookAt(0, 0, -20);
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
  };

  return { scene, camera, update, dispose };
}

function dot(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,230,180,1)');
  grad.addColorStop(1, 'rgba(255,180,90,0)');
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
  #parker-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffd79a;
    background:linear-gradient(180deg,rgba(58,34,10,.92),rgba(30,16,4,.94));
    border:1px solid rgba(255,180,90,.45);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #parker-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #parker-btn:hover{color:#fff;border-color:rgba(255,205,140,.8);}
  #parker-btn .pkb-ico{font-size:13px;opacity:.9;}
  #parker-btn.pulse{animation:pkpulse 1.1s ease-in-out infinite;}
  @keyframes pkpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(255,170,70,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(255,170,70,0)}}

  #parker-overlay{position:fixed;inset:0;z-index:200;background:#1a0a02;opacity:0;transition:opacity .55s ease;}
  #parker-overlay.visible{opacity:1;}
  #parker-overlay .pk-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #parker-overlay .pk-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 44%,transparent 54%,rgba(10,4,0,.7) 100%);}
  #parker-overlay .pk-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#ffe3b8;background:linear-gradient(0deg,rgba(20,8,1,.8),transparent);transition:opacity .6s;}
  #parker-overlay.show-result .pk-hud{opacity:0;}
  #parker-overlay .pk-phase{font-size:13px;letter-spacing:.3em;opacity:.95;margin-bottom:12px;text-shadow:0 1px 8px rgba(0,0,0,.8);}
  #parker-overlay .pk-gauges{display:flex;gap:30px;}
  #parker-overlay .pk-gauge label{display:block;font-size:10px;letter-spacing:.2em;opacity:.6;margin-bottom:4px;}
  #parker-overlay .pk-gauge b{font-size:24px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.7);transition:color .3s;}
  #parker-overlay .pk-gauge b.hot{color:#ff7a3c;}

  #parker-overlay .pk-titlecard{position:absolute;left:0;right:0;top:40%;text-align:center;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#fff;transition:opacity 1.1s ease;}
  #parker-overlay .pk-titlecard.fade{opacity:0;}
  #parker-overlay .pk-titlecard h2{font-size:40px;letter-spacing:.2em;margin:0;text-shadow:0 2px 20px rgba(0,0,0,.8);}
  #parker-overlay .pk-titlecard p{font-size:14px;letter-spacing:.12em;opacity:.85;margin-top:12px;}

  #parker-overlay .pk-result{position:absolute;left:0;right:0;bottom:7vh;z-index:3;max-width:680px;margin:0 auto;padding:0 26px;
    text-align:center;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#ffe6cc;opacity:0;transform:translateY(16px);
    transition:opacity 1s ease,transform 1s ease;pointer-events:none;}
  #parker-overlay.show-result .pk-result{opacity:1;transform:translateY(0);}
  #parker-overlay .pk-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.3em;color:#ffb060;text-shadow:0 2px 14px rgba(0,0,0,.8);}
  #parker-overlay .pk-result .pk-rt{margin:0 0 9px;font-size:15px;line-height:1.6;text-shadow:0 2px 12px rgba(0,0,0,.85);}
  #parker-overlay .pk-result .pk-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #parker-overlay .pk-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#ffd79a;cursor:pointer;
    background:rgba(30,16,4,.7);border:1px solid rgba(255,180,90,.35);backdrop-filter:blur(6px);}
  #parker-overlay .pk-skip:hover{color:#fff;border-color:rgba(255,205,140,.75);}
  @media (max-width:640px){#parker-overlay .pk-titlecard h2{font-size:26px}#parker-overlay .pk-gauge b{font-size:18px}#parker-overlay .pk-gauges{gap:18px}}
  `;
  document.head.appendChild(s);
}
