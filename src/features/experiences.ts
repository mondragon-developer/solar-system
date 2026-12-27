/**
 * Experiences hub — one menu that surfaces every animation in the app.
 *
 * Many experiences are hidden behind focusing the right body (Parker on the Sun,
 * Venera on Venus, the Red Spot on Jupiter...). This panel lists them all, so a
 * visitor can discover and launch any of them in one click: it focuses the
 * relevant body for context, then calls that module's open function directly.
 *
 * Pure glue — reads window.HELIOS_APP and the modules' exported openers.
 */
// @ts-nocheck
import { openSequence as openApollo } from './apollo';
import { openApophisSequence } from './apophis';
import { openSequence as openCassini } from './cassini';
import { openDartSequence } from './dart';
import { openEclipse } from './eclipse';
import { openHuygensSequence } from './huygens';
import { openSequence as openLagrange } from './lagrange';
import { openSequence as openNewHorizons } from './newhorizons';
import { openSequence as openParker } from './parker';
import { openSequence as openPerseverance } from './perseverance';
import { openSequence as openRedSpot } from './redspot';
import { openSequence as openSeasons } from './seasons';
import { openSequence as openSolarStorm } from './solarstorm';
import { openSequence as openVoyager } from './voyager';
import { openVeneraSequence } from './venera';
import { openKuiper } from './kuiper';
import { openIo } from './io';
import { openEnceladus } from './enceladus';

const isES = () => {
  try {
    return (window as any).HELIOS_I18N?.v === 'es';
  } catch {
    return false;
  }
};

interface Exp {
  icon: string;
  body?: string;
  run: () => void;
  en: string;
  es: string;
}
interface Group {
  en: string;
  es: string;
  items: Exp[];
}

const GROUPS: Group[] = [
  {
    en: 'JOURNEYS', es: 'VIAJES',
    items: [
      { icon: '🚀', run: () => openKuiper(), en: 'Voyage to the edge (Kuiper Belt)', es: 'Viaje al borde (cinturón de Kuiper)' },
    ],
  },
  {
    en: 'PHENOMENA', es: 'FENÓMENOS',
    items: [
      { icon: '🌩', body: 'sol', run: () => openSolarStorm(), en: 'Solar storm → aurora', es: 'Tormenta solar → aurora' },
      { icon: '🌑', run: () => openEclipse('solar'), en: 'Total solar eclipse', es: 'Eclipse solar total' },
      { icon: '🌕', run: () => openEclipse('lunar'), en: 'Total lunar eclipse', es: 'Eclipse lunar total' },
      { icon: '🌋', body: 'io', run: () => openIo(), en: 'Io’s volcanoes', es: 'Volcanes de Ío' },
      { icon: '❄️', body: 'enceladus', run: () => openEnceladus(), en: 'Enceladus geysers', es: 'Géiseres de Encélado' },
      { icon: '🌀', body: 'jupiter', run: () => openRedSpot(), en: 'The Great Red Spot', es: 'La Gran Mancha Roja' },
      { icon: '🌍', body: 'earth', run: () => openSeasons(), en: 'Seasons & axial tilt', es: 'Estaciones e inclinación' },
      { icon: '🛰', body: 'jwst', run: () => openLagrange(), en: 'Lagrange points', es: 'Puntos de Lagrange' },
    ],
  },
  {
    en: 'MISSIONS', es: 'MISIONES',
    items: [
      { icon: '☀️', body: 'sol', run: () => openParker(), en: 'Parker Solar Probe — touch the Sun', es: 'Parker — tocar el Sol' },
      { icon: '🛰', body: 'venus', run: () => openVeneraSequence(), en: 'Venera 13 — landing on Venus', es: 'Venera 13 — aterrizar en Venus' },
      { icon: '🤖', body: 'mars', run: () => openPerseverance(), en: 'Perseverance — Mars sky-crane', es: 'Perseverance — grúa en Marte' },
      { icon: '🌙', body: 'moon', run: () => openApollo(), en: 'Apollo — lunar landing', es: 'Apolo — alunizaje' },
      { icon: '💥', body: 'didymos', run: () => openDartSequence(), en: 'DART — asteroid impact', es: 'DART — impacto a un asteroide' },
      { icon: '🪂', body: 'titan', run: () => openHuygensSequence(), en: 'Huygens — descent to Titan', es: 'Huygens — descenso a Titán' },
      { icon: '🪐', body: 'saturn', run: () => openCassini(), en: 'Cassini — the Grand Finale', es: 'Cassini — el Gran Final' },
      { icon: '🔭', body: 'pluto', run: () => openNewHorizons(), en: 'New Horizons — Pluto flyby', es: 'New Horizons — sobrevuelo de Plutón' },
      { icon: '⚠️', body: 'apophis', run: () => openApophisSequence(), en: 'Apophis — the 2029 close pass', es: 'Apophis — el paso cercano de 2029' },
      { icon: '📷', body: 'voyager1', run: () => openVoyager(), en: 'Voyager — the Pale Blue Dot', es: 'Voyager — el Punto Azul Pálido' },
    ],
  },
];

let open = false;

export function initExperiences(): void {
  const app = (window as any).HELIOS_APP;
  if (!app || !app.registry) {
    setTimeout(initExperiences, 400);
    return;
  }
  injectStyles();

  const btn = document.createElement('button');
  btn.id = 'xp-btn';
  btn.type = 'button';
  btn.innerHTML = `<span>🎬</span><span class="xp-tx">${isES() ? 'EXPERIENCIAS' : 'EXPERIENCES'}</span>`;
  btn.addEventListener('click', () => toggle());
  document.body.appendChild(btn);
  setInterval(() => {
    const tx = btn.querySelector('.xp-tx');
    if (tx) tx.textContent = isES() ? 'EXPERIENCIAS' : 'EXPERIENCES';
  }, 1500);

  const panel = document.createElement('div');
  panel.id = 'xp-panel';
  document.body.appendChild(panel);

  const launch = (exp: Exp) => {
    toggle(false);
    if (exp.body && app.registry.has(exp.body)) {
      try {
        app.select(app.registry.get(exp.body));
      } catch {
        /* ignore */
      }
    }
    setTimeout(() => {
      try {
        exp.run();
      } catch (e) {
        /* ignore */
      }
    }, exp.body ? 260 : 60);
  };

  const render = () => {
    const es = isES();
    panel.innerHTML =
      `<div class="xp-head"><span>${es ? 'EXPERIENCIAS' : 'EXPERIENCES'}</span><button class="xp-x" type="button" aria-label="close">✕</button></div>` +
      `<div class="xp-body"></div>` +
      `<div class="xp-foot">${es ? 'Cada una te lleva al cuerpo y lanza la animación' : 'Each one flies you to the body and plays the animation'}</div>`;
    const body = panel.querySelector('.xp-body') as HTMLElement;
    for (const g of GROUPS) {
      const h = document.createElement('div');
      h.className = 'xp-group';
      h.textContent = es ? g.es : g.en;
      body.appendChild(h);
      for (const exp of g.items) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'xp-row';
        row.innerHTML = `<span class="xp-ico">${exp.icon}</span><span class="xp-lbl"></span><span class="xp-go">▶</span>`;
        (row.querySelector('.xp-lbl') as HTMLElement).textContent = es ? exp.es : exp.en;
        row.addEventListener('click', () => launch(exp));
        body.appendChild(row);
      }
    }
    panel.querySelector('.xp-x')!.addEventListener('click', () => toggle(false));
  };

  const toggle = (force?: boolean) => {
    open = force === undefined ? !open : force;
    if (open) render();
    panel.classList.toggle('open', open);
    btn.classList.toggle('active', open);
  };

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if ((e.key === 'x' || e.key === 'X') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (document.activeElement && (document.activeElement as HTMLElement).tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      toggle();
    }
  });
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const s = document.createElement('style');
  s.textContent = `
  #xp-btn{position:fixed;top:66px;left:30px;z-index:59;display:flex;align-items:center;gap:8px;
    padding:9px 16px;border-radius:999px;font:700 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;
    color:#fff;background:linear-gradient(180deg,rgba(70,50,110,.9),rgba(40,28,66,.92));
    border:1px solid rgba(180,150,250,.55);cursor:pointer;transition:border-color .2s,transform .15s;
    box-shadow:0 4px 18px rgba(80,40,140,.35);backdrop-filter:blur(6px);}
  #xp-btn:hover{border-color:rgba(205,180,255,.95);transform:translateY(-1px);}
  #xp-btn.active{border-color:rgba(205,180,255,1);background:linear-gradient(180deg,rgba(92,66,146,.95),rgba(52,36,86,.96));}
  #xp-btn span:first-child{font-size:14px;}

  #xp-panel{position:fixed;left:30px;top:112px;z-index:61;width:430px;max-width:92vw;max-height:min(680px,76vh);
    display:flex;flex-direction:column;border-radius:14px;opacity:0;transform:translateY(-8px);pointer-events:none;
    transition:opacity .3s,transform .3s;font-family:'IBM Plex Mono',ui-monospace,monospace;color:#ece6fb;
    background:linear-gradient(180deg,rgba(16,12,26,.96),rgba(9,7,16,.97));
    border:1px solid rgba(170,140,240,.3);box-shadow:0 16px 48px rgba(0,0,0,.65);backdrop-filter:blur(12px);overflow:hidden;}
  #xp-panel.open{opacity:1;transform:translateY(0);pointer-events:auto;}
  #xp-panel .xp-head{display:flex;justify-content:space-between;align-items:center;padding:14px 18px 11px;
    font-size:11px;letter-spacing:.28em;color:#cbb6ff;border-bottom:1px solid rgba(170,140,240,.15);}
  #xp-panel .xp-x{width:24px;height:24px;border-radius:50%;background:transparent;border:1px solid rgba(170,140,240,.3);color:#d6c8ff;cursor:pointer;font-size:11px;}
  #xp-panel .xp-x:hover{color:#fff;border-color:rgba(205,185,255,.7);}
  #xp-panel .xp-body{overflow-y:auto;padding:6px 6px 10px;}
  #xp-panel .xp-group{padding:12px 12px 6px;font-size:10px;letter-spacing:.24em;color:#9f86d8;}
  #xp-panel .xp-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:10px 12px;
    background:transparent;border:0;border-radius:10px;cursor:pointer;color:inherit;transition:background .15s;}
  #xp-panel .xp-row:hover{background:rgba(150,120,230,.12);}
  #xp-panel .xp-ico{font-size:19px;flex:0 0 24px;text-align:center;}
  #xp-panel .xp-lbl{flex:1;font-size:13.5px;color:#f1ecfd;}
  #xp-panel .xp-go{flex:0 0 auto;font-size:11px;color:#b69cf0;opacity:.5;transition:opacity .15s,transform .15s;}
  #xp-panel .xp-row:hover .xp-go{opacity:1;transform:translateX(2px);}
  #xp-panel .xp-foot{padding:9px 16px;font-size:10px;letter-spacing:.06em;color:rgba(236,230,251,.45);border-top:1px solid rgba(170,140,240,.12);text-align:center;}
  @media (max-width:640px){#xp-btn{top:50px;left:14px;}#xp-panel{left:14px;right:14px;width:auto;top:92px;}}
  `;
  document.head.appendChild(s);
}
