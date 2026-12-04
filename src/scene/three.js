// The three.js renderer, scene, cameras and orbit controls.
import { camera, setCamera } from '../state/live.js';
import { $ } from '../ui/dom.js';
import { dirty } from '../ui/loop.js';
export let view, labelsEl, renderer, scene, PCAM, OCAM, controls, dl, G;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initThree() {
  /* ============================== THREE SETUP ============================== */
  view = $('#view');
  labelsEl = $('#labels');
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.localClippingEnabled = true;
  view.prepend(renderer.domElement);
  scene = new THREE.Scene();
  PCAM = new THREE.PerspectiveCamera(50, 1, 0.05, 2000);
  /* Top uses a true plan camera (orthographic): one scale everywhere, like a drafted floor plan. userData.vh = view height in metres */
  OCAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 4000);
  OCAM.userData.vh = 20;
  setCamera(PCAM);
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.9));
  dl = new THREE.DirectionalLight(0xffffff, 0.5);
  dl.position.set(5, 10, 7);
  scene.add(dl);
  G = {
    surf: new THREE.Group(),
    objs: new THREE.Group(),
    beams: new THREE.Group(),
    aux: new THREE.Group(),
    outl: new THREE.Group(),
    guides: new THREE.Group(),
  };
  Object.values(G).forEach((g) => scene.add(g));
  readTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    readTheme();
    dirty.objs = dirty.color = dirty.surf = true;
  });
  new MutationObserver(() => {
    readTheme();
    dirty.objs = dirty.color = dirty.surf = true;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(resize).observe(view);
}
export function fitCam(c, aspect) {
  if (c.isOrthographicCamera) {
    const h = c.userData.vh / 2;
    c.left = -h * aspect;
    c.right = h * aspect;
    c.top = h;
    c.bottom = -h;
  } else c.aspect = aspect;
  c.updateProjectionMatrix();
}
export const viewAspect = () => {
  const r = view.getBoundingClientRect();
  return r.width / Math.max(1, r.height);
};
export function cssVar(n) {
  return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
}
export let TC = {};
export function readTheme() {
  [
    '--scene',
    '--scene-grid',
    '--wall-base',
    '--screen-base',
    '--riser-base',
    '--prop',
    '--person',
    '--edge',
    '--accent',
    '--ink',
    '--ax-x',
    '--ax-y',
    '--ax-z',
  ].forEach((k) => (TC[k] = new THREE.Color(cssVar(k))));
  scene.background = TC['--scene'];
}
export function resize() {
  const r = view.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  const a = r.width / Math.max(1, r.height);
  fitCam(PCAM, a);
  fitCam(OCAM, a);
}
