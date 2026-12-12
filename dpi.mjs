// 포스터 인쇄 전 DPI/크롭 계산 (순수 함수, DOM 없음)
export const PRESETS = [
  { label: '8×10', w: 8, h: 10 },
  { label: '12×18', w: 12, h: 18 },
  { label: '18×24', w: 18, h: 24 },
  { label: '24×36', w: 24, h: 36 },
];
export const THRESHOLDS = { ready: 300, acceptable: 150 };

export function grade(ppi) {
  if (!(ppi >= 0)) return 'Low';
  if (ppi >= THRESHOLDS.ready) return 'Print Ready';
  if (ppi >= THRESHOLDS.acceptable) return 'Acceptable';
  return 'Low';
}

// 인쇄 방향을 이미지에 맞춘다. mode: 'auto' | 'portrait' | 'landscape' | 'asis'
export function orient(pw, ph, imgW, imgH, mode = 'auto') {
  const short = Math.min(pw, ph), long = Math.max(pw, ph);
  if (mode === 'asis') return { w: pw, h: ph };
  const wantLandscape = mode === 'landscape' || (mode === 'auto' && imgW > imgH);
  return wantLandscape ? { w: long, h: short } : { w: short, h: long };
}

function assertPos(n, name) {
  if (!Number.isFinite(n) || n <= 0) throw new RangeError(`${name} must be a positive number`);
}

// 용지를 가득 채우는(cover) 중앙 크롭. 잘림 비율은 원본 면적 대비.
export function fitCover(imgW, imgH, pw, ph) {
  assertPos(imgW, 'imgW'); assertPos(imgH, 'imgH'); assertPos(pw, 'printW'); assertPos(ph, 'printH');
  const target = pw / ph;
  const ratio = imgW / imgH;
  let srcW = imgW, srcH = imgH;
  if (ratio > target) srcW = imgH * target; else srcH = imgW / target;
  const srcX = (imgW - srcW) / 2, srcY = (imgH - srcH) / 2;
  const ppi = srcW / pw;
  const cropRatio = 1 - (srcW * srcH) / (imgW * imgH);
  return { srcX, srcY, srcW, srcH, ppi, cropRatio: Math.max(0, cropRatio) };
}

export function analyze(imgW, imgH, sizes, mode = 'auto') {
  return sizes.map((s) => {
    const o = orient(s.w, s.h, imgW, imgH, mode);
    const f = fitCover(imgW, imgH, o.w, o.h);
    return { label: s.label ?? `${s.w}×${s.h}`, w: o.w, h: o.h, ...f, grade: grade(f.ppi) };
  });
}

export function parseCustom(wStr, hStr) {
  const w = Number(wStr), h = Number(hStr);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0 || w > 200 || h > 200) return null;
  return { label: `${w}×${h} (custom)`, w, h };
}

export function toCsv(fileName, imgW, imgH, rows) {
  const esc = (v) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ['file', 'image_px', 'print_size_in', 'effective_ppi', 'grade', 'cropped_percent'];
  const lines = rows.map((r) => [fileName, `${imgW}x${imgH}`, `${r.w}x${r.h}`, r.ppi.toFixed(1), r.grade, (r.cropRatio * 100).toFixed(1)].map(esc).join(','));
  return [head.join(','), ...lines].join('\n') + '\n';
}
