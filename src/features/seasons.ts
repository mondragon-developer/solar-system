/**
 * Seasons & axial tilt — why Earth has seasons.
 *
 * A trigger appears when Earth is focused; opening it shows Earth orbiting the
 * Sun with its axis locked at 23.5° pointing the same way in space. A Sun-centred
 * light paints the real day/night terminator, so as Earth rounds the orbit each
 * hemisphere leans into or out of the light in turn — the actual cause of the
 * seasons. The HUD names the current station (solstices / equinoxes) and the
 * closing card drives home that distance, not tilt, is the myth.
 *
 * Pure overlay — reads only window.HELIOS_APP.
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
  watch: () => (isES() ? 'ESTACIONES Y EJE' : 'SEASONS & TILT'),
};

export function initSeasons(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.state) {
    setTimeout(initSeasons, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'ssn-btn';
  btn.type = 'button';
  btn.innerHTML = `<span class="ssnb-ico">🌍</span><span class="ssnb-tx">${T.watch()}</span>`;
  btn.addEventListener('click', () => openSequence());
  document.body.appendChild(btn);

  const isEarth = () => {
    const sel = app.state.get('selected');
    return !!(sel && sel.def && sel.def.id === 'earth');
  };
  const refresh = () => {
    btn.querySelector('.ssnb-tx')!.textContent = T.watch();
    btn.classList.toggle('show', isEarth() && !running);
  };
  app.state.on('selected', () => {
    autoOffered = false;
    refresh();
  });
  app.state.on('level', (lvl: number) => {
    refresh();
    if (lvl >= 1 && isEarth() && !running && !autoOffered) {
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
  document.getElementById('ssn-btn')?.classList.remove('show');
  const es = isES();

  // Northern-hemisphere station names, keyed by orbital angle quadrant.
  const stations = es
    ? [
        { t: 'SOLSTICIO DE JUNIO', s: 'verano en el norte · invierno en el sur' },
        { t: 'EQUINOCCIO DE SEPTIEMBRE', s: 'día y noche iguales en todo el planeta' },
        { t: 'SOLSTICIO DE DICIEMBRE', s: 'invierno en el norte · verano en el sur' },
        { t: 'EQUINOCCIO DE MARZO', s: 'día y noche iguales en todo el planeta' },
      ]
    : [
        { t: 'JUNE SOLSTICE', s: 'summer in the north · winter in the south' },
        { t: 'SEPTEMBER EQUINOX', s: 'day and night equal across the planet' },
        { t: 'DECEMBER SOLSTICE', s: 'winter in the north · summer in the south' },
        { t: 'MARCH EQUINOX', s: 'day and night equal across the planet' },
      ];

  const root = document.createElement('div');
  root.id = 'ssn-overlay';
  root.innerHTML = `
    <canvas class="ssn-canvas"></canvas>
    <div class="ssn-hud">
      <div class="ssn-station"></div>
      <div class="ssn-sub"></div>
    </div>
    <div class="ssn-result"><h3>${es ? 'NO ES LA DISTANCIA — ES LA INCLINACIÓN' : 'IT’S NOT DISTANCE — IT’S TILT'}</h3>
      <p>${es
        ? 'La Tierra está inclinada 23.5° y su eje apunta siempre a la misma estrella. Por eso, a lo largo del año, cada hemisferio se inclina hacia el Sol y luego se aleja. Cuando el norte se inclina hacia el Sol es verano allí — aunque la Tierra esté entonces un poco más lejos del Sol que en enero.'
        : 'Earth is tilted 23.5°, and its axis always points at the same star. So across the year each hemisphere leans toward the Sun and then away. When the north leans sunward it’s summer there — even though Earth is then slightly farther from the Sun than in January.'}</p></div>
    <div class="ssn-titlecard"><h2>${es ? '¿POR QUÉ HAY ESTACIONES?' : 'WHY ARE THERE SEASONS?'}</h2><p>${es ? 'La Tierra, su eje y el Sol' : 'Earth, its axis and the Sun'}</p></div>
    <button class="ssn-skip" type="button">${es ? 'Cerrar' : 'Close'} ✕</button>
  `;
  document.body.appendChild(root);

  const canvas = root.querySelector('.ssn-canvas') as HTMLCanvasElement;
  const stationEl = root.querySelector('.ssn-station') as HTMLElement;
  const subEl = root.querySelector('.ssn-sub') as HTMLElement;
  const skipBtn = root.querySelector('.ssn-skip') as HTMLButtonElement;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060d);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  camera.position.set(0, 27, 40);
  camera.lookAt(0, -1, 2);

  // starfield
  const starGeo = new THREE.BufferGeometry();
  const sp = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) {
    sp[i * 3] = (Math.random() - 0.5) * 400;
    sp[i * 3 + 1] = (Math.random() - 0.5) * 300;
    sp[i * 3 + 2] = (Math.random() - 0.5) * 400;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcdd6ec, size: 0.7, sizeAttenuation: false, transparent: true, opacity: 0.8 })));

  scene.add(new THREE.AmbientLight(0x223047, 0.32));

  // Sun at centre (bright sphere + point light = correct terminator on Earth)
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.4, 40, 28), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  scene.add(sun);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 40, 28),
    new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
      uniforms: {}, vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vN;void main(){float e=pow(1.-abs(vN.z),2.0);gl_FragColor=vec4(1.0,0.85,0.5,e*0.9);}',
    })
  );
  glow.scale.setScalar(1.7);
  scene.add(glow);
  const sunLight = new THREE.PointLight(0xfff2d8, 2.1, 0, 0.6);
  scene.add(sunLight);

  // orbit ring
  const R = 16;
  const ringGeo = new THREE.RingGeometry(R - 0.05, R + 0.05, 128);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x3a4a6a, side: THREE.DoubleSide, transparent: true, opacity: 0.5 }));
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);

  // Earth: group (orbit position) > tilt (fixed 23.5°) > spin (daily)
  const earthOrbit = new THREE.Group();
  scene.add(earthOrbit);
  const tilt = new THREE.Group();
  tilt.rotation.z = THREE.MathUtils.degToRad(23.5); // axis leans toward +X, fixed in world
  earthOrbit.add(tilt);
  const spin = new THREE.Group();
  tilt.add(spin);

  const earthTex = earthFace();
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 48, 36),
    new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.85, metalness: 0 })
  );
  spin.add(earth);

  // axis rod + poles
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6.4, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
  tilt.add(axis);
  const nCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: 0x8fd0ff }));
  nCap.position.y = 3.2; tilt.add(nCap);
  const sCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffb0b0 }));
  sCap.position.y = -3.2; tilt.add(sCap);

  // station labels at the four cardinal orbit points
  const mkLabel = (txt: string, x: number, z: number) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(txt), transparent: true, depthWrite: false, opacity: 0.85 }));
    sprite.position.set(x, 2.2, z);
    sprite.scale.set(5.2, 1.5, 1);
    scene.add(sprite);
  };
  const L = es ? ['JUN', 'SEP', 'DIC', 'MAR'] : ['JUN', 'SEP', 'DEC', 'MAR'];
  // angle 0 at -X (June solstice: north leans sunward); go clockwise
  mkLabel(L[0], -(R + 3), 0);
  mkLabel(L[1], 0, -(R + 3));
  mkLabel(L[2], R + 3, 0);
  mkLabel(L[3], 0, R + 3);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  requestAnimationFrame(() => root.classList.add('visible'));
  setTimeout(() => root.querySelector('.ssn-titlecard')!.classList.add('fade'), 2600);
  setTimeout(() => root.classList.add('show-result'), 12000);

  const start = performance.now();
  let raf = 0;
  let lastStation = -1;
  const tick = () => {
    const t = (performance.now() - start) / 1000;
    // orbital angle: start at June (-X). theta measured so Earth goes -X -> -Z -> +X -> +Z
    const theta = t * 0.42;
    const ex = -Math.cos(theta) * R;
    const ez = -Math.sin(theta) * R;
    earthOrbit.position.set(ex, 0, ez);
    spin.rotation.y = t * 1.6; // daily spin
    sunLight.position.set(0, 0, 0);

    // which station (quadrant) — 0 Jun(-X),1 Sep(-Z),2 Dec(+X),3 Mar(+Z)
    const q = (Math.round((theta / (Math.PI / 2))) % 4 + 4) % 4;
    if (q !== lastStation) {
      lastStation = q;
      stationEl.textContent = stations[q].t;
      subEl.textContent = stations[q].s;
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const close = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    root.classList.remove('visible');
    setTimeout(() => {
      scene.traverse((o: any) => {
        o.geometry?.dispose?.();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => { m.map?.dispose?.(); m.dispose?.(); });
      });
      earthTex.dispose();
      renderer.dispose();
      root.remove();
      running = false;
      if ((window as any).HELIOS_APP?.state?.get('selected')?.def?.id === 'earth')
        document.getElementById('ssn-btn')?.classList.add('show');
    }, 600);
  };
  skipBtn.addEventListener('click', close);
}

function earthFace(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  // ocean
  const og = g.createLinearGradient(0, 0, 0, 256);
  og.addColorStop(0, '#9fd8ef'); og.addColorStop(0.2, '#2f6fb0'); og.addColorStop(0.5, '#1d5aa0');
  og.addColorStop(0.8, '#2f6fb0'); og.addColorStop(1, '#9fd8ef');
  g.fillStyle = og; g.fillRect(0, 0, 512, 256);
  // continents (random green/tan blobs)
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * 512, y = 40 + Math.random() * 176, r = 10 + Math.random() * 40;
    g.beginPath();
    const green = Math.random() < 0.6;
    g.fillStyle = green ? `rgba(${60 + Math.random() * 40},${120 + Math.random() * 50},${50 + Math.random() * 30},0.9)` : `rgba(${150 + Math.random() * 50},${130 + Math.random() * 40},${80 + Math.random() * 30},0.85)`;
    g.ellipse(x, y, r, r * (0.5 + Math.random() * 0.5), Math.random() * 6.28, 0, 6.28);
    g.fill();
  }
  // polar caps
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.fillRect(0, 0, 512, 20); g.fillRect(0, 236, 512, 20);
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.fillRect(0, 20, 512, 12); g.fillRect(0, 224, 512, 12);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function textTex(txt: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 72;
  const g = c.getContext('2d')!;
  g.font = '600 46px IBM Plex Mono, monospace';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(180,200,235,0.95)';
  g.fillText(txt, 128, 38);
  return new THREE.CanvasTexture(c);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #ssn-btn{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(14px);
    z-index:60;display:none;align-items:center;gap:9px;padding:11px 20px;border-radius:999px;
    font:600 13px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#bfe0ff;
    background:linear-gradient(180deg,rgba(18,34,54,.92),rgba(10,18,30,.94));
    border:1px solid rgba(120,180,240,.5);cursor:pointer;opacity:0;transition:opacity .4s,transform .4s;
    box-shadow:0 6px 26px rgba(0,0,0,.5);backdrop-filter:blur(6px);}
  #ssn-btn.show{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}
  #ssn-btn:hover{color:#fff;border-color:rgba(150,200,255,.85);}
  #ssn-btn .ssnb-ico{font-size:15px;}
  #ssn-btn.pulse{animation:ssnpulse 1.1s ease-in-out infinite;}
  @keyframes ssnpulse{0%,100%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 0 rgba(120,180,240,.5)}50%{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 10px rgba(120,180,240,0)}}

  #ssn-overlay{position:fixed;inset:0;z-index:200;background:#05060d;opacity:0;transition:opacity .55s ease;
    font-family:'IBM Plex Mono',ui-monospace,monospace;}
  #ssn-overlay.visible{opacity:1;}
  #ssn-overlay .ssn-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}

  #ssn-overlay .ssn-hud{position:absolute;left:30px;bottom:30px;z-index:3;color:#eaf2ff;text-shadow:0 2px 10px rgba(0,0,0,.85);transition:opacity .5s;}
  #ssn-overlay.show-result .ssn-hud{opacity:0;}
  #ssn-overlay .ssn-station{font-size:24px;font-weight:600;letter-spacing:.1em;}
  #ssn-overlay .ssn-sub{font-size:13px;opacity:.75;margin-top:6px;letter-spacing:.04em;}

  #ssn-overlay .ssn-titlecard{position:absolute;left:0;right:0;top:36%;text-align:center;color:#fff;z-index:4;transition:opacity 1.1s ease;}
  #ssn-overlay .ssn-titlecard.fade{opacity:0;}
  #ssn-overlay .ssn-titlecard h2{font-size:38px;letter-spacing:.18em;margin:0;text-shadow:0 2px 26px rgba(0,0,0,.95);}
  #ssn-overlay .ssn-titlecard p{font-size:13px;letter-spacing:.16em;opacity:.88;margin-top:12px;}

  #ssn-overlay .ssn-result{position:absolute;left:0;right:0;bottom:8vh;z-index:4;max-width:720px;margin:0 auto;padding:0 28px;
    text-align:center;color:#eef3ff;opacity:0;transform:translateY(16px);transition:opacity 1.2s ease,transform 1.2s ease;pointer-events:none;}
  #ssn-overlay.show-result .ssn-result{opacity:1;transform:translateY(0);}
  #ssn-overlay .ssn-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.22em;color:#bfe0ff;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #ssn-overlay .ssn-result p{margin:0;font-size:15px;line-height:1.65;text-shadow:0 2px 14px rgba(0,0,0,.95);}

  #ssn-overlay .ssn-skip{position:absolute;top:22px;right:24px;z-index:5;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#cfe2ff;cursor:pointer;
    background:rgba(10,16,28,.6);border:1px solid rgba(120,170,240,.4);backdrop-filter:blur(6px);}
  #ssn-overlay .ssn-skip:hover{color:#fff;border-color:rgba(150,200,255,.8);}
  @media (max-width:640px){#ssn-overlay .ssn-titlecard h2{font-size:24px}#ssn-overlay .ssn-station{font-size:17px}}
  `;
  document.head.appendChild(s);
}
