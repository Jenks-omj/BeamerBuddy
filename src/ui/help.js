// Plain-language help (the ? buttons) and the plain verdicts next to the numbers.
import { clamp, pct } from '../core/units.js';
import { stats } from '../scene/compute.js';
import { S } from '../state/live.js';
import { el, esc } from './dom.js';
import { projWarnings } from './panels/report.js';
import { shiftState } from './readouts.js';
export let helpPop;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initHelp() {
  helpPop = el('div', 'helppop');
  helpPop.hidden = true;
  helpPop.setAttribute('role', 'dialog');
  document.body.append(helpPop);
  document.addEventListener('click', (e) => {
    if (helpFor && !helpPop.contains(e.target)) closeHelp();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && helpFor) closeHelp();
  });
  window.addEventListener('resize', closeHelp);
  document.addEventListener('scroll', closeHelp, true);
}
/* ============================== PLAIN-LANGUAGE HELP ============================== */
/* a ⓘ next to the jargon: one or two plain sentences and an everyday example. Lengths follow the current units */
export const u1 = () => (S.units === 'ft' ? '3 ft' : '1 m'),
  u15 = () => (S.units === 'ft' ? '4.5 ft' : '1.5 m');
export const HELP = {
  lumens: {
    t: 'Lumens',
    d: () =>
      'How much light the projector puts out in total. More lumens let you make a bigger image, or keep it bright in a room with some light. Doubling the image width needs about four times the lumens.',
  },
  nits: {
    t: 'Brightness on the image (nits, fL, lux)',
    d: () =>
      'Nits (and foot-lamberts) are how bright the image looks to a visitor. Lux is how much light lands on the surface. A cinema is around 50 nits, a dim gallery projection 100–150, a lit lobby needs 300 or more.',
  },
  target: {
    t: 'Target brightness',
    d: () =>
      'How bright you want the image to look. The heatmap and the warnings compare every point against it. Darker rooms need a lower target: 60–120 nits in blackout or a dim gallery, 300+ with room light.',
  },
  ambient: {
    t: 'Room light (ambient)',
    d: () =>
      'Light in the room that isn’t from the projector: spotlights, exit signs, daylight. It doesn’t make the image dimmer, but it lifts the blacks to grey, so the image looks washed out. Less room light = more contrast.',
  },
  derate: {
    t: 'Lumen derate',
    d: () =>
      'Projectors rarely reach their spec-sheet lumens once colour is calibrated and the lamp or laser ages. The derate scales every projector down to a realistic figure; 80–85% is a common planning number.',
  },
  uniformity: {
    t: 'Uniformity',
    d: () =>
      'Images are brighter in the middle than at the corners. 90% means the corners get about 90% of the centre’s light.',
  },
  gain: {
    t: 'Surface gain',
    d: () =>
      'How much light a surface reflects back toward the audience, compared with a matte white screen (1.0). White paint is about 0.8–0.9, grey 0.3–0.5, black about 0.05. Higher gain looks brighter.',
  },
  contrast: {
    t: 'Contrast',
    d: () =>
      'How much brighter the image’s whites are than the room-lit blacks. Over 50:1 looks rich; under 10:1 looks washed out.',
  },
  throw: {
    t: 'Throw ratio and zoom',
    d: () =>
      `How far back the projector stands for each unit of image width. A 1.5:1 lens needs to be ${u15()} back for every ${u1()} of image width. A zoom lens covers a range, and the slider picks a point in it.`,
  },
  shift: {
    t: 'Lens shift',
    d: () =>
      'Slides the picture up, down or sideways without tilting the projector, so the image stays rectangular. V is up/down in % of image height, H is sideways in % of image width. Every lens has a limit; the app warns when you reach it.',
  },
  offset: {
    t: 'Fixed lens offset',
    d: () =>
      'Some projectors (especially short-throw ones) can’t shift: their image always sits a set amount above the lens. They’re installed level, at the height that offset needs.',
  },
  mount: {
    t: 'Mounting',
    d: () =>
      'How the projector is installed: upright on a table, upside down from the ceiling, or on its side for a tall (portrait) image. Not every model can do every mount; the list greys out the ones it can’t.',
  },
  output: {
    t: 'Light output',
    d: () =>
      'Runs the projector below full power (eco mode, or dimmed to match another projector). 100% is full brightness.',
  },
  keystone: {
    t: 'Off-axis and keystone',
    d: () =>
      'When a projector isn’t square to the surface the picture becomes a trapezoid ("keystone") and one side is dimmer. Small angles can be corrected digitally; big ones lose resolution and brightness.',
  },
  content: {
    t: 'Content aspect',
    d: () =>
      'The shape of your artwork. If it doesn’t match the projector’s chip, the picture uses part of the frame (with black bars) and the rest of the light is wasted.',
  },
  edges: {
    t: 'Image edges',
    d: () =>
      'Shows where each projector’s picture lands, outlined in its colour, so you can see coverage and gaps at a glance.',
  },
  blend: {
    t: 'Overlap and blending',
    d: () =>
      'Where two projectors overlap, their light adds up. Media servers fade each edge so the join is invisible; the overlap view shows where that happens.',
  },
  shadow: {
    t: 'Shadows',
    d: () =>
      'People and objects between a projector and the image block the light. The app checks every person and instrument you place and darkens the patches they shadow.',
  },
  quality: {
    t: 'Resolution (sample density)',
    d: () =>
      'How finely the app measures light across surfaces. Fine is more accurate; Draft is faster on slow computers. It doesn’t change the projector.',
  },
  guides: {
    t: 'Guides',
    d: () =>
      'Dotted lines on the floor at set distances from the walls, like tape on the floor of the space. Dragged objects snap onto them.',
  },
  heat: {
    t: 'Reading the heatmap',
    d: () =>
      'Colours show how bright each spot looks: dark purple is dim, orange to pale yellow is bright. The ▼ on the scale marks your target; you want the image at or a little above it, and as even as possible.',
  },
};
/* fields get their ⓘ from their label */
export const HELP_BY_LABEL = [
  [/^Lumens/, 'lumens'],
  [/^Target \(nits\)/, 'target'],
  [/^Ambient/, 'ambient'],
  [/^Lumen derate/, 'derate'],
  [/^Uniformity/, 'uniformity'],
  [/gain$/i, 'gain'],
  [/^Zoom/, 'throw'],
  [/^Lens shift/, 'shift'],
  [/^Mounting$/, 'mount'],
  [/^Light output/, 'output'],
  [/^Content aspect/, 'content'],
  [/^Resolution/, 'quality'],
];
export let helpFor = null;
export function closeHelp() {
  helpPop.hidden = true;
  if (helpFor) helpFor.setAttribute('aria-expanded', 'false');
  helpFor = null;
}
export function help(key) {
  const b = el('button', 'helpbtn', '?');
  b.type = 'button';
  b.setAttribute('aria-label', 'What is ' + HELP[key].t + '?');
  b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (helpFor === b) {
      closeHelp();
      return;
    }
    closeHelp();
    const h = HELP[key];
    helpPop.innerHTML = `<b>${esc(h.t)}</b><p>${esc(h.d())}</p>`;
    helpPop.hidden = false;
    helpFor = b;
    b.setAttribute('aria-expanded', 'true');
    const r = b.getBoundingClientRect(),
      w = Math.min(300, innerWidth - 24);
    helpPop.style.width = w + 'px';
    helpPop.style.left = clamp(r.left - w / 2 + r.width / 2, 12, innerWidth - w - 12) + 'px';
    const below = r.bottom + 8,
      ph = helpPop.offsetHeight;
    helpPop.style.top = (below + ph > innerHeight - 8 ? Math.max(8, r.top - ph - 8) : below) + 'px';
  });
  return b;
}
/* ---------- plain verdicts next to the numbers ---------- */
export function projVerdict(p) {
  const st = stats.proj[p.id];
  if (!st) return '';
  if (!st.q.on) return '<span class="muted">Switched off.</span>';
  if (!st.tgt) return '<span class="bad">Not hitting a surface yet.</span> Use “Aim at target”.';
  const k = st.avg / S.target,
    b =
      k >= 1
        ? `<span class="ok">Bright enough</span>${k > 1.6 ? ' with plenty to spare' : k > 1.15 ? ' with some headroom' : ''}`
        : k >= 0.8
          ? `<span class="warn">A little dim</span>, about ${Math.round((1 - k) * 100)}% under the target`
          : `<span class="bad">Too dim for this light</span>, about ${Math.round((1 - k) * 100)}% under the target`;
  const ang =
    st.keystone == null
      ? ''
      : st.keystone <= 8
        ? 'square to the surface'
        : st.keystone <= 20
          ? 'a little angled to the surface'
          : '<span class="warn">strongly angled</span>: the image will be keystoned';
  const sh = shiftState(p),
    bits = [b, ang];
  if (sh && sh.max) bits.push('<span class="warn">at the limit of its lens shift</span>');
  if (projWarnings(p).some((w) => w.lvl === 'bad')) bits.push('<span class="bad">see the warnings below</span>');
  return bits.filter(Boolean).join(' · ') + '.';
}
export function screenVerdict(x) {
  const st = stats.scr[x.id];
  if (!st) return '';
  if (!st.cov) return '<span class="warn">No projection reaches it yet.</span>';
  const k = st.avg / S.target,
    u = st.mn > 0 ? st.mx / st.mn : Infinity;
  const b =
    k >= 1
      ? '<span class="ok">Bright enough</span>'
      : k >= 0.8
        ? '<span class="warn">A little dim</span>'
        : '<span class="bad">Too dim</span>';
  const ev =
    u <= 1.6
      ? 'evenly lit'
      : u <= 3
        ? 'a little uneven'
        : `<span class="warn">patchy</span>: the brightest spot is ${isFinite(u) ? u.toFixed(0) + '×' : 'far brighter than'} the dimmest`;
  const cov = st.cov >= 0.98 ? 'fully covered' : `<span class="warn">${pct(1 - st.cov)} not covered</span>`;
  return `${b}, ${ev}, ${cov}${st.shd > 0.001 ? ', <span class="warn">with shadows on it</span>' : ''}.`;
}
