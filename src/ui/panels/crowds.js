// Crowd areas: drag a rectangle on the floor and it fills with people at a building-code density.
import { D2R, FT, clamp, pct } from '../../core/units.js';
import { castRay } from '../../scene/beams.js';
import { personLabel } from '../../scene/compute.js';
import { V, groundY, onBalcony, personBase, screenWorld, siteDims } from '../../scene/geometry.js';
import { personH } from '../../scene/objects.js';
import { TC, controls, labelsEl, renderer } from '../../scene/three.js';
import { fmtLen } from '../../state/bound.js';
import { PT, RISER_H, RISER_SIZES, newPerson, uid } from '../../state/plan.js';
import { save } from '../../state/storage.js';
import { S, surfaces, tab } from '../../state/live.js';
import { camMode, groundPlane, personView, ray, setMouse } from '../camera.js';
import { $, el, esc, toast } from '../dom.js';
import { guideTool, setGuideTool, wallNames } from '../guides.js';
import { typing } from '../loop.js';
import { measTool, setMeasTool } from '../measure.js';
import { btn, changed, fld, num, panel, render, sec, sel, select, setTab } from '../panel.js';
import { addBand, newRiser, stageAnchor, stagePt, typeOptions } from './people.js';
/* runs where this section ran before, in start-up order (called from main.js) */
export function initCrowds() {
  window.addEventListener('keydown', (e) => {
    if (!crowdTool || typing(e) || e.key !== 'Escape') return;
    if (crowdDrag) {
      crowdDrag = null;
      controls.enabled = camMode === 'orbit' || camMode === 'top';
    } else setCrowdTool(null);
    e.preventDefault();
  });
  labelsEl.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.ctag');
    if (!t) return;
    e.stopPropagation();
    e.preventDefault();
    crowdSel = t.dataset.id.slice(2);
    S.sel = null;
    render();
  });
}
/* ---------- crowd areas: drag a rectangle on the floor and it fills with people at a building-code density ---------- */
/* IBC 2021 Table 1004.5 occupant load factors, net floor area per person (sq ft); 'loose' is a comfortable crowd, not a code figure.
   r = seat spacing across ÷ row spacing, j = how far each person wanders from their spot (fraction of the spacing) */
export const CROWD_DENS = {
  standing: [
    ['code', 'Standing space: code maximum (5 sq ft each)', 5, 1, 0.35],
    ['loose', 'Loose standing crowd (10 sq ft each, not a code figure)', 10, 1, 0.4],
  ],
  seated: [
    ['code', 'Chairs in rows: code maximum (7 sq ft each)', 7, 0.4, 0.05],
    ['tables', 'Tables and chairs (15 sq ft each)', 15, 1, 0.25],
  ],
};
export const CROWD_FACE = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
export function faceOptions() {
  const w = wallNames();
  return [
    ['screen', 'Toward the nearest screen'],
    ['N', `North: toward the ${w.front}`],
    ['S', `South: toward the ${w.back}`],
    ['E', `East: toward the ${w.right}`],
    ['W', `West: toward the ${w.left}`],
    ['random', 'Random: everyone their own way'],
  ];
}
export let crowdTool = null,
  crowdDrag = null,
  crowdSel = null;
export function newCrowd(kind, over = {}) {
  const n = (S.crowds || []).filter((c) => c.kind === kind).length + 1;
  return Object.assign(
    {
      id: uid('c'),
      name: `${kind === 'seated' ? 'Seated' : 'Standing'} area ${n}`,
      kind,
      density: 'code',
      face: 'screen',
      cx: 0,
      cz: 0,
      w: 4,
      d: 3,
      seed: Math.floor(Math.random() * 1e9),
    },
    over,
  );
}
export function crowdDens(c) {
  const list = CROWD_DENS[c.kind] || CROWD_DENS.standing;
  return list.find((x) => x[0] === c.density) || list[0];
}
export function crowdCount(c) {
  return Math.floor((c.w * c.d * FT * FT) / crowdDens(c)[2]);
}
export function crowdOf(h) {
  return h.aud && String(h.aud).startsWith('c:') ? (S.crowds || []).find((c) => 'c:' + c.id === h.aud) || null : null;
}
/* seeded random numbers, so an area keeps its layout until it is reshuffled */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* replace the area's people: a grid sized to the code count, front rows (nearest the screen) filled first, each person facing the
   nearest screen with a little variety, and adult statures from about 5 ft to 6 ft 5 in (mean 5 ft 7 in) */
export function genCrowd(c) {
  S.people = S.people.filter((h) => h.aud !== 'c:' + c.id);
  const N = crowdCount(c);
  if (!N) return 0;
  const R = rng(c.seed),
    gauss = () => {
      let u = 0;
      for (let k = 0; k < 6; k++) u += R();
      return (u - 3) / Math.sqrt(0.5);
    };
  /* facing: the nearest screen, a compass direction on the plan (N = toward the front wall, the top of the Top view), or everyone their own way */
  const face = c.face || 'screen',
    rand = face === 'random';
  let fx = 0,
    fz = -1;
  if (face === 'screen') {
    let bd = Infinity;
    S.screens.forEach((s) => {
      const p = screenWorld(s, 0.5, 0.5).p,
        dd = Math.hypot(p.x - c.cx, p.z - c.cz);
      if (dd < bd) {
        bd = dd;
        fx = p.x - c.cx;
        fz = p.z - c.cz;
      }
    });
  } else if (CROWD_FACE[face]) [fx, fz] = CROWD_FACE[face];
  const yaw = Math.atan2(fx, fz) / D2R,
    acrossX = Math.abs(fz) >= Math.abs(fx);
  const A = acrossX ? c.w : c.d,
    B = acrossX ? c.d : c.w,
    [, , , ratio, jit] = crowdDens(c);
  const sa = Math.sqrt(((A * B) / N) * ratio),
    cols = clamp(Math.round(A / sa), 1, N),
    rows = Math.ceil(N / cols),
    ca = A / cols,
    cb = B / rows;
  /* rows run from the side facing the screen backwards */
  const toward = acrossX ? Math.sign(fz) || -1 : Math.sign(fx) || -1,
    seated = c.kind === 'seated';
  for (let k = 0; k < N; k++) {
    const r = Math.floor(k / cols),
      q = k % cols,
      inRow = Math.min(cols, N - r * cols),
      off = ((cols - inRow) * ca) / 2;
    const a = -A / 2 + off + (q + 0.5) * ca + (R() - 0.5) * 2 * jit * ca,
      b = toward * (B / 2 - (r + 0.5) * cb) + (R() - 0.5) * 2 * jit * cb;
    const x = +(c.cx + (acrossX ? a : b)).toFixed(3),
      z = +(c.cz + (acrossX ? b : a)).toFixed(3),
      stature = clamp(1.7 + 0.09 * gauss(), 1.52, 1.96);
    const lvl = S.mode === 'theatre' && S.th.bal && onBalcony(x, z, 'balcony') ? 'balcony' : 'floor';
    S.people.push(
      newPerson({
        type: seated ? 'chair' : 'standing',
        x,
        z,
        lvl,
        aud: 'c:' + c.id,
        yaw: +(rand ? R() * 360 - 180 : yaw + (R() - 0.5) * (seated ? 14 : 50)).toFixed(1),
        hh: +(seated ? (PT.chair.h * stature) / 1.75 : stature).toFixed(3),
      }),
    );
  }
  return N;
}
export function regenCrowd(c) {
  genCrowd(c);
  changed('obj');
  render();
}
export function deleteCrowd(c) {
  S.people = S.people.filter((h) => h.aud !== 'c:' + c.id);
  S.crowds = S.crowds.filter((x) => x !== c);
  if (crowdSel === c.id) crowdSel = null;
  if (S.sel && S.sel.kind === 'ppl' && !S.people.some((h) => h.id === S.sel.id)) S.sel = null;
  changed('obj');
  render();
}
/* drawing: the floor point under the cursor (stage decks, rakes and slopes included) */
export function floorPick(e) {
  setMouse(e);
  const hit = castRay(
    ray.ray.origin,
    ray.ray.direction,
    surfaces.filter((s) => !s.isModel).map((s) => s.mesh),
  );
  if (hit && hit.n.y > 0.6) return hit.point.clone();
  const p = V();
  return ray.ray.intersectPlane(S.mode === 'outdoor' ? groundPlane() : new THREE.Plane(V(0, 1, 0), 0), p) ? p : null;
}
export const CROWD_HINT = (k) => `Drag a rectangle on the floor for a ${k} area · Esc to cancel`;
export function setCrowdTool(kind) {
  crowdTool = kind;
  crowdDrag = null;
  if (kind) {
    if (measTool) setMeasTool(false);
    if (guideTool) setGuideTool(false);
  }
  renderer.domElement.style.cursor = kind ? 'crosshair' : '';
  $('#hint').textContent = kind
    ? CROWD_HINT(kind)
    : 'Drag objects to move them · drag space to orbit · WASD to walk, Q/E down/up, Shift for faster';
}
export function crowdRect(d) {
  const { W, L } = siteDims(),
    walled = S.mode === 'indoor' || S.mode === 'theatre',
    cl = (v, m) => (walled ? clamp(v, 0, m) : v);
  const x0 = cl(Math.min(d.a.x, d.b.x), W),
    x1 = cl(Math.max(d.a.x, d.b.x), W),
    z0 = cl(Math.min(d.a.z, d.b.z), L),
    z1 = cl(Math.max(d.a.z, d.b.z), L);
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
}
export function crowdDown(e) {
  const p = floorPick(e);
  if (!p) {
    toast('Drag on the floor.');
    return;
  }
  crowdDrag = { a: p, b: p.clone() };
  controls.enabled = false;
  renderer.domElement.setPointerCapture(e.pointerId);
}
export function crowdMove(e) {
  if (!crowdDrag) return;
  const p = floorPick(e);
  if (p) crowdDrag.b = p;
}
export function crowdUp() {
  if (!crowdDrag) return;
  const r = crowdRect(crowdDrag),
    kind = crowdTool;
  crowdDrag = null;
  controls.enabled = camMode === 'orbit' || camMode === 'top';
  if (r.w < 0.6 || r.d < 0.6) {
    toast('Drag a bigger rectangle: at least 2 × 2 ft.');
    return;
  }
  const c = newCrowd(kind, { cx: +r.cx.toFixed(3), cz: +r.cz.toFixed(3), w: +r.w.toFixed(3), d: +r.d.toFixed(3) });
  S.crowds.push(c);
  const n = genCrowd(c);
  setCrowdTool(null);
  crowdSel = c.id;
  S.sel = null;
  changed('obj');
  if (tab !== 'ppl') setTab('ppl');
  else render();
  toast(
    n
      ? `${c.name}: ${n} ${kind === 'seated' ? 'seated' : 'standing'} people`
      : 'That area is too small for anyone at this density.',
  );
}
/* outlines: the one being drawn, and every area while the People tab is open (the selected one brighter) */
export function crowdOutline(seg, r, col) {
  const pts = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ].map(([u, v]) => [r.cx + (u * r.w) / 2, r.cz + (v * r.d) / 2]),
    n = 12;
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < n; k++) {
      const P = (t) => {
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t,
          z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
        return V(x, groundY(x, z) + 0.03, z);
      };
      seg(P(k / n), P((k + 1) / n), col);
    }
}
export function crowdSegs(seg) {
  if (camMode === 'pov') return;
  if (crowdDrag) crowdOutline(seg, crowdRect(crowdDrag), TC['--accent']);
  if (tab === 'ppl')
    (S.crowds || []).forEach((c) => crowdOutline(seg, c, c.id === crowdSel ? TC['--accent'] : TC['--edge']));
}
export function crowdLabels(items) {
  if (camMode === 'pov') return;
  if (crowdDrag) {
    const r = crowdRect(crowdDrag),
      c = { kind: crowdTool, density: 'code', w: r.w, d: r.d };
    items.push({
      id: 'c:draw',
      dist: true,
      pos: V(r.cx, groundY(r.cx, r.cz) + 0.05, r.cz),
      h: `<span class="mv">${fmtLen(r.w, 1)} × ${fmtLen(r.d, 1)}</span><i class="d">${crowdCount(c)} ${crowdTool} · ${crowdDens(c)[2]} sq ft each</i>`,
    });
  }
  if (tab === 'ppl')
    (S.crowds || []).forEach((c) =>
      items.push({
        id: 'c:' + c.id,
        dist: true,
        cls: 'ctag',
        sel: c.id === crowdSel,
        pos: V(c.cx, groundY(c.cx, c.cz) + 0.05, c.cz),
        h: `<i class="d">${esc(c.name)}</i>${S.people.filter((h) => h.aud === 'c:' + c.id).length} people`,
      }),
    );
}
/* warnings: people in an area are reported together, one line per area */
export function shadowGroups(st) {
  const out = [],
    by = {};
  if (!st || !st.shadowBy) return out;
  S.people.forEach((h, i) => {
    const n = st.shadowBy[i];
    if (!n) return;
    const c = crowdOf(h);
    if (!c) {
      out.push({ t: personLabel(h, i), n, k: 0 });
      return;
    }
    const g = by[c.id] || (by[c.id] = { t: c.name, n: 0, k: 0 });
    g.n += n;
    g.k++;
  });
  return out.concat(Object.values(by));
}
export function shadowText(g, x, N) {
  return g.k
    ? `${g.k} ${g.k === 1 ? 'person' : 'people'} in ${g.t} cast shadows on ${x.name} (up to ${pct(Math.min(1, g.n / N))} of it).`
    : `${g.t} casts a shadow on ${x.name} (${pct(g.n / N)} of its area).`;
}
export function renderCrowds() {
  const s = sec('Crowd areas', [
    btn('+ Standing area', () => setCrowdTool('standing')),
    btn('+ Seated area', () => setCrowdTool('seated')),
  ]);
  s.append(
    el(
      'p',
      'note',
      'Click a button, then drag a rectangle on the floor. It fills with people at the occupant load allowed by the building code (IBC Table 1004.5, net floor area): 5 sq ft each standing, 7 sq ft each on chairs, 15 sq ft at tables and chairs. Heights vary across adult sizes. Everyone faces the nearest screen unless you pick a compass direction (north is the top of the Top view) or Random, where each person faces their own way, as in an installation. Check your local code and fire marshal for the real limit.',
    ),
  );
  const list = el('div', 'list');
  (S.crowds || []).forEach((c) => {
    const it = el('button', 'item');
    it.type = 'button';
    it.setAttribute('aria-current', c.id === crowdSel ? 'true' : 'false');
    const d = el('span', 'dot');
    d.style.background = 'var(--person)';
    const n = S.people.filter((h) => h.aud === 'c:' + c.id).length,
      mid = el('div');
    mid.style.minWidth = '0';
    mid.append(
      el('div', 'nm', esc(c.name)),
      el(
        'div',
        'sub',
        `${n} ${c.kind} · ${fmtLen(c.w, 1)} × ${fmtLen(c.d, 1)} · ${crowdDens(c)[2]} sq ft each · ${{ screen: 'facing screen', N: 'facing N', S: 'facing S', E: 'facing E', W: 'facing W', random: 'random facing' }[c.face || 'screen']}`,
      ),
    );
    it.append(d, mid, el('div', 'ro'));
    it.addEventListener('click', () => {
      crowdSel = c.id === crowdSel ? null : c.id;
      render();
    });
    list.append(it);
  });
  if (!(S.crowds || []).length) list.append(el('p', 'note', 'No crowd areas yet.'));
  s.append(list);
  panel.append(s);
  const c = (S.crowds || []).find((x) => x.id === crowdSel);
  if (!c) return;
  const e = sec(c.name, [
    btn('Reshuffle', () => {
      c.seed = Math.floor(Math.random() * 1e9);
      regenCrowd(c);
    }),
    btn('Delete', () => deleteCrowd(c), 'btn sm danger'),
  ]);
  const g = el('div', 'grid2');
  const nm = el('input');
  nm.type = 'text';
  nm.id = 'f-' + c.id + '-name';
  nm.value = c.name;
  nm.addEventListener('input', () => {
    c.name = nm.value;
    save();
  });
  g.append(
    fld('Name', nm, { wide: true }),
    fld(
      'People',
      sel(
        c,
        'kind',
        [
          ['standing', 'Standing'],
          ['seated', 'Seated'],
        ],
        {
          after: () => {
            c.density = 'code';
            regenCrowd(c);
          },
        },
      ),
    ),
    fld(
      'Density',
      sel(
        c,
        'density',
        CROWD_DENS[c.kind].map((x) => [x[0], x[1]]),
        { after: () => regenCrowd(c) },
      ),
    ),
    fld('Facing', sel(c, 'face', faceOptions(), { id: 'f-' + c.id + '-face', after: () => regenCrowd(c) }), {
      wide: true,
    }),
    fld('Width (across)', num(c, 'w', { min: 0.6, max: 500, after: () => genCrowd(c) })),
    fld('Depth (front to back)', num(c, 'd', { min: 0.6, max: 500, after: () => genCrowd(c) })),
    fld('Centre X', num(c, 'cx', { min: -500, max: 1500, after: () => genCrowd(c) })),
    fld('Centre Z', num(c, 'cz', { min: -500, max: 1500, after: () => genCrowd(c) })),
  );
  const area = c.w * c.d * FT * FT;
  e.append(
    g,
    el(
      'p',
      'note',
      `${area.toFixed(0)} sq ft ÷ ${crowdDens(c)[2]} sq ft per person = <b>${crowdCount(c)}</b> people. Moving or editing a single person in this area is kept until the area is changed or reshuffled.`,
    ),
  );
  if (S.people.length > 1000)
    e.append(
      el(
        'p',
        'note warn',
        `${S.people.length} people in the plan: brightness and shadow checks get slower with very large crowds.`,
      ),
    );
  panel.append(e);
}
export function renderPpl() {
  const s = sec('People & performers');
  const g = el('div', 'row');
  const ty = el('select');
  ty.id = 'f-ppl-newtype';
  typeOptions().forEach((o) => {
    const og = el('optgroup');
    og.label = o.group;
    o.items.forEach((it) => {
      const op = el('option');
      op.value = it[0];
      op.textContent = it[1];
      og.append(op);
    });
    ty.append(og);
  });
  try {
    ty.value = localStorage.getItem('throwline:ptype') || 'standing';
  } catch (e) {}
  if (!ty.value) ty.value = 'standing';
  ty.addEventListener('change', () => {
    try {
      localStorage.setItem('throwline:ptype', ty.value);
    } catch (e) {}
  });
  const add = (n) => {
    const { W, L } = siteDims();
    const ref = S.sel && S.sel.kind === 'ppl' && S.people.find((h) => h.id === S.sel.id);
    const z = ref ? ref.z : L * 0.5;
    const x0 = ref ? ref.x : W / 2;
    const A = stageAnchor();
    let last;
    const yaw = PT[ty.value].g === 'Musicians' ? A.yaw : ref ? ref.yaw || 0 : 0;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? (ref ? 0.8 : 0) : (i - (n - 1) / 2) * 0.75;
      last = newPerson({ type: ty.value, yaw, x: clamp(x0 + off, 0, W), z: clamp(n === 1 && ref ? z + 0.4 : z, 0, L) });
      S.people.push(last);
    }
    S.sel = { kind: 'ppl', id: last.id };
    changed('obj');
    render();
  };
  g.append(
    ty,
    btn('+ Add one', () => add(1)),
    btn('+ Add row of 8', () => add(8)),
    btn(
      'Clear people',
      () => {
        S.people = [];
        if (S.sel && S.sel.kind === 'ppl') S.sel = null;
        changed('obj');
        render();
      },
      'btn sm danger',
    ),
  );
  s.append(g);
  s.append(
    el(
      'p',
      'note',
      'Bodies are capsules sized by posture; instruments (kit, guitar neck, mic stand, keyboard, cello, DJ booth) are added as extra shapes. Anything they block from a projector shows as a shadow on the surface. Performers face the direction set by “Facing”, and anyone standing on a riser is lifted to its top.',
    ),
  );
  const sum = el('ul', 'msgs');
  sum.dataset.ro = 'pplsum';
  s.append(sum);
  const list = el('div', 'list');
  S.people.forEach((h, i) => {
    if (crowdOf(h)) return;
    const it = el('button', 'item');
    it.type = 'button';
    it.setAttribute('aria-current', S.sel && S.sel.id === h.id ? 'true' : 'false');
    const d = el('span', 'dot');
    d.style.background = PT[h.type] && PT[h.type].g === 'Musicians' ? 'var(--prop)' : 'var(--person)';
    const up = personBase(h) - groundY(h.x, h.z);
    const mid = el('div');
    mid.style.minWidth = '0';
    mid.append(
      el('div', 'nm', esc(personLabel(h, i))),
      el(
        'div',
        'sub',
        `X ${fmtLen(h.x, 1)} · Z ${fmtLen(h.z, 1)} · ${fmtLen(personH(h), 2)} tall${up > 0.01 ? ` · on riser +${fmtLen(up, 2)}` : ''}`,
      ),
    );
    const ro = el('div', 'ro');
    ro.dataset.ro = 'hlist-' + h.id;
    it.append(d, mid, ro);
    it.addEventListener('click', () => select('ppl', h.id));
    list.append(it);
  });
  const inCrowds = S.people.filter(crowdOf).length;
  if (inCrowds) list.append(el('p', 'note', `Plus ${inCrowds} people in crowd areas (below).`));
  s.append(list);
  panel.append(s);
  renderCrowds();
  const h = S.sel && S.sel.kind === 'ppl' && S.people.find((a) => a.id === S.sel.id);
  if (h) {
    const e = sec(personLabel(h, S.people.indexOf(h)), [
      btn('View from here', () => personView(h)),
      btn('Duplicate', () => {
        const c = { ...h, id: uid('h'), x: h.x + 0.8 };
        S.people.push(c);
        S.sel = { kind: 'ppl', id: c.id };
        changed('obj');
        render();
      }),
      btn(
        'Delete',
        () => {
          S.people = S.people.filter((a) => a !== h);
          S.sel = null;
          changed('obj');
          render();
        },
        'btn sm danger',
      ),
    ]);
    const g2 = el('div', 'grid2');
    g2.append(
      fld(
        'Posture / role',
        sel(h, 'type', typeOptions(), {
          after: () => {
            h.hh = null;
            render();
          },
        }),
      ),
      fld(
        'Height (top of head)',
        (() => {
          const o = { hh: personH(h), id: h.id };
          return num(o, 'hh', {
            min: 0.3,
            max: 3,
            after: () => {
              h.hh = o.hh;
            },
          });
        })(),
      ),
    );
    g2.append(
      fld('X', num(h, 'x', { min: -500, max: 1500 })),
      fld('Z', num(h, 'z', { min: -500, max: 1500 })),
      fld('Facing (yaw °)', num(h, 'yaw', { kind: 'n', step: 5, min: -360, max: 360 })),
    );
    if (S.mode === 'theatre' && S.th.bal)
      g2.append(
        fld(
          'Level',
          sel(
            h,
            'lvl',
            [
              ['floor', 'House floor / stage'],
              ['balcony', 'Balcony'],
            ],
            { after: () => render() },
          ),
        ),
      );
    e.append(g2);
    e.append(
      el(
        'p',
        'note',
        'Facing 0° looks toward +Z (out from the front wall toward the audience). Use 180° for someone looking at the front-wall screen.',
      ),
    );
    panel.append(e);
  }
  const rs = sec('Stage risers', [
    btn('+ Add riser', () => {
      const A = stageAnchor();
      const r = newRiser({ yaw: A.yaw, ...stagePt(A, 0, 2.5) });
      S.risers.push(r);
      S.sel = { kind: 'rsr', id: r.id };
      changed('surf');
      render();
    }),
    btn('+ Add band', addBand),
  ]);
  rs.append(
    el(
      'p',
      'note',
      'Risers block light, lift anyone standing on them, and receive projection on every face (their gain defaults to black stage carpet). “Add band” places a drum riser, a keys riser and a drummer, keyboardist, guitarist, bassist and vocalist in front of the first screen.',
    ),
  );
  const rl = el('div', 'list');
  (S.risers || []).forEach((r) => {
    const it = el('button', 'item');
    it.type = 'button';
    it.setAttribute('aria-current', S.sel && S.sel.id === r.id ? 'true' : 'false');
    const d = el('span', 'dot');
    d.style.background = 'var(--riser-base)';
    d.style.border = '1px solid var(--edge)';
    const mid = el('div');
    mid.style.minWidth = '0';
    mid.append(
      el('div', 'nm', esc(r.name)),
      el('div', 'sub', `${fmtLen(r.w, 2)} × ${fmtLen(r.d, 2)} · ${fmtLen(r.h, 2)} high`),
    );
    it.append(d, mid, el('div', 'ro', ''));
    it.addEventListener('click', () => select('rsr', r.id));
    rl.append(it);
  });
  if (!(S.risers || []).length) rl.append(el('p', 'note', 'No risers in this plan.'));
  rs.append(rl);
  panel.append(rs);
  const r = S.sel && S.sel.kind === 'rsr' && (S.risers || []).find((a) => a.id === S.sel.id);
  if (r) {
    const e = sec(r.name, [
      btn('Duplicate', () => {
        const c = { ...r, id: uid('r'), name: r.name + ' copy', x: r.x + r.w };
        S.risers.push(c);
        S.sel = { kind: 'rsr', id: c.id };
        changed('surf');
        render();
      }),
      btn(
        'Delete',
        () => {
          S.risers = S.risers.filter((a) => a !== r);
          S.sel = null;
          changed('surf');
          render();
        },
        'btn sm danger',
      ),
    ]);
    const g3 = el('div', 'grid2');
    const nm = el('input');
    nm.type = 'text';
    nm.id = 'f-' + r.id + '-name';
    nm.value = r.name;
    nm.addEventListener('input', () => {
      r.name = nm.value;
      changed();
    });
    const sizeKey = RISER_SIZES.find(
      (z) =>
        z[0] !== 'custom' &&
        z[0]
          .split('x')
          .map(Number)
          .every((v, i) => Math.abs(v - (i ? r.d : r.w)) < 0.005),
    );
    const so = { v: sizeKey ? sizeKey[0] : 'custom', id: r.id };
    const hk = RISER_H.find((z) => z[0] !== 'custom' && Math.abs(+z[0] - r.h) < 0.005);
    const ho = { v: hk ? hk[0] : 'custom', id: r.id };
    g3.append(
      fld('Name', nm, { wide: true }),
      fld(
        'Deck size',
        sel(so, 'v', RISER_SIZES, {
          id: 'f-' + r.id + '-size',
          on: 'surf',
          after: () => {
            if (so.v !== 'custom') {
              const [w, d] = so.v.split('x').map(Number);
              r.w = w;
              r.d = d;
              render();
            }
          },
        }),
      ),
      fld(
        'Height',
        sel(ho, 'v', RISER_H, {
          id: 'f-' + r.id + '-hset',
          on: 'surf',
          after: () => {
            if (ho.v !== 'custom') {
              r.h = +ho.v;
              render();
            }
          },
        }),
      ),
    );
    g3.append(
      fld('Width', num(r, 'w', { min: 0.2, max: 40, on: 'surf' })),
      fld('Depth', num(r, 'd', { min: 0.2, max: 40, on: 'surf' })),
      fld('Height', num(r, 'h', { min: 0.05, max: 5, on: 'surf' })),
      fld('Surface gain', num(r, 'gain', { kind: 'n', step: 0.02, min: 0, max: 2, on: 'surf' })),
    );
    g3.append(
      fld('X (centre)', num(r, 'x', { min: -500, max: 1500, on: 'surf' })),
      fld('Z (centre)', num(r, 'z', { min: -500, max: 1500, on: 'surf' })),
      fld('Rotation °', num(r, 'yaw', { kind: 'n', step: 5, min: -360, max: 360, on: 'surf' })),
    );
    e.append(g3);
    const on = S.people.filter(
      (h) => personBase(h) - groundY(h.x, h.z) > 0.01 && Math.abs(personBase(h) - (groundY(r.x, r.z) + r.h)) < 0.005,
    );
    e.append(
      el(
        'p',
        'note',
        on.length
          ? `Standing on it: ${on.map((h) => esc(personLabel(h, S.people.indexOf(h)))).join(', ')}.`
          : 'Nobody is standing on this riser.',
      ),
    );
    panel.append(e);
  }
}
