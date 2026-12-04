// Export to SketchUp: a COLLADA .dae (Z up, metres) lined up with the imported model, with the heatmap as a texture.
import { picEdge } from '../core/keystone.js';
import { D2R, clamp } from '../core/units.js';
import { downloadBlob, makeZip } from './zip.js';
import { castRay, rayBegin, rayEnd } from '../scene/beams.js';
import { PJ, personLabel } from '../scene/compute.js';
import { V, arcOf, arcVOf } from '../scene/geometry.js';
import { MODELGEO } from '../scene/model.js';
import { buildObjects } from '../scene/objects.js';
import { G } from '../scene/three.js';
import { modelOf } from '../state/bound.js';
import { S, surfaces } from '../state/live.js';
import { $, el, openModal, toast } from '../ui/dom.js';
import { dirty } from '../ui/loop.js';
import { btn } from '../ui/panel.js';
/* runs where this section ran before, in start-up order (called from main.js) */
export function initCollada() {
  $('#skpBtn').addEventListener('click', () =>
    openModal('Export to SketchUp', (b) => {
      const isM = S.mode === 'model';
      const o = {
        venue: !isM || !!S.model.ground,
        model: false,
        screens: true,
        risers: true,
        proj: true,
        beams: true,
        ppl: true,
        bake: false,
      };
      b.append(
        el(
          'p',
          'note',
          'Downloads a COLLADA (.dae) file of the layout. In SketchUp Pro / Studio on desktop: File → Import…, set the file type to COLLADA (*.dae), then pick the file. Each item comes in as a named group, sorted into Venue, Screens, Risers, Projectors, Beams and People.',
        ),
      );
      if (isM)
        b.append(
          el(
            'p',
            'note',
            'Your plan uses an imported model, so the export uses that model’s own coordinates. Import it into the original SketchUp file with <b>Options → Preserve drawing origin</b> ticked and everything lands in place on top of your existing geometry.',
          ),
        );
      const g = el('div', 'grid2');
      const ck = (k, t, dis) => {
        const l = el('label', 'check');
        const i = el('input');
        i.type = 'checkbox';
        i.id = 'f-skp-' + k;
        i.checked = o[k];
        i.disabled = !!dis;
        i.addEventListener('change', () => {
          o[k] = i.checked;
        });
        l.append(i, document.createTextNode(t));
        return l;
      };
      g.append(
        ck(
          'venue',
          isM
            ? 'Ground plane'
            : S.mode === 'theatre'
              ? 'Theatre shell'
              : S.mode === 'outdoor'
                ? 'Ground / site'
                : 'Room (walls, floor, ceiling)',
          isM && !S.model.ground,
        ),
        ck('screens', 'Screens'),
        ck('risers', 'Risers'),
        ck('proj', 'Projectors'),
        ck('beams', 'Projector beams (translucent)'),
        ck('ppl', 'People & instruments'),
      );
      if (isM) g.append(ck('model', 'Imported model geometry (leave off when importing back into the original file)'));
      b.append(g);
      const bk = el('div', 'sec');
      bk.append(
        ck('bake', 'Paint surfaces with the current “Show” view (heatmap, overlap, edges…) as textures'),
        el(
          'p',
          'note',
          'With textures on, you get a .zip: unzip it and import the .dae, keeping the textures folder beside it. Imported-model surfaces stay plain; SketchUp can’t show per-vertex colour.',
        ),
      );
      b.append(bk);
      const r = el('div', 'row');
      r.append(
        btn(
          'Download',
          async () => {
            try {
              await exportSketchUp(o);
              $('#modal').hidden = true;
            } catch (e) {
              toast('Export failed: ' + (e.message || e));
            }
          },
          'btn sm pri',
        ),
      );
      b.append(r);
    }),
  );
}
/* ============================== SKETCHUP EXPORT (COLLADA .dae, Z up, metres) ============================== */
/* app space -> the imported model's own frame (so the export lines up in the original .skp), then Y up -> Z up */
export function exportMatrix() {
  const E = new THREE.Matrix4();
  if (S.mode === 'model' && MODELGEO) {
    const m = MODELGEO.mn;
    E.makeScale(1 / (+S.model.scale || 1), 1 / (+S.model.scale || 1), 1 / (+S.model.scale || 1))
      .multiply(new THREE.Matrix4().makeRotationY(-(+S.model.rot || 0) * D2R))
      .multiply(new THREE.Matrix4().makeTranslation(m[0], m[1], m[2]));
  }
  return new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1).multiply(E);
}
/* planar grid surfaces collapse to one quad; curved screens keep a facet every ~3° in each curved direction */
export function gridQuads(sf) {
  const { nu, nv, P, N3 } = sf;
  const ref = sf.kind === 'screen' ? sf.ref : null;
  const fac = (a, n) => (ref && a ? clamp(Math.ceil(a / (3 * D2R)), 8, n - 1) : 1);
  const K = fac(ref && arcOf(ref), nu),
    J = fac(ref && arcVOf(ref), nv);
  const cols = [];
  for (let k = 0; k <= K; k++) cols.push(Math.round((k / K) * (nu - 1)));
  const rows = [];
  for (let j = 0; j <= J; j++) rows.push(Math.round((j / J) * (nv - 1)));
  const pt = (i, j) => {
    const k = j * nu + i;
    return [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]];
  };
  const a0 = V(...pt(0, 0)),
    a1 = V(...pt(1, 0)),
    a2 = V(...pt(0, 1));
  const flip =
    a1
      .clone()
      .sub(a0)
      .cross(a2.clone().sub(a0))
      .dot(V(N3[0], N3[1], N3[2])) < 0;
  const pos = [],
    uv = [];
  const push = (i, j) => {
    pos.push(...pt(i, j));
    uv.push(i / (nu - 1), j / (nv - 1));
  };
  for (let c = 0; c < cols.length - 1; c++)
    for (let r = 0; r < rows.length - 1; r++) {
      const i0 = cols[c],
        i1 = cols[c + 1],
        j0 = rows[r],
        j1 = rows[r + 1];
      const q = flip
        ? [
            [i0, j0],
            [i1, j1],
            [i1, j0],
            [i0, j0],
            [i0, j1],
            [i1, j1],
          ]
        : [
            [i0, j0],
            [i1, j0],
            [i1, j1],
            [i0, j0],
            [i1, j1],
            [i0, j1],
          ];
      q.forEach(([i, j]) => push(i, j));
    }
  return { pos, uv };
}
/* heatmap as currently shown, one pixel per sample, upscaled so SketchUp filters it smoothly */
export function surfaceTexture(sf) {
  const { nu, nv, col } = sf;
  const c = document.createElement('canvas');
  c.width = nu;
  c.height = nv;
  const x = c.getContext('2d');
  const im = x.createImageData(nu, nv);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i,
        o = ((nv - 1 - j) * nu + i) * 4;
      im.data[o] = clamp(col[k * 3] * 255, 0, 255);
      im.data[o + 1] = clamp(col[k * 3 + 1] * 255, 0, 255);
      im.data[o + 2] = clamp(col[k * 3 + 2] * 255, 0, 255);
      im.data[o + 3] = 255;
    }
  x.putImageData(im, 0, 0);
  const f = Math.max(1, Math.min(8, Math.floor(1024 / Math.max(nu, nv))));
  if (f === 1) return c;
  const b = document.createElement('canvas');
  b.width = nu * f;
  b.height = nv * f;
  const y = b.getContext('2d');
  y.imageSmoothingEnabled = true;
  y.imageSmoothingQuality = 'high';
  y.drawImage(c, 0, 0, b.width, b.height);
  return b;
}
export function meshTris(o) {
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
  const a = g.attributes.position,
    v = V(),
    out = [];
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
    out.push(v.x, v.y, v.z);
  }
  if (g !== o.geometry) g.dispose();
  return out;
}
export function collectExport(opt) {
  const nodes = [],
    mats = {},
    tex = [];
  const mat = (key, name, c, alpha = 1, img = null) => {
    if (!mats[key]) mats[key] = { name, c: c.slice ? c : [c.r, c.g, c.b], alpha, img };
    return key;
  };
  const plain = {
    screen: [0.93, 0.93, 0.93],
    room: [0.78, 0.78, 0.78],
    stage: [0.32, 0.32, 0.34],
    riser: [0.28, 0.29, 0.32],
    model: [0.8, 0.8, 0.8],
  };
  const surfMat = (sf) => {
    if (opt.bake) {
      const id = 't' + tex.length;
      tex.push({
        id,
        file: `textures/${id}-${sf.label.replace(/[^\w-]+/g, '_').slice(0, 40)}.png`,
        canvas: surfaceTexture(sf),
      });
      return mat(id, 'Brightness ' + sf.label, [1, 1, 1], 1, tex[tex.length - 1].file);
    }
    return mat(
      'k-' + sf.kind,
      { screen: 'Screen', room: 'Venue surface', stage: 'Stage', riser: 'Riser' }[sf.kind] || 'Surface',
      plain[sf.kind] || plain.room,
    );
  };
  const want = (sf) => (sf.kind === 'screen' ? opt.screens : sf.kind === 'riser' ? opt.risers : opt.venue);
  const byOwner = new Map();
  surfaces
    .filter((sf) => !sf.isModel && sf.nu > 0 && want(sf))
    .forEach((sf) => {
      const { pos, uv } = gridQuads(sf);
      const part = { pos, uv: opt.bake ? uv : null, mat: surfMat(sf) };
      const cat = sf.kind === 'screen' ? 'Screens' : sf.kind === 'riser' ? 'Risers' : 'Venue';
      const own = sf.kind === 'riser' && sf.ref ? 'rs:' + sf.ref.id : sf.key;
      let n = byOwner.get(own);
      if (!n) {
        n = { cat, name: sf.kind === 'riser' && sf.ref ? sf.ref.name : sf.label, parts: [] };
        byOwner.set(own, n);
        nodes.push(n);
      }
      n.parts.push(part);
    });
  if (opt.model && MODELGEO) {
    const T = MODELGEO.tris;
    MODELGEO.names.forEach((nm, gi) => {
      const pos = [];
      for (let i = 0; i < MODELGEO.count; i++)
        if (MODELGEO.tg[i] === gi) for (let c = 0; c < 9; c++) pos.push(T[i * 9 + c]);
      if (pos.length)
        nodes.push({
          cat: 'Imported model',
          name: nm,
          parts: [{ pos, mat: mat('k-model', 'Model surface', plain.model) }],
        });
    });
  }
  if (opt.proj || opt.ppl) {
    const keep = S.sel;
    S.sel = null;
    buildObjects();
    S.sel = keep;
    dirty.objs = true;
    G.objs.updateMatrixWorld(true);
    G.objs.children.forEach((g) => {
      if (!g.isGroup) return;
      let pk = null;
      g.traverse((o) => {
        if (!pk && o.userData.pick) pk = o.userData.pick;
      });
      if (!pk) return;
      if ((pk.kind === 'proj' && !opt.proj) || (pk.kind === 'ppl' && !opt.ppl)) return;
      let name, cat;
      if (pk.kind === 'proj') {
        const p = S.projectors.find((x) => x.id === pk.id);
        if (!p) return;
        name = `${p.name} (${modelOf(p).name})`;
        cat = 'Projectors';
      } else {
        const i = S.people.findIndex((x) => x.id === pk.id);
        if (i < 0) return;
        name = personLabel(S.people[i], i);
        cat = 'People';
      }
      const parts = [];
      g.traverse((o) => {
        if (!o.isMesh) return;
        const c = o.material.color,
          a = o.material.transparent ? o.material.opacity : 1;
        parts.push({
          pos: meshTris(o),
          mat: mat(
            'c-' + c.getHexString() + '-' + a,
            (pk.kind === 'proj' ? 'Projector ' : 'Figure ') + '#' + c.getHexString(),
            c,
            a,
          ),
        });
      });
      nodes.push({ cat, name, parts });
    });
  }
  if (opt.beams) {
    const ms = rayBegin();
    PJ.forEach((q) => {
      if (!q.on) return;
      const cs = [0, 1, 2, 3].map((i) => {
        const [X, Y] = picEdge(q, i, i, 0);
        const d = q.f
          .clone()
          .add(q.r.clone().multiplyScalar(q.cx + X))
          .add(q.u.clone().multiplyScalar(q.cy + Y))
          .normalize();
        const h = castRay(q.L, d, ms);
        return h ? h.point : q.L.clone().add(d.multiplyScalar(30));
      });
      const pos = [];
      cs.forEach((c, i) => {
        const n = cs[(i + 1) % 4];
        pos.push(q.L.x, q.L.y, q.L.z, c.x, c.y, c.z, n.x, n.y, n.z);
      });
      const col = new THREE.Color(q.p.color);
      nodes.push({
        cat: 'Beams',
        name: q.p.name + ' beam',
        parts: [{ pos, mat: mat('b-' + col.getHexString(), 'Beam ' + q.p.name, col, 0.22) }],
      });
    });
    rayEnd(ms);
  }
  return { nodes, mats, tex };
}
export const xesc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
export function writeDAE(X) {
  const F = exportMatrix(),
    v = V(),
    f = (n) => +n.toFixed(5);
  const geo = [],
    vis = [];
  let gid = 0;
  const mk = Object.keys(X.mats);
  const mid = (k) => 'm' + mk.indexOf(k);
  const cats = [...new Set(X.nodes.map((n) => n.cat))];
  cats.forEach((cat, ci) => {
    const kids = [];
    X.nodes
      .filter((n) => n.cat === cat)
      .forEach((n, ni) => {
        const inst = [];
        n.parts.forEach((pt) => {
          const id = 'g' + gid++;
          const uvOn = !!pt.uv;
          const map = new Map(),
            P = [],
            U = [],
            idx = [];
          for (let i = 0; i < pt.pos.length / 3; i++) {
            v.set(pt.pos[i * 3], pt.pos[i * 3 + 1], pt.pos[i * 3 + 2]).applyMatrix4(F);
            const p = [f(v.x), f(v.y), f(v.z)];
            const u = uvOn ? [f(pt.uv[i * 2]), f(pt.uv[i * 2 + 1])] : [];
            const key = p.concat(u).join(',');
            let k = map.get(key);
            if (k === undefined) {
              k = P.length / 3;
              map.set(key, k);
              P.push(...p);
              U.push(...u);
            }
            idx.push(k);
          }
          const tri = [];
          for (let i = 0; i + 2 < idx.length; i += 3)
            if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2])
              tri.push(idx[i], idx[i + 1], idx[i + 2]);
          if (!tri.length) return;
          geo.push(`<geometry id="${id}" name="${xesc(n.name)}"><mesh>
<source id="${id}-p"><float_array id="${id}-pa" count="${P.length}">${P.join(' ')}</float_array><technique_common><accessor source="#${id}-pa" count="${P.length / 3}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>
${uvOn ? `<source id="${id}-t"><float_array id="${id}-ta" count="${U.length}">${U.join(' ')}</float_array><technique_common><accessor source="#${id}-ta" count="${U.length / 2}" stride="2"><param name="S" type="float"/><param name="T" type="float"/></accessor></technique_common></source>\n` : ''}<vertices id="${id}-v"><input semantic="POSITION" source="#${id}-p"/></vertices>
<triangles material="mat" count="${tri.length / 3}"><input semantic="VERTEX" source="#${id}-v" offset="0"/>${uvOn ? `<input semantic="TEXCOORD" source="#${id}-t" offset="0" set="0"/>` : ''}<p>${tri.join(' ')}</p></triangles></mesh></geometry>`);
          inst.push(
            `<instance_geometry url="#${id}"><bind_material><technique_common><instance_material symbol="mat" target="#${mid(pt.mat)}">${uvOn ? '<bind_vertex_input semantic="UVSET0" input_semantic="TEXCOORD" input_set="0"/>' : ''}</instance_material></technique_common></bind_material></instance_geometry>`,
          );
        });
        if (inst.length)
          kids.push(`<node id="n${ci}_${ni}" name="${xesc(n.name)}" type="NODE">${inst.join('')}</node>`);
      });
    if (kids.length) vis.push(`<node id="c${ci}" name="${xesc(cat)}" type="NODE">\n${kids.join('\n')}\n</node>`);
  });
  const imgs = [],
    fx = [],
    mt = [];
  mk.forEach((k, i) => {
    const m = X.mats[k];
    const c = m.c.map((x) => f(x)).join(' ');
    if (m.img) imgs.push(`<image id="i${i}"><init_from>${xesc(m.img)}</init_from></image>`);
    const diff = m.img ? `<texture texture="s${i}-samp" texcoord="UVSET0"/>` : `<color>${c} 1</color>`;
    const tr =
      m.alpha < 1
        ? `<transparent opaque="A_ONE"><color>1 1 1 ${f(m.alpha)}</color></transparent><transparency><float>1</float></transparency>`
        : '';
    fx.push(
      `<effect id="fx${i}"><profile_COMMON>${m.img ? `<newparam sid="s${i}-surf"><surface type="2D"><init_from>i${i}</init_from></surface></newparam><newparam sid="s${i}-samp"><sampler2D><source>s${i}-surf</source></sampler2D></newparam>` : ''}<technique sid="common"><lambert><diffuse>${diff}</diffuse>${tr}</lambert></technique></profile_COMMON><extra><technique profile="GOOGLEEARTH"><double_sided>1</double_sided></technique></extra></effect>`,
    );
    mt.push(`<material id="m${i}" name="${xesc(m.name)}"><instance_effect url="#fx${i}"/></material>`);
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">
<asset><contributor><authoring_tool>BeamerBuddy</authoring_tool></contributor><created>${new Date().toISOString()}</created><modified>${new Date().toISOString()}</modified><unit name="meter" meter="1"/><up_axis>Z_UP</up_axis></asset>
<library_images>${imgs.join('\n')}</library_images>
<library_effects>${fx.join('\n')}</library_effects>
<library_materials>${mt.join('\n')}</library_materials>
<library_geometries>
${geo.join('\n')}
</library_geometries>
<library_visual_scenes><visual_scene id="scene" name="${xesc(S.name)}"><node id="root" name="${xesc(S.name)}" type="NODE">
${vis.join('\n')}
</node></visual_scene></library_visual_scenes>
<scene><instance_visual_scene url="#scene"/></scene>
</COLLADA>
`;
}
export async function exportSketchUp(opt) {
  const X = collectExport(opt);
  if (!X.nodes.length) {
    toast('Nothing to export. Tick at least one item.');
    return;
  }
  const base =
    (S.name || 'plan')
      .replace(/[^\w -]+/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'plan';
  const dae = writeDAE(X);
  if (!X.tex.length) {
    downloadBlob(new Blob([dae], { type: 'model/vnd.collada+xml' }), base + '.dae');
    toast('Exported ' + base + '.dae');
    return;
  }
  const files = [{ name: base + '.dae', data: new TextEncoder().encode(dae) }];
  for (const t of X.tex) {
    const b = await new Promise((r) => t.canvas.toBlob(r, 'image/png'));
    files.push({ name: t.file, data: new Uint8Array(await b.arrayBuffer()) });
  }
  downloadBlob(makeZip(files), base + '-sketchup.zip');
  toast('Exported ' + base + '-sketchup.zip. Unzip it before importing.');
}
