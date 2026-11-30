/* Rocket Launcher — 스토어 그래픽 생성 (canvas): 아이콘 512, 대표 그래픽 1024×500, 스크린샷 프레임 */
(function () {
  'use strict';
  const FONT = { ko: '"Pretendard Variable", "IBM Plex Sans", sans-serif', en: '"Pretendard Variable", "IBM Plex Sans", sans-serif', th: '"Pretendard Variable", "IBM Plex Sans Thai", "IBM Plex Sans", sans-serif', zh: '"Pretendard Variable", "IBM Plex Sans", "Noto Sans CJK SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif', hi: '"Pretendard Variable", "IBM Plex Sans", "Noto Sans Devanagari", "Nirmala UI", sans-serif' };
  const cache = new Map();
  function img(src) {
    if (!src) return Promise.resolve(null);
    if (cache.has(src)) return cache.get(src);
    const p = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
    cache.set(src, p); return p;
  }
  async function fontsReady(lang) {
    try { await Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 40px ${FONT[lang]}`, ({ th: 'ก', ko: '가', zh: '中', hi: 'क' }[lang] || 'A')))); } catch (e) { }
  }
  const hex = h => { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const toHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
  const lum = h => { const [r, g, b] = hex(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); const [hi, lo] = x > y ? [x, y] : [y, x]; return (hi + .05) / (lo + .05); };
  const onColor = h => lum(h) > .42 ? '#111316' : '#ffffff';
  const normHex = h => { try { const [r, g, b] = hex(h); if ([r, g, b].some(v => !Number.isFinite(v))) return null; return toHex([r, g, b]); } catch (e) { return null; } };

  /* 테마색 → 160도 3단 그라데이션 + 강조색. 청록 #0f7a70 이면 개디 프리셋과 같은 값.
     밝은 테마색은 흰 글자가 읽히도록(대비율 4.5:1) 어둡게 낮춘다. */
  const TEAL_PRESET = { base: '#0f7a70', light: '#0f7a70', mid: '#0c635c', dark: '#084a44', accent: '#a7f3e6', text: '#ffffff', angle: 160 };
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2; let h = 0, s = 0;
    if (max !== min) { const d = max - min; s = l > .5 ? d / (2 - max - min) : d / (max + min); if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)); else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h /= 6; }
    return { h: h * 360, s, l };
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
    const hue2rgb = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
    const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)].map(v => Math.round(v * 255));
  }
  function themePalette(brand) {
    const baseIn = normHex(brand) || '#2f6f5e';
    if (baseIn === '#0f7a70') return { ...TEAL_PRESET };
    let [r, g, b] = hex(baseIn); let { h, s, l } = rgbToHsl(r, g, b);
    /* 가장 밝은 단(위쪽 배경) 위에 흰 제목이 읽혀야 한다 */
    let guard = 0, light = baseIn;
    while (contrast('#ffffff', light) < 4.5 && l > .06 && guard++ < 80) { l -= .02; light = toHex(hslToRgb(h, s, l)); }
    const mid = mix(light, '#000000', .19), dark = mix(light, '#000000', .39);
    let accent = toHex(hslToRgb(h, Math.min(.85, Math.max(.35, s * .97)), .804));
    if (contrast(accent, light) < 2.2) accent = toHex(hslToRgb(h, Math.min(.8, s * .9), .9));
    const text = contrast('#ffffff', light) >= 4.5 ? '#ffffff' : '#111316';
    return { base: light, light, mid, dark, accent, text, angle: 160 };
  }

  async function avgColor(src) {
    const i = await img(src); if (!i) return '#2f6f5e';
    const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data; let r = 0, g = 0, b = 0, n = 0;
    for (let k = 0; k < d.length; k += 4) { if (d[k + 3] < 200) continue; const s = Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]); if (s < 30) continue; r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; }
    return n ? toHex([r / n, g / n, b / n]) : '#2f6f5e';
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function rr(x, X, Y, W, H, R) { R = Math.max(0, Math.min(R, W / 2, H / 2)); x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
  function wrap(x, text, maxW, maxLines, opts) {
    /* 단어 단위로 자른다. 띄어쓰기가 없는 태국어도 Intl.Segmenter 로 단어 경계를 찾는다 */
    const allowEllipsis = !(opts && opts.ellipsis === false);
    const words = (typeof Intl !== 'undefined' && Intl.Segmenter) ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)].map(s => s.segment) : /\s/.test(text) ? text.split(/(\s+)/) : [...text]; const lines = []; let cur = '';
    for (const w of words) { const t = cur + w; if (x.measureText(t).width > maxW && cur.trim()) { lines.push(cur.trim()); cur = w.trimStart(); } else cur = t; }
    if (cur.trim()) lines.push(cur.trim());
    if (lines.length > maxLines) {
      lines.length = maxLines;
      if (allowEllipsis) lines[maxLines - 1] = lines[maxLines - 1].replace(/.{2}$/, '…');
    }
    return lines;
  }
  function fitWrap(x, text, maxW, maxLines, startFs, fontOf, minFs) {
    let fs = startFs;
    const min = minFs || Math.max(12, Math.round(startFs * .72));
    while (fs >= min) {
      x.font = fontOf(fs);
      const lines = wrap(x, String(text || ''), maxW, 99, { ellipsis: false });
      if (lines.length <= maxLines && lines.every(l => x.measureText(l).width <= maxW + 0.5)) return { fs, lines };
      fs -= 1;
    }
    x.font = fontOf(min);
    return { fs: min, lines: wrap(x, String(text || ''), maxW, maxLines, { ellipsis: false }) };
  }
  function monogram(x, name, size, bg, fg) { x.fillStyle = bg; x.fillRect(0, 0, size, size); x.fillStyle = fg; x.font = `700 ${size * .48}px ${FONT.en}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((name || 'A').trim().charAt(0).toUpperCase(), size / 2, size * .53); }

  /* ---------- 24비트 PNG (알파 없음) — Play 휴대폰 스샷 규격 ---------- */
  const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function adler32(u8) { let a = 1, b = 0; for (let i = 0; i < u8.length; i++) { a = (a + u8[i]) % 65521; b = (b + a) % 65521; } return ((b << 16) | a) >>> 0; }
  function concatU8(parts) { let n = 0; for (const p of parts) n += p.length; const o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; }
  function be32(n) { return new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]); }
  function storedDeflate(data) {
    const parts = [new Uint8Array([0x78, 0x01])];
    let off = 0;
    while (off < data.length) {
      const n = Math.min(65535, data.length - off), last = off + n >= data.length ? 1 : 0;
      const block = new Uint8Array(5 + n);
      block[0] = last; block[1] = n & 255; block[2] = n >> 8; block[3] = (~n) & 255; block[4] = ((~n) >> 8) & 255;
      block.set(data.subarray(off, off + n), 5); parts.push(block); off += n;
    }
    const ad = adler32(data); parts.push(be32(ad)); return concatU8(parts);
  }
  function deflateBytes(data) {
    if (typeof globalThis.RL_deflate === 'function') {
      try { const out = globalThis.RL_deflate(data); return out instanceof Uint8Array ? out : new Uint8Array(out); } catch (e) { }
    }
    return storedDeflate(data);
  }
  function pngChunk(type, data) {
    const typ = Uint8Array.from(type, c => c.charCodeAt(0));
    const body = concatU8([typ, data]);
    return concatU8([be32(data.length), body, be32(crc32(body))]);
  }
  function encodePng24(imageData) {
    const W = imageData.width, H = imageData.height, src = imageData.data;
    const raw = new Uint8Array((W * 3 + 1) * H);
    for (let y = 0; y < H; y++) {
      const ro = y * (W * 3 + 1); raw[ro] = 0;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, o = ro + 1 + x * 3;
        raw[o] = src[i]; raw[o + 1] = src[i + 1]; raw[o + 2] = src[i + 2];
      }
    }
    const ihdr = concatU8([be32(W), be32(H), new Uint8Array([8, 2, 0, 0, 0])]);
    const z = deflateBytes(raw);
    return concatU8([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), pngChunk('IHDR', ihdr), pngChunk('IDAT', z), pngChunk('IEND', new Uint8Array(0))]);
  }
  function u8ToB64(u8) {
    if (typeof Buffer !== 'undefined') return Buffer.from(u8).toString('base64');
    let s = ''; const ch = 0x8000;
    for (let i = 0; i < u8.length; i += ch) s += String.fromCharCode.apply(null, u8.subarray(i, i + ch));
    return btoa(s);
  }
  function canvasPng24DataUrl(c) {
    const x = c.getContext('2d');
    const buf = encodePng24(x.getImageData(0, 0, c.width, c.height));
    return 'data:image/png;base64,' + u8ToB64(buf);
  }

  /* ---------- Play 휴대폰 스샷 규격 검사 (확인됨: support.google.com/googleplay/android-developer/answer/9866151, 2026-11-30) ---------- */
  const PLAY_SHOT = { minSide: 320, maxSide: 3840, maxRatio: 2.3, minCount: 2, maxCount: 8, maxBytes: 8 * 1024 * 1024, source: 'https://support.google.com/googleplay/android-developer/answer/9866151' };
  function toBytes(item) {
    if (!item) return null;
    if (item instanceof Uint8Array) return item;
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer && Buffer.isBuffer(item)) return new Uint8Array(item);
    if (item.bytes) return toBytes(item.bytes);
    const s = item.dataUrl || (typeof item === 'string' ? item : null);
    if (!s) return null;
    const m = String(s).match(/^data:[^;,]*;base64,(.*)$/);
    if (!m) return null;
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(m[1], 'base64'));
    const bin = atob(m[1]); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u;
  }
  function inspectStoreImage(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : bytes ? new Uint8Array(bytes) : null;
    if (!b || b.length < 8) return { format: null };
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
      let o = 8, width = 0, height = 0, bitDepth = 0, colorType = -1, trns = false;
      while (o + 8 <= b.length) {
        const len = (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0;
        const type = String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
        const d = b.subarray(o + 8, o + 8 + len);
        if (type === 'IHDR' && d.length >= 13) { width = (d[0] << 24 | d[1] << 16 | d[2] << 8 | d[3]) >>> 0; height = (d[4] << 24 | d[5] << 16 | d[6] << 8 | d[7]) >>> 0; bitDepth = d[8]; colorType = d[9]; }
        else if (type === 'tRNS') trns = true;
        else if (type === 'IEND') break;
        o += 12 + len; if (len > 0x7fffffff) break;
      }
      const hasAlpha = colorType === 4 || colorType === 6 || trns;
      return { format: 'png', width, height, bitDepth, colorType, hasAlpha, is24Bit: colorType === 2 && bitDepth === 8 && !trns, bytes: b.length };
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let o = 2, width = 0, height = 0, components = 0;
      while (o + 9 < b.length) {
        if (b[o] !== 0xff) { o++; continue; }
        const m = b[o + 1];
        if (m === 0xd9 || m === 0xda) break;
        if (m === 0x00 || m === 0xff) { o++; continue; }
        const len = (b[o + 2] << 8) | b[o + 3];
        if (m >= 0xc0 && m <= 0xc3 || m === 0xc5 || m === 0xc7 || m === 0xc9 || m === 0xcb || m === 0xcd || m === 0xcf) {
          components = b[o + 4]; height = (b[o + 5] << 8) | b[o + 6]; width = (b[o + 7] << 8) | b[o + 8]; break;
        }
        o += 2 + len; if (len < 2) break;
      }
      return { format: 'jpeg', width, height, hasAlpha: false, is24Bit: true, components, bytes: b.length };
    }
    return { format: null, bytes: b.length };
  }
  function playPhoneScreenshotIssues(items, opts) {
    opts = opts || {};
    const list = Array.isArray(items) ? items : [];
    const total = opts.total != null ? opts.total : list.length;
    const issues = [];
    const src = PLAY_SHOT.source;
    if (total > PLAY_SHOT.maxCount) issues.push({ code: 'count', severity: 'block', path: null, detail: `${total} phone screenshots were found; Google Play allows at most ${PLAY_SHOT.maxCount}.` });
    if (opts.checkMin !== false && total > 0 && total < PLAY_SHOT.minCount) issues.push({ code: 'min_count', severity: 'block', path: null, detail: `${total} phone screenshot${total === 1 ? ' was' : 's were'} found; Google Play requires between ${PLAY_SHOT.minCount} and ${PLAY_SHOT.maxCount}.` });
    list.forEach((it, i) => {
      const path = (it && (it.path || it.name)) || ('screenshot-' + (i + 1));
      const buf = toBytes(it);
      if (!buf) { issues.push({ code: 'unreadable', severity: 'block', path, detail: `${path}: the image could not be read.` }); return; }
      if (buf.length > PLAY_SHOT.maxBytes) issues.push({ code: 'size', severity: 'block', path, detail: `${path} is ${(buf.length / (1024 * 1024)).toFixed(1)} MB; each file must be at most 8 MB.` });
      const info = inspectStoreImage(buf);
      if (info.format !== 'png' && info.format !== 'jpeg') { issues.push({ code: 'format', severity: 'block', path, detail: `${path} is not PNG or JPEG.` }); return; }
      if (info.format === 'png' && !info.is24Bit) issues.push({ code: 'png24', severity: 'block', path, detail: `${path} is not a 24-bit PNG without alpha (Play rejects a transparent or paletted PNG).` });
      const w = info.width || 0, h = info.height || 0, short = Math.min(w, h), long = Math.max(w, h);
      if (!w || !h || short < PLAY_SHOT.minSide || long > PLAY_SHOT.maxSide) issues.push({ code: 'dimensions', severity: 'block', path, detail: `${path} is ${w}×${h} px; each side must be ${PLAY_SHOT.minSide}–${PLAY_SHOT.maxSide} px.` });
      else if (short && long / short > PLAY_SHOT.maxRatio + 1e-9) issues.push({ code: 'ratio', severity: 'block', path, detail: `${path} is ${w}×${h} px; the long side must be at most ${PLAY_SHOT.maxRatio}× the short side.` });
    });
    return { ok: issues.length === 0, issues, total, source: src };
  }

  /* 아이콘 3가지: 원본 / 브랜드 바탕 여백 / 밝은 바탕 여백 */
  async function icons(A, brand) {
    const src = A.icon && A.icon.dataUrl; const i = await img(src); const out = [];
    for (const style of ['original', 'brand', 'light']) {
      const [c, x] = canvas(512, 512);
      if (!i) { monogram(x, A.appName, 512, style === 'light' ? '#f4f3ee' : style === 'brand' ? brand : mix(brand, '#000000', .35), style === 'light' ? brand : onColor(brand)); }
      else if (style === 'original') { x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 512, 512); }
      else {
        const bg = style === 'brand' ? mix(brand, '#ffffff', .12) : '#f6f5f0'; x.fillStyle = bg; x.fillRect(0, 0, 512, 512);
        if (style === 'brand') { const g = x.createRadialGradient(150, 110, 20, 256, 256, 420); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }
        x.save(); x.shadowColor = 'rgba(0,0,0,.22)'; x.shadowBlur = 28; x.shadowOffsetY = 10; rr(x, 86, 86, 340, 340, 78); x.clip(); x.drawImage(i, 86, 86, 340, 340); x.restore();
      }
      out.push({ style, dataUrl: c.toDataURL('image/png') });
    }
    return out;
  }

  async function feature(A, lang, style, brand, iconUrl, name, tagline) {
    await fontsReady(lang);
    const [c, x] = canvas(1024, 500); const ic = await img(iconUrl); const shot = A.screenshots[0] ? await img(A.screenshots[0].dataUrl) : null;
    const dark = mix(brand, '#000000', .45), fg = onColor(brand);
    if (style === 'minimal') {
      x.fillStyle = '#f6f5f0'; x.fillRect(0, 0, 1024, 500); x.fillStyle = brand; x.fillRect(0, 440, 1024, 60);
      if (ic) { x.save(); rr(x, 80, 120, 150, 150, 34); x.clip(); x.drawImage(ic, 80, 120, 150, 150); x.restore(); }
      x.fillStyle = '#15171a'; x.font = `700 72px ${FONT[lang]}`; x.textBaseline = 'alphabetic'; x.fillText(name, 270, 210);
      x.fillStyle = '#4b4f57'; x.font = `500 34px ${FONT[lang]}`; wrap(x, tagline, 680, 2).forEach((l, k) => x.fillText(l, 272, 270 + k * 46));
    } else {
      const g = x.createLinearGradient(0, 0, 1024, 500); g.addColorStop(0, brand); g.addColorStop(1, dark); x.fillStyle = g; x.fillRect(0, 0, 1024, 500);
      x.globalAlpha = .1; x.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(880 - k * 40, 80 + k * 30, 240 - k * 30, 0, Math.PI * 2); x.fill(); } x.globalAlpha = 1;
      const textX = style === 'split' ? 290 : 70, tw = style === 'split' ? 660 : 520;
      if (style === 'split' && ic) { x.save(); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 30; x.shadowOffsetY = 12; rr(x, 80, 150, 180, 180, 40); x.clip(); x.drawImage(ic, 80, 150, 180, 180); x.restore(); }
      const lfg = lum(brand) > .42 ? '#111316' : '#ffffff';
      x.fillStyle = lfg; x.font = `700 ${style === 'split' ? 74 : 66}px ${FONT[lang]}`; x.fillText(name, textX, 225);
      x.globalAlpha = .9; x.font = `500 34px ${FONT[lang]}`; wrap(x, tagline, tw, 2).forEach((l, k) => x.fillText(l, textX + 2, 285 + k * 46)); x.globalAlpha = 1;
      if (style === 'shot') {
        x.save(); x.translate(800, 270); x.rotate(-0.12); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40; x.shadowOffsetY = 18;
        rr(x, -120, -250, 240, 520, 34); x.fillStyle = '#0d0f12'; x.fill(); x.shadowColor = 'transparent';
        rr(x, -110, -240, 220, 500, 26); x.clip();
        if (shot) x.drawImage(shot, -110, -240, 220, 220 * shot.height / shot.width); else { x.fillStyle = '#fff'; x.fillRect(-110, -240, 220, 500); }
        x.restore();
        if (ic) { x.save(); rr(x, 70, 340, 72, 72, 18); x.clip(); x.drawImage(ic, 70, 340, 72, 72); x.restore(); }
      }
      void fg;
    }
    return c.toDataURL('image/png');
  }

  /* ---------- 프리셋 배경·휴대폰 틀 ---------- */
  function cssLinearGradient(x, deg, W, H, stops) {
    const rad = deg * Math.PI / 180, dx = Math.sin(rad), dy = -Math.cos(rad);
    const len = Math.abs(W * dx) + Math.abs(H * dy), cx = W / 2, cy = H / 2;
    const g = x.createLinearGradient(cx - dx * len / 2, cy - dy * len / 2, cx + dx * len / 2, cy + dy * len / 2);
    stops.forEach(s => g.addColorStop(s[0], s[1])); return g;
  }
  function fillPresetBg(x, W, H, pal) {
    x.fillStyle = cssLinearGradient(x, pal.angle, W, H, [[0, pal.light], [.45, pal.mid], [1, pal.dark]]);
    x.fillRect(0, 0, W, H);
    /* 오른쪽 위 부드러운 원형 광 (시안 1320 기준 1100×800 at 85% 8%, 18% 불투명) */
    const s = W / 1320, cx = W * .85, cy = H * .08, rx = 1100 * s, ry = 800 * s;
    x.save(); x.translate(cx, cy); x.scale(rx, ry);
    const rg = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    const acc = pal.accent;
    const a18 = acc + '2e', a0 = acc + '00';
    rg.addColorStop(0, a18); rg.addColorStop(.7, a0); rg.addColorStop(1, a0);
    x.fillStyle = rg; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore();
  }
  function hexAlpha(color, a) {
    const [r, g, b] = hex(color); return `rgba(${r},${g},${b},${a})`;
  }
  function screenIsDark(im) {
    if (!im) return false;
    try {
      const [c, x] = canvas(24, 12); x.drawImage(im, 0, 0, 24, 12);
      const d = x.getImageData(0, 0, 24, 12).data; let L = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; L += lum(toHex([d[i], d[i + 1], d[i + 2]])); n++; }
      return n ? (L / n) < .42 : false;
    } catch (e) { return false; }
  }
  function drawStatusIcons(x, right, midY, em, color) {
    x.save(); x.fillStyle = color; x.strokeStyle = color; x.lineJoin = 'round'; x.lineCap = 'round';
    let r = right;
    /* battery */
    const bw = 6.6 * em, bh = 3.2 * em; r -= bw;
    x.lineWidth = Math.max(1, .3 * em);
    rr(x, r, midY - bh / 2, bw, bh, 1 * em); x.stroke();
    rr(x, r + .35 * em, midY - bh / 2 + .35 * em, bw - .9 * em, bh - .7 * em, .45 * em); x.fill();
    x.fillRect(r + bw, midY - .6 * em, .6 * em, 1.2 * em);
    r -= 1.1 * em + 3.4 * em;
    /* wifi */
    x.beginPath();
    const wx = r, wy = midY + 1.4 * em;
    x.arc(wx, wy, 3.4 * em, -Math.PI * .78, -Math.PI * .22); x.stroke();
    x.beginPath(); x.arc(wx, wy, 2.1 * em, -Math.PI * .75, -Math.PI * .25); x.stroke();
    x.beginPath(); x.arc(wx, wy - .2 * em, .55 * em, 0, Math.PI * 2); x.fill();
    r -= 1.1 * em + 4.2 * em;
    /* signal bars */
    for (let k = 0; k < 4; k++) {
      const h = (1.2 + k * 0.7) * em, bw2 = 1.0 * em;
      rr(x, r - (3 - k) * 1.55 * em, midY + 1.6 * em - h, bw2, h, .25 * em); x.fill();
    }
    x.restore();
  }
  function drawPhone(x, X, Y, W, screen, rot, darkSb) {
    const H = W * 2622 / 1206, em = W / 100;
    x.save();
    x.translate(X + W / 2, Y + H);
    x.rotate(rot || 0);
    x.translate(-W / 2, -H);
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 10 * em; x.shadowOffsetY = 5 * em;
    rr(x, 0, 0, W, H, 15.2 * em);
    const bg = x.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#4a4d52'); bg.addColorStop(.3, '#17181b'); bg.addColorStop(.6, '#2a2c30'); bg.addColorStop(1, '#0d0e10');
    x.fillStyle = bg; x.fill();
    x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
    const m = .55 * em;
    rr(x, m, m, W - 2 * m, H - 2 * m, 14.6 * em); x.fillStyle = '#050506'; x.fill();
    const pad = 1.6 * em, sx = m + pad, sy = m + pad, sw = W - 2 * (m + pad), sh = H - 2 * (m + pad);
    x.save(); rr(x, sx, sy, sw, sh, 13.2 * em); x.clip();
    if (screen) {
      x.imageSmoothingQuality = 'high';
      const sc = Math.max(sw / (screen.width || 1), sh / (screen.height || 1));
      const dw = (screen.width || sw) * sc, dh = (screen.height || sh) * sc;
      x.drawImage(screen, sx + (sw - dw) / 2, sy, dw, dh);
    } else {
      x.fillStyle = '#f4f3ee'; x.fillRect(sx, sy, sw, sh);
    }
    /* 상태 바 */
    const sbH = 13.4 * em, dk = darkSb !== undefined ? darkSb : screenIsDark(screen);
    const col = dk ? '#ffffff' : '#111111';
    x.fillStyle = col; x.font = `700 ${4.2 * em}px ${FONT.en}`; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText('14:22', 8.6 * em, 7.2 * em);
    drawStatusIcons(x, W - 7.4 * em, 7.2 * em, em, col);
    x.restore();
    /* 다이나믹 아일랜드 (화면 위) */
    rr(x, (W - 29.5 * em) / 2, 2.55 * em, 29.5 * em, 8.6 * em, 5 * em); x.fillStyle = '#000'; x.fill();
    x.restore();
    return H;
  }

  function normalizeSlides(captions, A, lang) {
    const list = Array.isArray(captions) ? captions : [];
    return list.map((c, i) => {
      if (c && typeof c === 'object' && (c.title || c.subtitle || c.badge !== undefined || c.showBrand)) {
        const title = Array.isArray(c.title) ? c.title : [{ text: String(c.title || ''), highlight: false }];
        return { badge: c.badge || null, showBrand: c.showBrand != null ? c.showBrand : i === 0, title, subtitle: c.subtitle || '', features: c.features || null };
      }
      const text = String(c || (A && A.appName) || '').replace(/\s*\(.*\)$/, '');
      return { badge: i === 0 ? null : null, showBrand: i === 0, title: [{ text, highlight: false }], subtitle: '', features: null };
    });
  }
  function setLetterSpacing(x, px) {
    try { if ('letterSpacing' in x) x.letterSpacing = (px || 0) + 'px'; } catch (e) { }
  }
  function layoutTitle(x, parts, maxW, fs, lang, maxLines) {
    const words = [];
    parts.forEach((p, pi) => {
      if (p.break && words.length) words.push({ text: '\n', highlight: false, hard: true });
      const raw = String(p.text || '');
      const prev = words.length && words[words.length - 1];
      if (prev && !prev.hard && !/\s$/.test(prev.text) && raw && !/^\s/.test(raw)) words.push({ text: ' ', highlight: false });
      const segs = (typeof Intl !== 'undefined' && Intl.Segmenter) ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(raw)].map(s => s.segment) : raw.split(/(\s+)/);
      segs.forEach(s => { if (s) words.push({ text: s, highlight: !!p.highlight }); });
    });
    x.font = `800 ${fs}px ${FONT[lang]}`;
    setLetterSpacing(x, fs * -0.045);
    const widthOf = arr => arr.reduce((w, t) => w + x.measureText(t.text).width, 0);
    const lines = []; let cur = [];
    words.forEach(w => {
      if (w.hard) { if (cur.length) lines.push(cur); cur = []; return; }
      const trial = cur.concat(w);
      if (cur.length && widthOf(trial) > maxW) { lines.push(cur); cur = [w]; if (/^\s+$/.test(w.text)) cur = []; }
      else cur = trial;
    });
    if (cur.length) lines.push(cur);
    const fits = lines.length <= maxLines && lines.every(line => widthOf(line) <= maxW + 0.5);
    setLetterSpacing(x, 0);
    return { lines, fits, widthOf };
  }
  function paintTitle(x, parts, X, Y, maxW, fs, lang, pal, maxLines) {
    /* 제목은 잘라 말줄임하지 않는다. 안 맞으면 글자만 줄인다. */
    let usedFs = fs, laid = layoutTitle(x, parts, maxW, usedFs, lang, maxLines);
    const min = Math.max(22, Math.round(fs * .72));
    while (!laid.fits && usedFs > min) { usedFs -= 1; laid = layoutTitle(x, parts, maxW, usedFs, lang, maxLines); }
    x.font = `800 ${usedFs}px ${FONT[lang]}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    setLetterSpacing(x, usedFs * -0.045);
    const lh = usedFs * 1.13;
    laid.lines.forEach((line, i) => {
      let xx = X;
      line.forEach(t => {
        x.fillStyle = t.highlight ? pal.accent : pal.text;
        x.fillText(t.text, xx, Y + i * lh + usedFs);
        xx += x.measureText(t.text).width;
      });
    });
    setLetterSpacing(x, 0);
    return laid.lines.length * lh + usedFs * 0.05;
  }
  function paintWrapped(x, text, X, Y, maxW, fs, lang, color, maxLines, weight) {
    const fontOf = size => `${weight || 500} ${size}px ${FONT[lang]}`;
    const fit = fitWrap(x, text, maxW, maxLines, fs, fontOf, Math.max(16, Math.round(fs * .72)));
    x.fillStyle = color; x.font = fontOf(fit.fs); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    setLetterSpacing(x, fit.fs * -0.025);
    const lh = fit.fs * 1.38;
    fit.lines.forEach((l, i) => x.fillText(l, X, Y + i * lh + fit.fs));
    setLetterSpacing(x, 0);
    return fit.lines.length * lh;
  }
  function drawBadge(x, label, X, Y, lang, pal, fs) {
    if (!label) return 0;
    let used = fs;
    x.font = `700 ${used}px ${FONT[lang]}`;
    const maxW = 1080; /* badge is a short 1–3 word label; shrink rather than ellipsize */
    while (used > 18 && x.measureText(label).width > maxW * 0.7) { used -= 1; x.font = `700 ${used}px ${FONT[lang]}`; }
    const padX = used * .7, padY = used * .32, w = x.measureText(label).width + padX * 2 + used * 0.2, h = used + padY * 2;
    rr(x, X, Y, w, h, h / 2);
    x.fillStyle = 'rgba(255,255,255,.10)'; x.fill();
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = Math.max(1, used * .05); x.stroke();
    x.fillStyle = pal.accent; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(label, X + padX, Y + h / 2 + used * .04);
    return h;
  }

  /* 스크린샷 프레임: 위쪽 문구 + 다이나믹 아일랜드 아이폰 틀. Play는 1080×1920 24비트 PNG. */
  async function shots(A, lang, brand, captions, size) {
    await fontsReady(lang);
    const play = size !== 'ios';
    const W = play ? 1080 : 1320, H = play ? 1920 : 2868;
    const pal = themePalette(brand);
    const S = W / 1320;
    const screens = A && A.screenshots && A.screenshots.length ? A.screenshots : [null, null, null];
    const slides = normalizeSlides(captions && captions.length ? captions : (A && A.appName ? [A.appName] : ['']), A, lang);
    /* 슬라이드 수만큼만 그린다. 화면이 더 많아도 같은 제목을 반복하지 않는다. */
    const n = Math.min(8, Math.max(slides.length, 1));
    const out = [];
    const imgs = [];
    for (let i = 0; i < Math.max(n, screens.length, 2); i++) imgs.push(screens[i] && screens[i].dataUrl ? await img(screens[i].dataUrl) : null);
    const enoughTwin = imgs.filter(Boolean).length >= 2 || screens.length >= 2;
    const name = (A && (A.names && (A.names[lang] || A.names.en) || A.appName)) || '';
    const iconIm = A && A.icon && A.icon.dataUrl ? await img(A.icon.dataUrl) : null;
    const phW = (kind, intro) => {
      if (!play) return intro ? 690 : kind === 'one' ? 900 : 790;
      return intro ? Math.round(690 * S) : kind === 'one' ? Math.round(900 * 0.84 * S) : Math.round(790 * 0.84 * S);
    };

    for (let k = 0; k < n; k++) {
      const [c, x] = canvas(W, H);
      fillPresetBg(x, W, H, pal);
      const slide = slides[k] || slides[0] || { title: [{ text: name, highlight: false }], subtitle: '', showBrand: k === 0 };
      const intro = k === 0 && slide.showBrand !== false;
      const lastTwo = k >= n - 2 && n >= 3;
      const twin = enoughTwin && (k === 0 || lastTwo);
      const padX = 96 * S, topY = (play ? 90 : 150) * S;
      let y = topY;

      if (intro) {
        const iz = 128 * S, gap = 28 * S;
        if (iconIm) {
          x.save(); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 16 * S; x.shadowOffsetY = 8 * S;
          rr(x, padX, y, iz, iz, 30 * S); x.clip(); x.drawImage(iconIm, padX, y, iz, iz); x.restore();
        } else {
          rr(x, padX, y, iz, iz, 30 * S); x.fillStyle = pal.mid; x.fill();
        }
        x.fillStyle = pal.text; x.font = `800 ${64 * S}px ${FONT[lang]}`; x.textAlign = 'left'; x.textBaseline = 'middle';
        setLetterSpacing(x, 64 * S * -0.02);
        x.fillText(name, padX + iz + gap, y + iz / 2);
        setLetterSpacing(x, 0);
        y += iz + (play ? 44 : 70) * S;
      } else if (slide.badge) {
        y += drawBadge(x, slide.badge, padX, y, lang, pal, 44 * S);
        y += (play ? 34 : 44) * S;
      }

      const titleFs = intro ? (play ? 134 : 146) * S : (play ? 116 : 132) * S;
      y += paintTitle(x, slide.title, padX, y, W - padX * 2, titleFs, lang, pal, 2);
      y += (play ? (intro ? 28 : 24) : (intro ? 40 : 34)) * S * 0.85;

      if (slide.subtitle) {
        const subFs = intro ? (play ? 52 : 56) * S : (play ? 46 : 52) * S;
        y += paintWrapped(x, slide.subtitle, padX, y, W - padX * 2, subFs, lang, hexAlpha(pal.text, .88), 2, 500);
      }

      if (intro && slide.features && slide.features.length) {
        y += (play ? 48 : 80) * S;
        const ic = (play ? 100 : 120) * S, tFs0 = (play ? 52 : 56) * S, sFs0 = (play ? 36 : 38) * S;
        slide.features.slice(0, 3).forEach(f => {
          const title = typeof f === 'string' ? f : (f.title || f.text || '');
          const sub = typeof f === 'string' ? '' : (f.sub || f.subtitle || '');
          rr(x, padX, y, ic, ic, (play ? 30 : 36) * S);
          x.fillStyle = 'rgba(255,255,255,.16)'; x.fill();
          x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 2 * S; x.stroke();
          /* 간단한 점 아이콘 — 순위를 나타내는 별은 쓰지 않는다 */
          x.fillStyle = pal.text; x.beginPath(); x.arc(padX + ic / 2, y + ic / 2, ic * .14, 0, Math.PI * 2); x.fill();
          const tx = padX + ic + 36 * S, tw = W - tx - padX;
          const fontT = size => `800 ${size}px ${FONT[lang]}`;
          const tFit = fitWrap(x, title, tw, 2, tFs0, fontT, Math.max(22, Math.round(tFs0 * .78)));
          tFit.lines.forEach((l, i) => { x.fillStyle = pal.text; x.font = fontT(tFit.fs); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(l, tx, y + tFit.fs + i * tFit.fs * 1.15); });
          let fh = tFit.lines.length * tFit.fs * 1.15;
          if (sub) {
            const fontS = size => `500 ${size}px ${FONT[lang]}`;
            const sFit = fitWrap(x, sub, tw, 2, sFs0, fontS, Math.max(18, Math.round(sFs0 * .78)));
            sFit.lines.forEach((l, i) => { x.fillStyle = hexAlpha(pal.text, .82); x.font = fontS(sFit.fs); x.fillText(l, tx, y + fh + sFit.fs * 1.15 + i * sFit.fs * 1.3); });
            fh += sFit.lines.length * sFit.fs * 1.3 + 6 * S;
          }
          y += Math.max(ic, fh) + (play ? 22 : 34) * S;
        });
      }

      /* 소개 장은 개디처럼 문구를 다 그린 뒤에 휴대폰을 두어, 기능 문구를 가리지 않게 한다 */
      const minStage = intro ? H * 0.56 : (play ? H * 0.36 : H * 0.34);
      const stageTop = Math.max(y + (play ? 20 : 40) * S, intro ? minStage : y + (play ? 50 : 70) * S * 0.4);
      if (twin) {
        const pw = phW('twin', intro);
        /* q2 (오른쪽, +4도) 먼저, q1 (왼쪽, -4도) 위 */
        const back = imgs[(k + 1) % imgs.length] || imgs.find(Boolean) || null;
        const front = imgs[k] || imgs[0] || null;
        const q2x = W - (intro ? 100 : 80) * S - pw;
        const q2y = stageTop + (intro ? -20 : 10) * S;
        const q1x = (intro ? 110 : 90) * S;
        const q1y = stageTop + (intro ? 50 : 70) * S;
        drawPhone(x, q2x, q2y, pw, back && back !== front ? back : (imgs[(k + imgs.length - 1) % imgs.length] || back), 4 * Math.PI / 180, screenIsDark(back));
        drawPhone(x, q1x, q1y, pw, front, -4 * Math.PI / 180, screenIsDark(front));
      } else {
        const pw = phW('one', false);
        const px = (W - pw) / 2;
        const py = stageTop + (play ? 50 : 70) * S * 0.5;
        const sc = imgs[k] || imgs[0] || null;
        drawPhone(x, px, py, pw, sc, 0, screenIsDark(sc));
      }
      out.push(canvasPng24DataUrl(c));
    }
    return out;
  }
  window.RLGfx = { icons, feature, shots, avgColor, mix, onColor, lum, contrast, themePalette, inspectStoreImage, playPhoneScreenshotIssues, encodePng24, canvasPng24DataUrl, PLAY_SHOT, img, wrap, fitWrap, paintTitle, layoutTitle };
})();
