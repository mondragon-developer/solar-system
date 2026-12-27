/**
 * Eclipse simulation — the "wow" moment.
 *
 * `openEclipse('solar')` recreates totality: the Moon's dark disc slides across
 * the Sun, the sky darkens, the corona blazes around the silhouette, a diamond
 * ring flashes at second and third contact, and stars come out. `openEclipse('lunar')`
 * drifts Earth's shadow across the full Moon until it turns blood-red.
 *
 * Driven from the cosmic-events timeline (the eclipse rows call it), so it needs
 * no body-specific button. Self-contained: owns its scene.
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

interface Info {
  title?: string;
  subtitle?: string;
  result?: string;
  caption?: string;
}

export function openEclipse(kind: 'solar' | 'lunar', info: Info = {}): void {
  if (running) return;
  running = true;
  const es = isES();
  const solar = kind === 'solar';

  const T = solar
    ? {
        title: info.title || (es ? 'ECLIPSE SOLAR TOTAL' : 'TOTAL SOLAR ECLIPSE'),
        subtitle: info.subtitle || (es ? 'La Luna cubre el Sol' : 'The Moon covers the Sun'),
        phases: es
          ? ['PRIMER CONTACTO', 'PARCIAL', 'ANILLO DE DIAMANTE', 'TOTALIDAD', 'ÚLTIMO CONTACTO']
          : ['FIRST CONTACT', 'PARTIAL', 'DIAMOND RING', 'TOTALITY', 'LAST CONTACT'],
        cover: es ? 'OSCURECIMIENTO' : 'COVERAGE',
        resultTitle: es ? 'TOTALIDAD' : 'TOTALITY',
        result:
          info.result ||
          (es
            ? 'Por una coincidencia cósmica, la Luna y el Sol se ven casi del mismo tamaño en nuestro cielo. Durante unos minutos la Luna tapa el disco solar y revela la corona — la atmósfera exterior del Sol, invisible el resto del tiempo.'
            : 'By a cosmic coincidence, the Moon and Sun look almost the same size in our sky. For a few minutes the Moon blots out the Sun’s disc and reveals the corona — the Sun’s outer atmosphere, hidden the rest of the time.'),
        caption: info.caption || (es ? 'El día se vuelve noche. Aparecen las estrellas. Es el espectáculo más impresionante de la naturaleza.' : 'Day turns to night. The stars come out. It is nature’s greatest spectacle.'),
      }
    : {
        title: info.title || (es ? 'ECLIPSE LUNAR TOTAL' : 'TOTAL LUNAR ECLIPSE'),
        subtitle: info.subtitle || (es ? 'La sombra de la Tierra sobre la Luna' : 'Earth’s shadow on the Moon'),
        phases: es ? ['PENUMBRA', 'LA SOMBRA AVANZA', 'TOTALIDAD', 'LUNA DE SANGRE', 'SALIENDO'] : ['PENUMBRA', 'SHADOW ADVANCING', 'TOTALITY', 'BLOOD MOON', 'EGRESS'],
        cover: es ? 'EN SOMBRA' : 'IN SHADOW',
        resultTitle: es ? 'LUNA DE SANGRE' : 'BLOOD MOON',
        result:
          info.result ||
          (es
            ? 'La Luna entra del todo en la sombra de la Tierra. No se apaga: se tiñe de rojo cobrizo porque la única luz que la alcanza es la de todos los amaneceres y atardeceres de la Tierra, refractada a su alrededor.'
            : 'The Moon slides fully into Earth’s shadow. It doesn’t go dark — it glows coppery red, lit only by the light of every sunrise and sunset on Earth, bent around our planet onto its surface.'),
        caption: info.caption || (es ? 'Toda la luz de los amaneceres del mundo, cayendo a la vez sobre la Luna.' : 'The light of all the world’s sunrises, falling on the Moon at once.'),
      };

  const root = document.createElement('div');
  root.id = 'ecl-overlay';
  root.className = solar ? 'solar' : 'lunar';
  root.innerHTML = `
    <canvas class="ec-canvas"></canvas>
    <div class="ec-vignette"></div>
    <div class="ec-hud">
      <div class="ec-phase"></div>
      <div class="ec-gauge"><label>${T.cover}</label><b class="ec-cov">0%</b></div>
    </div>
    <div class="ec-result"><h3>${T.resultTitle}</h3><p class="ec-rt">${T.result}</p><p class="ec-cap">${T.caption}</p></div>
    <div class="ec-titlecard"><h2>${T.title}</h2><p>${T.subtitle}</p></div>
    <button class="ec-skip" type="button">${es ? 'Saltar' : 'Skip'} ✕</button>
  `;
  document.body.appendChild(root);
  injectStyles();

  const canvas = root.querySelector('.ec-canvas') as HTMLCanvasElement;
  const phaseEl = root.querySelector('.ec-phase') as HTMLElement;
  const covEl = root.querySelector('.ec-cov') as HTMLElement;
  const skipBtn = root.querySelector('.ec-skip') as HTMLButtonElement;

  const S = solar ? buildSolar() : buildLunar();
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
  setTimeout(() => root.querySelector('.ec-titlecard')!.classList.add('fade'), 2600);

  const DURATION = 11;
  const start = performance.now();
  let raf = 0;
  let done = false;

  const tick = () => {
    const t = (performance.now() - start) / 1000;
    const p = Math.min(1, t / DURATION);
    const { coverage, phaseIndex } = S.update(p, t);
    renderer.render(S.scene, S.camera);

    covEl.textContent = `${Math.round(coverage * 100)}%`;
    const ph = T.phases[phaseIndex] || T.phases[0];
    if (phaseEl.textContent !== ph) phaseEl.textContent = ph;
    root.classList.toggle('totality', coverage > 0.985);

    if (p >= 1 && !done) {
      done = true;
      root.classList.add('show-result');
      setTimeout(() => (skipBtn.textContent = `${es ? 'Cerrar' : 'Close'} ✕`), 300);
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
    }, 650);
  };
  skipBtn.addEventListener('click', close);
}

/* ---------------- SOLAR ---------------- */
function buildSolar() {
  const scene = new THREE.Scene();
  const skyDay = new THREE.Color(0x4f7bb0);
  const skyNight = new THREE.Color(0x05070d);
  scene.background = skyDay.clone();

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  camera.position.set(0, 0, 0.01);
  camera.lookAt(0, 0, -40);

  scene.add(new THREE.AmbientLight(0xffffff, 1));

  // Sun photosphere (bright) at distance
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(8, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff4d8 })
  );
  sun.position.set(0, 0, -40);
  scene.add(sun);
  // corona glow (larger, additive) at the Sun — revealed when the Moon covers the disc
  const corona = new THREE.Mesh(
    new THREE.SphereGeometry(8, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
      uniforms: { uT: { value: 0 }, uI: { value: 0 } },
      vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 vN;uniform float uT,uI;
        void main(){float e=1.-abs(vN.z);float streak=0.6+0.4*sin(atan(vN.y,vN.x)*16.+uT*0.6);
          float i=pow(e,1.6)*streak;gl_FragColor=vec4(vec3(1.0,0.96,0.86),i*uI);}`,
    })
  );
  corona.scale.setScalar(2.4);
  corona.position.copy(sun.position);
  scene.add(corona);
  // diamond-ring flash sprite
  const diamond = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(0xffffff), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  diamond.scale.setScalar(6);
  scene.add(diamond);

  // Moon dark disc (closer, apparent size slightly larger than the Sun so there
  // is a real totality window). Sun apparent radius projected to the Moon's
  // plane (z=-20) is 8*(20/40)=4 world units; the Moon radius is a touch larger.
  const moonTex = moonFace();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(4.6, 48, 32),
    new THREE.MeshStandardMaterial({ map: moonTex, color: 0x242424, roughness: 1, emissive: 0x0a0a0c })
  );
  moon.position.set(16, 1.5, -20);
  scene.add(moon);
  const mDir = new THREE.DirectionalLight(0x5a6478, 0.5);
  mDir.position.set(2, 2, 5);
  scene.add(mDir);

  // stars (fade in at totality)
  const starGeo = new THREE.BufferGeometry();
  const sN = 500;
  const sp = new Float32Array(sN * 3);
  for (let i = 0; i < sN; i++) {
    sp[i * 3] = (Math.random() - 0.5) * 300;
    sp[i * 3 + 1] = (Math.random() - 0.5) * 200;
    sp[i * 3 + 2] = -60 - Math.random() * 120;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe8f6, size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0 }));
  scene.add(stars);

  const SUN_APP = 4; // Sun's apparent radius at the Moon's plane (world units)
  const RM = 4.6; // Moon radius (world units)
  const FIRST = RM + SUN_APP; // |x| at first contact
  const TOT = RM - SUN_APP; // |x| at which the Moon fully covers the Sun (0.6)

  const update = (p: number, t: number) => {
    // Motion with a dwell at totality: the Moon lingers near x=0 (p~0.5) so
    // totality lasts a few visible seconds, then pulls away.
    const vx = 15 * Math.sign(0.5 - p) * Math.pow(Math.abs(1 - 2 * p), 1.7);
    moon.position.x = vx;
    moon.position.y = 0.8 - p * 1.6;
    moon.rotation.y = t * 0.02;

    const ax = Math.abs(moon.position.x);
    const coverage = Math.max(0, Math.min(1, (FIRST - ax) / (FIRST - TOT)));
    const total = ax <= TOT;

    // sky darkens with coverage, plunging near totality
    const dark = Math.pow(coverage, 3.0);
    scene.background.copy(skyDay).lerp(skyNight, dark);

    // corona blooms in over the last stretch of coverage, full at totality
    (corona.material as any).uniforms.uT.value = t;
    (corona.material as any).uniforms.uI.value = Math.max(0, (coverage - 0.8) / 0.2);

    // stars appear in the darkened sky at/near totality
    (stars.material as any).opacity = Math.max(0, (coverage - 0.9) / 0.1) * 0.95;

    // diamond ring: a bright bead on the Sun's limb just before and after totality
    const edge = !total && coverage > 0.9 ? Math.pow((coverage - 0.9) / 0.1, 1.5) : 0;
    (diamond.material as any).opacity = edge;
    // the last bead of photosphere is on the side the Moon is moving away from
    const side = moon.position.x >= 0 ? -1 : 1; // uncovered limb
    diamond.position.set(sun.position.x + side * 7.2, sun.position.y + 0.5, -39);

    let phaseIndex;
    if (coverage <= 0.02) phaseIndex = p < 0.5 ? 0 : 4;
    else if (total) phaseIndex = 3;
    else if (edge > 0.25) phaseIndex = 2;
    else phaseIndex = 1;

    return { coverage, phaseIndex };
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
    moonTex.dispose();
  };

  return { scene, camera, update, dispose };
}

/* ---------------- LUNAR ---------------- */
function buildLunar() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03040a);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  camera.position.set(0, 0, 44);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0x202430, 0.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(10, 4, 8);
  scene.add(sun);

  // starfield
  const starGeo = new THREE.BufferGeometry();
  const sN = 800;
  const sp = new Float32Array(sN * 3);
  for (let i = 0; i < sN; i++) {
    sp[i * 3] = (Math.random() - 0.5) * 300;
    sp[i * 3 + 1] = (Math.random() - 0.5) * 200;
    sp[i * 3 + 2] = -40 - Math.random() * 100;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe8f6, size: 1.1, sizeAttenuation: false })));

  // the full Moon, large
  const moonTex = moonFace();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(8, 64, 48),
    new THREE.MeshStandardMaterial({ map: moonTex, color: 0xcfc8bc, roughness: 1, metalness: 0 })
  );
  scene.add(moon);

  // Earth's umbra as a soft dark+red disc that sweeps across (billboarded in front)
  const umbra = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uC: { value: new THREE.Vector2(-16, 0) }, uR: { value: 9 } },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vP;uniform vec2 uC;uniform float uR;
        void main(){float d=distance(vP,uC);
          float umbra=smoothstep(uR,uR*0.82,d);        // hard inner shadow
          float pen=smoothstep(uR*1.5,uR,d);           // soft penumbra
          vec3 red=vec3(0.5,0.1,0.04);
          float a=umbra*0.9+pen*0.25;
          // inside the umbra: darken but tint red (blood moon); penumbra: just dim
          vec3 col=mix(vec3(0.0), red, umbra);
          gl_FragColor=vec4(col, a);}`,
    })
  );
  umbra.position.set(0, 0, 9);
  scene.add(umbra);

  // The Moon's screen radius maps to ~6.4 in the umbra plane's coords; Earth's
  // umbra is larger than the Moon, so it fully engulfs it near centre.
  const FIRST = 15.4; // |cx| at first contact
  const TOT = 2.6; // |cx| at which the umbra fully covers the Moon

  const update = (p: number, t: number) => {
    moon.rotation.y = t * 0.03;
    // shadow centre sweeps across, dwelling at 0 so totality (blood moon) holds
    const cx = 16 * Math.sign(0.5 - p) * Math.pow(Math.abs(1 - 2 * p), 1.7);
    (umbra.material as any).uniforms.uC.value.set(cx, 0);

    const ax = Math.abs(cx);
    const coverage = Math.max(0, Math.min(1, (FIRST - ax) / (FIRST - TOT)));
    const total = ax <= TOT;

    let phaseIndex;
    if (coverage <= 0.03) phaseIndex = p < 0.5 ? 0 : 4;
    else if (total) phaseIndex = 3;
    else phaseIndex = 1;
    return { coverage, phaseIndex };
  };

  const dispose = () => {
    scene.traverse((o: any) => {
      o.geometry?.dispose?.();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => {
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
    moonTex.dispose();
  };

  return { scene, camera, update, dispose };
}

function moonFace(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9a948c';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 1 + Math.random() * 7;
    const dark = Math.random() < 0.5;
    g.beginPath();
    g.fillStyle = dark ? `rgba(70,66,60,${0.06 + Math.random() * 0.12})` : `rgba(180,174,162,${0.05 + Math.random() * 0.1})`;
    g.ellipse(x, y, r, r * 0.7, Math.random() * 6.28, 0, 6.28);
    g.fill();
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 3 + Math.random() * 10;
    g.beginPath();
    g.strokeStyle = 'rgba(60,56,50,0.4)';
    g.lineWidth = 1;
    g.arc(x, y, r, 0, 6.28);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function dot(color: number): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(255,250,235,0.8)');
  grad.addColorStop(1, 'rgba(255,250,235,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(32, 32, 32, 0, 6.28);
  g.fill();
  return new THREE.CanvasTexture(c);
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #ecl-overlay{position:fixed;inset:0;z-index:205;opacity:0;transition:opacity .6s ease;
    font-family:'IBM Plex Mono',ui-monospace,monospace;background:#05070d;}
  #ecl-overlay.visible{opacity:1;}
  #ecl-overlay .ec-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}
  #ecl-overlay .ec-vignette{position:absolute;inset:0;pointer-events:none;
    background:radial-gradient(130% 100% at 50% 44%,transparent 55%,rgba(0,0,0,.6) 100%);}
  #ecl-overlay .ec-hud{position:absolute;left:0;right:0;bottom:0;padding:26px 30px;pointer-events:none;color:#eaf0fa;
    background:linear-gradient(0deg,rgba(2,4,10,.72),transparent);transition:opacity .6s;}
  #ecl-overlay.show-result .ec-hud{opacity:0;}
  #ecl-overlay .ec-phase{font-size:13px;letter-spacing:.3em;opacity:.95;margin-bottom:12px;text-shadow:0 1px 10px rgba(0,0,0,.9);}
  #ecl-overlay .ec-gauge label{display:block;font-size:10px;letter-spacing:.22em;opacity:.6;margin-bottom:4px;}
  #ecl-overlay .ec-gauge b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(0,0,0,.9);}

  #ecl-overlay .ec-titlecard{position:absolute;left:0;right:0;top:38%;text-align:center;color:#fff;transition:opacity 1.1s ease;}
  #ecl-overlay .ec-titlecard.fade{opacity:0;}
  #ecl-overlay .ec-titlecard h2{font-size:42px;letter-spacing:.24em;margin:0;text-shadow:0 2px 24px rgba(0,0,0,.95);}
  #ecl-overlay .ec-titlecard p{font-size:14px;letter-spacing:.14em;opacity:.85;margin-top:12px;}

  #ecl-overlay .ec-result{position:absolute;left:0;right:0;bottom:7vh;z-index:3;max-width:700px;margin:0 auto;padding:0 26px;
    text-align:center;color:#eef2fb;opacity:0;transform:translateY(16px);transition:opacity 1.2s ease,transform 1.2s ease;pointer-events:none;}
  #ecl-overlay.show-result .ec-result{opacity:1;transform:translateY(0);}
  #ecl-overlay .ec-result h3{margin:0 0 12px;font-size:16px;letter-spacing:.3em;color:#ffe7b0;text-shadow:0 2px 16px rgba(0,0,0,.9);}
  #ecl-overlay.lunar .ec-result h3{color:#ff9a7a;}
  #ecl-overlay .ec-result .ec-rt{margin:0 0 9px;font-size:15px;line-height:1.65;text-shadow:0 2px 14px rgba(0,0,0,.95);}
  #ecl-overlay .ec-result .ec-cap{margin:0;font-size:12px;opacity:.72;line-height:1.5;}

  #ecl-overlay .ec-skip{position:absolute;top:22px;right:24px;z-index:4;padding:9px 16px;border-radius:999px;
    font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#dfe8f6;cursor:pointer;
    background:rgba(6,9,18,.6);border:1px solid rgba(160,180,220,.35);backdrop-filter:blur(6px);}
  #ecl-overlay .ec-skip:hover{color:#fff;border-color:rgba(190,205,240,.75);}
  @media (max-width:640px){#ecl-overlay .ec-titlecard h2{font-size:26px}#ecl-overlay .ec-gauge b{font-size:20px}}
  `;
  document.head.appendChild(s);
}
