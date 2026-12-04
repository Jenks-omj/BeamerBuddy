// Everything kept in the browser between visits: the plan, My equipment, the open tab, whether the
// Start here wizard was seen, and imported model files. The keys are unchanged so old saved plans still load.
import * as lib from '../core/catalog/library.js';
import { S, LIB, setLIB } from './live.js';
import { baseState } from './plan.js';

/* imported model files, kept on this device (IndexedDB "throwline", store "files") */
function idb() {
  return new Promise((res, rej) => {
    try {
      const r = indexedDB.open('throwline', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    } catch (e) {
      rej(e);
    }
  });
}
export async function idbPut(v, key = 'model') {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction('files', 'readwrite');
    t.objectStore('files').put(v, key);
    t.oncomplete = () => res();
    t.onerror = () => rej(t.error);
  });
}
export async function idbGet(key = 'model') {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction('files', 'readonly');
    const r = t.objectStore('files').get(key);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function idbDel(key) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction('files', 'readwrite');
    t.objectStore('files').delete(key);
    t.oncomplete = () => res();
    t.onerror = () => rej(t.error);
  });
}

/* the plan, saved 400 ms after the last change */
let saveT = null;
export function save() {
  S.lib = LIB;
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try {
      localStorage.setItem('throwline:plan', JSON.stringify(S));
    } catch (e) {}
  }, 400);
}
export function load() {
  try {
    const j = localStorage.getItem('throwline:plan');
    if (j) {
      const o = JSON.parse(j);
      if (o && o.projectors) {
        return Object.assign(baseState(), o);
      }
    }
  } catch (e) {}
  return null;
}

/* My equipment */
export function loadLib() {
  try {
    const j = localStorage.getItem('throwline:lib');
    if (j) {
      setLIB(lib.parseLib(j));
    }
  } catch (e) {}
}
export function saveLib() {
  try {
    localStorage.setItem('throwline:lib', JSON.stringify(LIB));
  } catch (e) {}
}
export function mergeLib(o) {
  if (!o) return 0;
  const n = lib.mergeLib(LIB, o);
  saveLib();
  return n;
}

/* the open tab and the Start here wizard */
export function loadTab() {
  try {
    return localStorage.getItem('throwline:tab');
  } catch (e) {
    return null;
  }
}
export function saveTab(t) {
  try {
    localStorage.setItem('throwline:tab', t);
  } catch (e) {}
}
export function wizardSeen() {
  try {
    return localStorage.getItem('throwline:wizardSeen') === '1';
  } catch (e) {
    return false;
  }
}
export function markWizardSeen() {
  try {
    localStorage.setItem('throwline:wizardSeen', '1');
  } catch (e) {}
}
