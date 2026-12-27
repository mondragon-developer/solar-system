/**
 * Guided tour — a narrated auto-fly through the highlights of the system.
 *
 * A "Guided Tour" button flies the camera from body to body (using the app's own
 * select()), showing a short narration for each stop in a caption bar with
 * play / pause / prev / next / exit controls and a progress strip. Entirely
 * self-contained: reads window.HELIOS_APP for the factory + select(); never
 * touches the engine internals.
 */
// @ts-nocheck

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

interface Stop {
  id: string;
  title: string;
  en: string;
  es: string;
}

const STOPS: Stop[] = [
  { id: '__sun__', title: 'Sol / Sun',
    en: 'We begin at the Sun — 99.86% of all the mass in the solar system, a million Earths of incandescent plasma. Everything else is a rounding error orbiting it.',
    es: 'Empezamos en el Sol — el 99,86 % de toda la masa del sistema solar, un millón de Tierras de plasma incandescente. Todo lo demás son migajas orbitando a su alrededor.' },
  { id: 'mercury', title: 'Mercurio / Mercury',
    en: 'Mercury: a cratered, airless world where a single day lasts two of its years, and noon reaches 430 °C while night plunges to −180 °C.',
    es: 'Mercurio: un mundo craterizado y sin aire donde un día dura dos de sus años, y el mediodía llega a 430 °C mientras la noche cae a −180 °C.' },
  { id: 'venus', title: 'Venus',
    en: 'Venus hides under a runaway greenhouse of CO₂ — 464 °C, 92 atmospheres of pressure. Its clouds of sulfuric acid super-rotate around the planet in just four days.',
    es: 'Venus se esconde bajo un efecto invernadero desbocado de CO₂ — 464 °C, 92 atmósferas de presión. Sus nubes de ácido sulfúrico giran alrededor del planeta en solo cuatro días.' },
  { id: 'earth', title: 'Tierra / Earth',
    en: 'Home. The only place in the universe where liquid surface water — and life — is confirmed. Watch the city lights glow on the night side.',
    es: 'Hogar. El único lugar del universo donde se confirma agua líquida en superficie — y vida. Mira brillar las luces de las ciudades en el lado nocturno.' },
  { id: 'moon', title: 'Luna / Moon',
    en: "Our Moon, drifting 3.8 cm farther away each year. Its craters and maria will keep the Apollo footprints for millions of years — there is no wind to erase them.",
    es: 'Nuestra Luna, alejándose 3,8 cm cada año. Sus cráteres y mares conservarán las huellas del Apolo por millones de años — no hay viento que las borre.' },
  { id: 'mars', title: 'Marte / Mars',
    en: 'Mars, with the real 3D topography of MOLA: Olympus Mons rises 22 km — nearly three Everests — and Valles Marineris would stretch across the United States.',
    es: 'Marte, con la topografía 3D real de MOLA: el Monte Olimpo se eleva 22 km — casi tres Everest — y Valles Marineris cruzaría los Estados Unidos.' },
  { id: 'jupiter', title: 'Júpiter / Jupiter',
    en: 'Jupiter, the giant: 1,300 Earths would fit inside. Its bands are jet streams of ammonia cloud, and the Great Red Spot is a storm wider than our whole planet.',
    es: 'Júpiter, el gigante: cabrían 1.300 Tierras dentro. Sus bandas son corrientes en chorro de nubes de amoníaco, y la Gran Mancha Roja es una tormenta más ancha que todo nuestro planeta.' },
  { id: 'io', title: 'Ío / Io',
    en: 'Io, the most volcanically active world known — 400 volcanoes, kneaded into molten sulfur by Jupiter’s gravity. Its surface is repainted faster than craters can form.',
    es: 'Ío, el mundo más volcánicamente activo conocido — 400 volcanes, amasado en azufre fundido por la gravedad de Júpiter. Su superficie se repinta más rápido de lo que se forman cráteres.' },
  { id: 'europa', title: 'Europa',
    en: 'Europa: a cracked shell of ice over a global ocean that holds twice the water of all Earth’s seas combined — one of our best hopes for life beyond Earth.',
    es: 'Europa: una cáscara agrietada de hielo sobre un océano global que guarda el doble de agua que todos los mares de la Tierra juntos — una de nuestras mejores esperanzas de vida más allá de la Tierra.' },
  { id: 'saturn', title: 'Saturno / Saturn',
    en: 'Saturn and its rings — mountains of ice and rock, yet on average only about ten metres thick. The planet itself is so light it would float in water.',
    es: 'Saturno y sus anillos — montañas de hielo y roca, pero en promedio de apenas unos diez metros de grosor. El planeta es tan ligero que flotaría en el agua.' },
  { id: 'titan', title: 'Titán / Titan',
    en: 'Titan, wrapped in orange haze — the only moon with a thick atmosphere, and the only other place with liquid on its surface: rivers, rain and seas of methane.',
    es: 'Titán, envuelto en neblina naranja — la única luna con atmósfera densa, y el único otro lugar con líquido en su superficie: ríos, lluvia y mares de metano.' },
  { id: 'neptune', title: 'Neptuno / Neptune',
    en: 'Neptune, the windiest world — supersonic gales of 2,100 km/h rage across a planet so distant it was found by mathematics before anyone saw it.',
    es: 'Neptuno, el mundo más ventoso — vendavales supersónicos de 2.100 km/h azotan un planeta tan distante que se descubrió con matemáticas antes de que nadie lo viera.' },
  { id: 'pluto', title: 'Plutón / Pluto',
    en: 'Pluto, far out in the Kuiper Belt, with its famous nitrogen-ice heart — Sputnik Planitia. Smaller than our Moon, yet it has five moons and blue skies.',
    es: 'Plutón, lejos en el Cinturón de Kuiper, con su famoso corazón de hielo de nitrógeno — Sputnik Planitia. Más pequeño que nuestra Luna, y aun así tiene cinco lunas y cielos azules.' },
  { id: 'halley', title: '1P/Halley',
    en: "Comet Halley — the one comet a person can hope to see twice in a lifetime. Its dark, icy nucleus returns every 76 years; next, in 2061.",
    es: 'El cometa Halley — el único cometa que una persona puede esperar ver dos veces en su vida. Su núcleo oscuro y helado vuelve cada 76 años; el próximo, en 2061.' },
];

let running = false;
let idx = 0;
let paused = false;
let timer: any = null;
let dwellStart = 0;
let dwellLeft = 0;
const DWELL = 9000;

const T = {
  start: () => (isES() ? 'TOUR GUIADO' : 'GUIDED TOUR'),
  exit: () => (isES() ? 'Salir' : 'Exit'),
};

function findBody(id: string): any {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.factory) return null;
  if (id === '__sun__') return app.factory.sunBody || null;
  const f = app.factory;
  const all = [...(f.bodies || []), ...(f.moonsAll || []), ...(f.comets || [])];
  return all.find((b: any) => b && b.def && b.def.id === id) || null;
}

export function initTour(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.factory) {
    setTimeout(initTour, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'tour-start';
  btn.type = 'button';
  btn.innerHTML = `<span>▶</span><span class="ts-tx">${T.start()}</span>`;
  btn.addEventListener('click', () => startTour());
  document.body.appendChild(btn);
  // keep the label in sync with language
  setInterval(() => {
    const tx = btn.querySelector('.ts-tx');
    if (tx && tx.textContent !== T.start()) tx.textContent = T.start();
  }, 1500);
}

export function startTour(): void {
  if (running) return;
  const app = (window as any).HELIOS_APP;
  if (!app) return;
  running = true;
  idx = 0;
  paused = false;
  document.body.classList.add('tour-active');

  const bar = document.createElement('div');
  bar.id = 'tour-bar';
  bar.innerHTML = `
    <button class="tour-x" type="button" aria-label="exit">✕</button>
    <div class="tour-title"></div>
    <div class="tour-text"></div>
    <div class="tour-ctrls">
      <button class="tc-prev" type="button" aria-label="previous">⏮</button>
      <button class="tc-play" type="button" aria-label="play/pause">⏸</button>
      <button class="tc-next" type="button" aria-label="next">⏭</button>
      <div class="tour-dots"></div>
    </div>
    <div class="tour-progress"><i></i></div>
  `;
  document.body.appendChild(bar);
  requestAnimationFrame(() => bar.classList.add('visible'));

  const dots = bar.querySelector('.tour-dots') as HTMLElement;
  STOPS.forEach((_, i) => {
    const d = document.createElement('span');
    d.addEventListener('click', () => go(i));
    dots.appendChild(d);
  });

  const playBtn = bar.querySelector('.tc-play') as HTMLButtonElement;
  bar.querySelector('.tour-x')!.addEventListener('click', () => endTour());
  bar.querySelector('.tc-prev')!.addEventListener('click', () => go((idx - 1 + STOPS.length) % STOPS.length));
  bar.querySelector('.tc-next')!.addEventListener('click', () => go((idx + 1) % STOPS.length));
  playBtn.addEventListener('click', () => {
    paused = !paused;
    playBtn.textContent = paused ? '▶' : '⏸';
    if (paused) {
      clearTimeout(timer);
      dwellLeft -= performance.now() - dwellStart;
    } else {
      schedule(dwellLeft > 500 ? dwellLeft : DWELL);
    }
    updateProgressAnim();
  });

  const onKey = (e: KeyboardEvent) => {
    if (!running) return;
    if (e.key === 'Escape') endTour();
    else if (e.key === 'ArrowRight') go((idx + 1) % STOPS.length);
    else if (e.key === 'ArrowLeft') go((idx - 1 + STOPS.length) % STOPS.length);
    else if (e.key === ' ') {
      e.preventDefault();
      playBtn.click();
    }
  };
  window.addEventListener('keydown', onKey);
  (bar as any)._onKey = onKey;

  go(0);
}

function schedule(ms: number): void {
  clearTimeout(timer);
  dwellStart = performance.now();
  dwellLeft = ms;
  timer = setTimeout(() => go((idx + 1) % STOPS.length), ms);
  updateProgressAnim();
}

function updateProgressAnim(): void {
  const prog = document.querySelector('#tour-bar .tour-progress i') as HTMLElement;
  if (!prog) return;
  prog.style.transition = 'none';
  const pct = paused ? (1 - dwellLeft / DWELL) * 100 : 0;
  prog.style.width = `${pct}%`;
  if (!paused) {
    // kick off the fill animation
    requestAnimationFrame(() => {
      prog.style.transition = `width ${dwellLeft}ms linear`;
      prog.style.width = '100%';
    });
  }
}

function go(i: number): void {
  if (!running) return;
  idx = ((i % STOPS.length) + STOPS.length) % STOPS.length;
  const stop = STOPS[idx];
  const app = (window as any).HELIOS_APP;
  const body = findBody(stop.id);
  if (body && app.select) {
    try {
      app.select(body);
    } catch {
      /* ignore a bad stop and keep touring */
    }
  }

  const bar = document.getElementById('tour-bar');
  if (!bar) return;
  (bar.querySelector('.tour-title') as HTMLElement).textContent = stop.title;
  (bar.querySelector('.tour-text') as HTMLElement).textContent = isES() ? stop.es : stop.en;
  bar.querySelectorAll('.tour-dots span').forEach((d, j) => d.classList.toggle('on', j === idx));

  if (!paused) schedule(DWELL);
}

function endTour(): void {
  running = false;
  clearTimeout(timer);
  document.body.classList.remove('tour-active');
  const bar = document.getElementById('tour-bar');
  if (bar) {
    if ((bar as any)._onKey) window.removeEventListener('keydown', (bar as any)._onKey);
    bar.classList.remove('visible');
    setTimeout(() => bar.remove(), 450);
  }
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #tour-start{position:fixed;top:112px;left:30px;z-index:58;display:flex;align-items:center;gap:8px;
    padding:9px 16px;border-radius:999px;font:600 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.16em;
    color:#ffd9a0;background:linear-gradient(180deg,rgba(40,30,12,.82),rgba(22,16,6,.86));
    border:1px solid rgba(255,190,110,.4);cursor:pointer;transition:opacity .3s,transform .2s,border-color .2s;
    box-shadow:0 4px 18px rgba(0,0,0,.4);backdrop-filter:blur(6px);}
  #tour-start:hover{color:#fff;border-color:rgba(255,210,150,.8);transform:translateY(-1px);}
  #tour-start span:first-child{font-size:10px;}
  body.tour-active #tour-start{opacity:0;pointer-events:none;}
  /* mission buttons stay out of the way during a tour */
  body.tour-active #venera-btn,body.tour-active #dart-btn,
  body.tour-active #huygens-btn,body.tour-active #apophis-btn{display:none !important;}

  #tour-bar{position:fixed;left:50%;bottom:92px;transform:translateX(-50%) translateY(20px);z-index:120;
    width:min(760px,92vw);padding:18px 22px 14px;border-radius:16px;opacity:0;transition:opacity .45s ease,transform .45s ease;
    font-family:'IBM Plex Mono',ui-monospace,monospace;color:#f2e4cb;
    background:linear-gradient(180deg,rgba(18,14,8,.86),rgba(12,9,5,.9));
    border:1px solid rgba(255,195,120,.28);box-shadow:0 10px 40px rgba(0,0,0,.55);backdrop-filter:blur(10px);}
  #tour-bar.visible{opacity:1;transform:translateX(-50%) translateY(0);}
  #tour-bar .tour-x{position:absolute;top:10px;right:12px;width:26px;height:26px;border-radius:50%;
    background:transparent;border:1px solid rgba(255,195,120,.3);color:#e9d2a6;cursor:pointer;font-size:12px;line-height:1;}
  #tour-bar .tour-x:hover{color:#fff;border-color:rgba(255,215,160,.7);}
  #tour-bar .tour-title{font-size:12px;letter-spacing:.26em;color:#ffcf8c;margin-bottom:8px;text-transform:uppercase;}
  #tour-bar .tour-text{font-size:14.5px;line-height:1.55;min-height:3.1em;}
  #tour-bar .tour-ctrls{display:flex;align-items:center;gap:14px;margin-top:14px;}
  #tour-bar .tour-ctrls button{width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:14px;line-height:1;
    color:#ffe3b0;background:rgba(40,30,14,.6);border:1px solid rgba(255,190,110,.35);transition:background .2s,border-color .2s,color .2s;}
  #tour-bar .tour-ctrls button:hover{color:#fff;background:rgba(60,44,18,.8);border-color:rgba(255,210,150,.7);}
  #tour-bar .tour-dots{display:flex;gap:6px;margin-left:6px;flex-wrap:wrap;}
  #tour-bar .tour-dots span{width:8px;height:8px;border-radius:50%;background:rgba(255,210,150,.25);cursor:pointer;transition:background .2s,transform .2s;}
  #tour-bar .tour-dots span:hover{background:rgba(255,210,150,.55);}
  #tour-bar .tour-dots span.on{background:#ffcf8c;transform:scale(1.25);}
  #tour-bar .tour-progress{position:absolute;left:0;right:0;bottom:0;height:3px;border-radius:0 0 16px 16px;overflow:hidden;background:rgba(255,255,255,.06);}
  #tour-bar .tour-progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffba5e,#ffd79a);}
  @media (max-width:640px){#tour-bar{bottom:84px;padding:14px 16px 12px;}#tour-bar .tour-text{font-size:13px;}
    #tour-start{top:92px;left:14px;}}
  `;
  document.head.appendChild(s);
}
