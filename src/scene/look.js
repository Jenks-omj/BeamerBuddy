// Heatmap colours and the venue look (shading, pattern, edges) shared by the room and imported-model surfaces.
import { clamp } from '../core/units.js';
import { G, TC } from './three.js';
import { CMAX, CUNI } from './content.js';
import { modelCutPlanes } from './model.js';
import { S } from '../state/live.js';
export let CMAT, VMAT;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initLook() {
  CMAT = { front: cMat(THREE.FrontSide), double: cMat(THREE.DoubleSide) };
  VMAT = {
    front: cMat(THREE.FrontSide, { venue: true, content: false }),
    double: cMat(THREE.DoubleSide, { venue: true, content: false }),
    cfront: cMat(THREE.FrontSide, { venue: true }),
    cdouble: cMat(THREE.DoubleSide, { venue: true }),
  };
}
/* ---------- colors ---------- */
export const RAMP = [
  [0, [24, 18, 66]],
  [0.2, [72, 38, 138]],
  [0.42, [160, 48, 140]],
  [0.62, [230, 86, 62]],
  [0.82, [248, 166, 58]],
  [1, [253, 244, 180]],
];
export function ramp(t) {
  t = clamp(t, 0, 1);
  for (let i = 1; i < RAMP.length; i++) {
    if (t <= RAMP[i][0]) {
      const [t0, c0] = RAMP[i - 1],
        [t1, c1] = RAMP[i];
      const f = (t - t0) / (t1 - t0);
      return [c0[0] + (c1[0] - c0[0]) * f, c0[1] + (c1[1] - c0[1]) * f, c0[2] + (c1[2] - c0[2]) * f].map(
        (v) => v / 255,
      );
    }
  }
  return RAMP[RAMP.length - 1][1].map((v) => v / 255);
}
export function scaleRange() {
  return S.lumUnit === 'lux' ? [3, 3000] : [1, 1000];
} // nits or lux
export function tFor(val) {
  const [a, b] = scaleRange();
  return val <= 0 ? 0 : (Math.log10(val) - Math.log10(a)) / (Math.log10(b) - Math.log10(a));
}
/* venue look: the room and imported-model surfaces share these, for face shading, a world-space pattern and see-through */
export const LUNI = { AL: { value: 1 }, PAT: { value: 0 }, GS: { value: 1 }, SH: { value: 0 } };
export function cMat(side, { venue = false, content = true } = {}) {
  let f = '';
  if (content)
    for (let k = 0; k < CMAX; k++) {
      const w = (k < 4 ? 'vW0.' : 'vW1.') + 'xyzw'[k % 4];
      f += `  if(${w}>0.){vec3 d=vPos-PL[${k}];float z=dot(d,PF[${k}]);if(z>0.){vec3 hk=PH[${k}]*vec3(vec2(dot(d,PR[${k}]),dot(d,PU[${k}]))/z-PG[${k}].xy,1.);vec2 uv=hk.xy/max(hk.z,1e-6)/PG[${k}].zw*PA[${k}].xy*PA[${k}].z+.5;if(hk.z<=0.)uv=vec2(-1.);
    if(uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.)c+=texture2D(T[${k}],uv).rgb*${w}*EXP;}}\n`;
    }
  const vf = venue
    ? `vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));vec3 an=abs(n);float vf=mix(1.,.58+.42*abs(dot(n,vec3(.36,.82,.44))),SH);
  if(PAT>.5){vec3 p=vPos/GS;
    if(PAT<1.5){vec3 d=abs(fract(p+.5)-.5)/max(fwidth(p),vec3(1e-4));float l=9.;if(an.x<.9)l=min(l,d.x);if(an.y<.9)l=min(l,d.y);if(an.z<.9)l=min(l,d.z);vf*=mix(.6,1.,clamp(l-.6,0.,1.));}
    else{vec3 q=floor(p-n*.01);vf*=mod(q.x+q.y+q.z,2.)<.5?.82:1.;}}
  c*=vf;
`
    : '';
  const m = new THREE.ShaderMaterial({
    uniforms: venue ? { ...CUNI, ...LUNI } : CUNI,
    vertexColors: true,
    side,
    clipping: venue,
    extensions: { derivatives: venue },
    vertexShader: `attribute vec4 cw0;attribute vec4 cw1;varying vec4 vW0;varying vec4 vW1;varying vec3 vPos;varying vec3 vCol;
#include <clipping_planes_pars_vertex>
void main(){vW0=cw0;vW1=cw1;vCol=color;vec4 wp=modelMatrix*vec4(position,1.);vPos=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <clipping_planes_vertex>
}`,
    fragmentShader: `uniform float EXP;uniform sampler2D T[${CMAX}];uniform vec3 PL[${CMAX}];uniform vec3 PR[${CMAX}];uniform vec3 PU[${CMAX}];uniform vec3 PF[${CMAX}];uniform vec4 PG[${CMAX}];uniform vec4 PA[${CMAX}];uniform mat3 PH[${CMAX}];
uniform float AL;uniform float PAT;uniform float GS;uniform float SH;
varying vec4 vW0;varying vec4 vW1;varying vec3 vPos;varying vec3 vCol;
#include <clipping_planes_pars_fragment>
void main(){
#include <clipping_planes_fragment>
vec3 c=vCol;
${vf}${f}  gl_FragColor=vec4(min(c,vec3(1.)),${venue ? 'AL' : '1.'});}`,
  });
  m.userData.shared = true;
  return m;
}
export const LOOK_COLS = [
  ['theme', 'Theme grey'],
  ['#CBB89D', 'Warm sand'],
  ['#9FB4CC', 'Cool blue'],
  ['#A9BBA2', 'Sage'],
  ['#E9E6DF', 'Off-white'],
  ['#5B6068', 'Charcoal'],
];
export const LOOK_PRESETS = [
  ['Plain', { col: 'theme', shade: false, style: 'solid', pat: 'none', edges: true }],
  ['Clay', { col: '#CBB89D', shade: true, style: 'solid', pat: 'none', edges: true }],
  ['Blueprint', { col: '#9FB4CC', shade: true, style: 'solid', pat: 'grid', edges: true }],
  ['See-through', { col: 'theme', shade: true, style: 'ghost', pat: 'none', edges: true }],
  ['Lines only', { col: 'theme', shade: false, style: 'lines', pat: 'none', edges: true }],
];
export function isVenueSurf(sf) {
  return sf.kind === 'room' || sf.kind === 'stage' || !!sf.isModel;
}
/* apply the look to the shared venue materials and the venue edge lines */
export function applyLook() {
  const L = S.look,
    see = L.style !== 'solid';
  LUNI.AL.value = L.style === 'lines' ? 0.05 : L.style === 'ghost' ? clamp(+L.op || 0.45, 0.05, 0.95) : 1;
  LUNI.SH.value = L.shade ? 1 : 0;
  LUNI.PAT.value = L.pat === 'grid' ? 1 : L.pat === 'check' ? 2 : 0;
  LUNI.GS.value = Math.max(0.05, +L.gs || 1);
  const cp = modelCutPlanes();
  Object.values(VMAT).forEach((m) => {
    m.transparent = see;
    m.depthWrite = !see;
    m.clippingPlanes = cp;
  });
  G.aux.children.forEach((o) => {
    if (!o.userData.vedge) return;
    o.material.visible = !!L.edges || L.style === 'lines';
    o.material.opacity = L.style === 'solid' ? 0.55 : 1;
    o.material.transparent = true;
    if (L.style === 'lines') o.material.color.copy(TC['--ink']);
    else o.material.color.copy(TC['--edge']);
  });
}
