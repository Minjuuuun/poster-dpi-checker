import { PRESETS, analyze, parseCustom, toCsv } from './dpi.mjs';

const $ = (id) => document.getElementById(id);
const state = { name: '', w: 0, h: 0, bmp: null, sizes: [...PRESETS] };

function msg(t) { $('msg').textContent = t; }

async function load(file) {
  msg('');
  if (!file || !/^image\/(jpeg|png)$/.test(file.type)) { msg('Please choose a JPG or PNG file.'); return; }
  try {
    const bmp = await createImageBitmap(file);
    Object.assign(state, { name: file.name, w: bmp.width, h: bmp.height, bmp });
    $('result').hidden = false;
    render();
  } catch { msg('Could not read that image.'); }
}

function render() {
  const rows = analyze(state.w, state.h, state.sizes, $('orient').value);
  state.rows = rows;
  $('info').textContent = `${state.name} — ${state.w} × ${state.h} px`;
  const tb = $('rows'); tb.replaceChildren();
  for (const r of rows) {
    const tr = document.createElement('tr');
    const cv = document.createElement('canvas');
    const scale = 96 / Math.max(r.w, r.h);
    cv.width = Math.round(r.w * scale); cv.height = Math.round(r.h * scale);
    const ctx = cv.getContext('2d');
    ctx.drawImage(state.bmp, r.srcX, r.srcY, r.srcW, r.srcH, 0, 0, cv.width, cv.height);
    const cells = [null, `${r.label} → ${r.w}×${r.h}`, r.ppi.toFixed(0), r.grade, `${(r.cropRatio * 100).toFixed(1)}%`];
    cells.forEach((v, i) => {
      const td = document.createElement('td');
      if (i === 0) td.append(cv);
      else if (i === 3) { td.textContent = v; td.className = 'g ' + (v === 'Print Ready' ? 'g-ready' : v === 'Acceptable' ? 'g-acc' : 'g-low'); }
      else td.textContent = v;
      tr.append(td);
    });
    tb.append(tr);
  }
}

$('file').addEventListener('change', (e) => load(e.target.files[0]));
const drop = $('drop');
drop.addEventListener('click', (e) => { if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'LABEL') $('file').click(); });
drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file').click(); } });
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); });
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); });
drop.addEventListener('drop', (e) => load(e.dataTransfer.files[0]));
$('orient').addEventListener('change', () => state.bmp && render());
$('add').addEventListener('click', () => {
  const c = parseCustom($('cw').value, $('ch').value);
  if (!c) { msg('Enter custom width and height in inches (1–200).'); return; }
  msg(''); state.sizes.push(c); if (state.bmp) render();
});
$('csv').addEventListener('click', () => {
  if (!state.rows) return;
  const blob = new Blob([toCsv(state.name, state.w, state.h, state.rows)], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'poster-dpi-check.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
