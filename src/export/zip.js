// A minimal uncompressed .zip writer, so the .dae travels with its texture folder.

export let CRC;
/* runs where this section ran before, in start-up order (called from main.js) */
export function initZip() {
  /* minimal uncompressed .zip so the .dae travels with its texture folder */
  CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
}
export function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function makeZip(files) {
  const enc = new TextEncoder(),
    parts = [],
    cd = [];
  let off = 0;
  const d = new Date();
  const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  files.forEach(({ name, data }) => {
    const nm = enc.encode(name),
      crc = crc32(data),
      h = new DataView(new ArrayBuffer(30));
    [
      [0, 0x04034b50, 4],
      [4, 20, 2],
      [6, 0x0800, 2],
      [8, 0, 2],
      [10, tm, 2],
      [12, dt, 2],
      [14, crc, 4],
      [18, data.length, 4],
      [22, data.length, 4],
      [26, nm.length, 2],
      [28, 0, 2],
    ].forEach(([o, val, n]) => (n === 4 ? h.setUint32(o, val, true) : h.setUint16(o, val, true)));
    parts.push(new Uint8Array(h.buffer), nm, data);
    const c = new DataView(new ArrayBuffer(46));
    [
      [0, 0x02014b50, 4],
      [4, 20, 2],
      [6, 20, 2],
      [8, 0x0800, 2],
      [10, 0, 2],
      [12, tm, 2],
      [14, dt, 2],
      [16, crc, 4],
      [20, data.length, 4],
      [24, data.length, 4],
      [28, nm.length, 2],
      [30, 0, 2],
      [32, 0, 2],
      [34, 0, 2],
      [36, 0, 2],
      [38, 0, 4],
      [42, off, 4],
    ].forEach(([o, val, n]) => (n === 4 ? c.setUint32(o, val, true) : c.setUint16(o, val, true)));
    cd.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + data.length;
  });
  const cdLen = cd.reduce((a, b) => a + b.length, 0),
    e = new DataView(new ArrayBuffer(22));
  [
    [0, 0x06054b50, 4],
    [4, 0, 2],
    [6, 0, 2],
    [8, files.length, 2],
    [10, files.length, 2],
    [12, cdLen, 4],
    [16, off, 4],
    [20, 0, 2],
  ].forEach(([o, val, n]) => (n === 4 ? e.setUint32(o, val, true) : e.setUint16(o, val, true)));
  return new Blob([...parts, ...cd, new Uint8Array(e.buffer)], { type: 'application/zip' });
}
export function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
}
