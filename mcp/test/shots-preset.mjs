/* Store-screenshot preset (shots-preset): theme palette, contrast fallback,
   Play phone-screenshot rules (official 2.3× ratio, 24-bit PNG), and 1080×1920 output.
   Run: node test/shots-preset.mjs */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import zlib from 'node:zlib';

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocketlauncher-shots-'));
process.env.ROCKETLAUNCHER_HOME = HOME;
process.env.ROCKETLAUNCHER_LESSONS_API = 'http://127.0.0.1:9/api/lessons';
process.env.ROCKETLAUNCHER_VERIFY_URLS = '0';
process.env.ROCKETLAUNCHER_TODAY = '2026-11-30';

const { Gfx, Gen, hasGraphics } = await import('../lib/runtime.mjs');
const E = await import('../lib/engine.mjs');

let pass = 0, failN = 0;
const check = (c, name, extra) => { if (c) { pass++; console.log('  ✓', name); } else { failN++; console.log('  ✗', name, extra !== undefined ? JSON.stringify(extra).slice(0, 800) : ''); } };

function imageData(w, h, rgb, alpha) {
  const data = new Uint8ClampedArray(w * h * 4);
  const [r, g, b] = rgb || [16, 122, 112];
  const a = alpha == null ? 255 : alpha;
  for (let i = 0; i < w * h; i++) { data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b; data[i * 4 + 3] = a; }
  return { width: w, height: h, data };
}
function png24(w, h, rgb) { return Gfx.encodePng24(imageData(w, h, rgb, 255)); }
function pngRgba(w, h) {
  /* color type 6 PNG with opaque pixels — still has an alpha channel */
  const raw = new Uint8Array((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const o = y * (w * 4 + 1) + 1 + x * 4;
      raw[o] = 20; raw[o + 1] = 80; raw[o + 2] = 70; raw[o + 3] = 255;
    }
  }
  const z = zlib.deflateSync(raw);
  const be32 = n => Buffer.from([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const typ = Buffer.from(type);
    const body = Buffer.concat([typ, data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([be32(data.length), body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', z), chunk('IEND', Buffer.alloc(0))]);
}
function dataUrl(buf, mime = 'image/png') { return 'data:' + mime + ';base64,' + Buffer.from(buf).toString('base64'); }

console.log('\n[shots-preset] themePalette');
const teal = Gfx.themePalette('#0f7a70');
check(teal.light === '#0f7a70' && teal.mid === '#0c635c' && teal.dark === '#084a44' && teal.accent === '#a7f3e6', 'teal theme matches the Gaddy preset stops and accent', teal);
check(teal.angle === 160 && teal.text === '#ffffff', 'teal gradient is 160deg with white text', teal);
check(Gfx.contrast('#ffffff', teal.light) >= 4.5, 'white text on teal light stop is ≥ 4.5:1', Gfx.contrast('#ffffff', teal.light));

const light = Gfx.themePalette('#f5d0a9');
check(light.light && Gfx.contrast('#ffffff', light.light) >= 4.5, 'a light peach theme is darkened so white text stays readable', { light: light.light, contrast: Gfx.contrast('#ffffff', light.light) });
check(light.light !== '#f5d0a9', 'the light stop is not the original pale color', light);

const pale = Gfx.themePalette('#ffffff');
check(Gfx.contrast('#ffffff', pale.light) >= 4.5, 'white as theme color is darkened for contrast', pale);

const purple = Gfx.themePalette('#7c3aed');
check(purple.light && purple.mid && purple.dark && purple.accent && purple.angle === 160, 'purple theme returns a 3-stop 160deg palette and accent', purple);
check(purple.light !== purple.mid && purple.mid !== purple.dark, 'purple stops are distinct', purple);
check(Gfx.contrast('#ffffff', purple.light) >= 4.5, 'white text on the purple light stop is ≥ 4.5:1', Gfx.contrast('#ffffff', purple.light));
check(Gfx.themePalette(null).light && Gfx.themePalette('nope').light, 'missing or invalid theme color falls back instead of throwing');

console.log('\n[shots-preset] Play phone screenshot rules');
check(Gfx.PLAY_SHOT.maxRatio === 2.3 && Gfx.PLAY_SHOT.minSide === 320 && Gfx.PLAY_SHOT.maxSide === 3840 && Gfx.PLAY_SHOT.maxCount === 8, 'official limits: 320–3840, ratio 2.3, max 8', Gfx.PLAY_SHOT);
check(/9866151/.test(Gfx.PLAY_SHOT.source), 'source is the Play preview-assets help page');

const ok1080 = png24(1080, 1920, [15, 122, 112]);
const infoOk = Gfx.inspectStoreImage(ok1080);
check(infoOk.format === 'png' && infoOk.is24Bit && !infoOk.hasAlpha && infoOk.width === 1080 && infoOk.height === 1920, 'encoded 1080×1920 is 24-bit PNG with no alpha', infoOk);

const a = Gfx.playPhoneScreenshotIssues([{ path: 'a.png', bytes: ok1080 }, { path: 'b.png', bytes: png24(1080, 1920, [80, 20, 120]) }]);
check(a.ok && a.issues.length === 0, 'two valid 1080×1920 PNGs pass');

const ios = png24(1320, 2868, [15, 122, 112]); /* ratio ≈ 2.173, over 2× but under official 2.3× */
const iosR = Gfx.playPhoneScreenshotIssues([{ path: 'ios.png', bytes: ios }, { path: 'b.png', bytes: ok1080 }]);
check(iosR.ok, '1320×2868 (ratio 2.17) passes the official 2.3× cap', iosR);

const tall = png24(1000, 2500, [10, 10, 10]); /* 2.5× */
const tallR = Gfx.playPhoneScreenshotIssues([{ path: 'tall.png', bytes: tall }, { path: 'b.png', bytes: ok1080 }]);
check(!tallR.ok && tallR.issues.some(i => i.code === 'ratio' && i.severity === 'block'), '1000×2500 (2.5×) is a block', tallR);

const small = png24(200, 200, [0, 0, 0]);
const smallR = Gfx.playPhoneScreenshotIssues([{ path: 's.png', bytes: small }, { path: 'b.png', bytes: ok1080 }]);
check(!smallR.ok && smallR.issues.some(i => i.code === 'dimensions'), '200×200 is below 320 px and is a block', smallR);

const rgba = pngRgba(1080, 1920);
const rgbaInfo = Gfx.inspectStoreImage(rgba);
check(rgbaInfo.format === 'png' && rgbaInfo.hasAlpha && !rgbaInfo.is24Bit, 'RGBA PNG is detected as having an alpha channel', rgbaInfo);
const rgbaR = Gfx.playPhoneScreenshotIssues([{ path: 'a.png', bytes: rgba }, { path: 'b.png', bytes: ok1080 }]);
check(!rgbaR.ok && rgbaR.issues.some(i => i.code === 'png24' && i.severity === 'block'), '24-bit-looking RGBA PNG is a block (no alpha allowed)', rgbaR);

const nine = Array.from({ length: 9 }, (_, i) => ({ path: i + '.png', bytes: ok1080 }));
const nineR = Gfx.playPhoneScreenshotIssues(nine, { total: 9 });
check(!nineR.ok && nineR.issues.some(i => i.code === 'count'), '9 phone screenshots exceed the max of 8 and are a block', nineR);

const oneR = Gfx.playPhoneScreenshotIssues([{ path: 'only.png', bytes: ok1080 }], { checkMin: true });
check(!oneR.ok && oneR.issues.some(i => i.code === 'min_count'), 'a single phone screenshot is a block (Play requires 2–8)', oneR);

const gifR = Gfx.playPhoneScreenshotIssues([{ path: 'a.gif', bytes: Buffer.from('GIF89a....') }, { path: 'b.png', bytes: ok1080 }]);
check(!gifR.ok && gifR.issues.some(i => i.code === 'format'), 'a non-PNG/JPEG file is a block', gifR);

if (hasGraphics) {
  const { createCanvas } = await import('@napi-rs/canvas');
  const jc = createCanvas(1080, 1920); const jx = jc.getContext('2d'); jx.fillStyle = '#0f7a70'; jx.fillRect(0, 0, 1080, 1920);
  const jpg = jc.toBuffer('image/jpeg');
  const jInfo = Gfx.inspectStoreImage(jpg);
  check(jInfo.format === 'jpeg' && jInfo.width === 1080 && jInfo.height === 1920 && !jInfo.hasAlpha, 'JPEG 1080×1920 is accepted', jInfo);
  const jR = Gfx.playPhoneScreenshotIssues([{ path: 'a.jpg', bytes: jpg }, { path: 'b.png', bytes: ok1080 }]);
  check(jR.ok, 'a JPEG + a 24-bit PNG pair passes', jR);
} else {
  console.log('  · skipped JPEG encode (no canvas)');
}

console.log('\n[shots-preset] captions stay factual');
check(typeof Gen.captionClean === 'function' && Gen.captionClean('Best app #1 with 4.9 stars') === '' && Gen.captionClean('Award-winning tracker') === '', 'ranking / award / star-rating captions are dropped');
check(Gen.captionClean('광고로 수익') === '' && Gen.captionClean('Contains ads') === '', 'ad mentions are dropped');
check(!!Gen.captionClean('Snap a receipt and the amount is read on your device'), 'an ordinary feature sentence is kept');

const dummyA = {
  appName: 'SnapLedger', names: { en: 'SnapLedger', ko: '스냅레저' },
  tagline: { en: 'Track spending easily and stay on budget', ko: '지출을 쉽게 기록하고 예산을 관리하세요' },
  categories: ['finance'], sdk: { ocr: true, camera: true, localDb: true }, strings: { en: {}, ko: {} },
  readme: { features: [], summary: '' }, screenshots: [{ path: '1.png' }, { path: '2.png' }, { path: '3.png' }],
  prepared: null, developer: {}
};
const slides = Gen.shotSlides(dummyA, 'en');
check(slides.length >= 2 && slides[0].showBrand && slides[0].title.some(p => p.text), 'shotSlides starts with a branded intro title');
check(slides.every(s => !/\b#1\b|\baward\b|\bstar ratings?\b|\b\d+(?:\.\d+)?\s*stars?\b|\bads\b|\badvert|광고|수상|별점/i.test(JSON.stringify(s))), 'shotSlides copy has no rankings, awards, or ads');

console.log('\n[shots-preset] rendered Play screenshots');
check(!!hasGraphics, 'canvas graphics are available in this environment');
if (hasGraphics) {
  const { createCanvas } = await import('@napi-rs/canvas');
  function fakeScreen(kind) {
    const c = createCanvas(1080, 2340); const x = c.getContext('2d');
    x.fillStyle = kind === 'dark' ? '#111318' : '#f7f5f2'; x.fillRect(0, 0, 1080, 2340);
    x.fillStyle = kind === 'dark' ? '#1c1f27' : '#ffffff';
    for (let i = 0; i < 6; i++) { const y = 180 + i * 280; x.beginPath(); x.roundRect(60, y, 960, 240, 28); x.fill(); }
    x.fillStyle = kind === 'dark' ? '#eee' : '#16201c'; x.font = '700 64px IBM Plex Sans'; x.fillText(kind === 'map' ? 'Nearby' : 'Home', 80, 120);
    return { path: kind + '.png', dataUrl: 'data:image/png;base64,' + c.toBuffer('image/png').toString('base64') };
  }
  const A = {
    appName: 'SnapLedger', names: { en: 'SnapLedger' }, tagline: { en: 'Track spending easily and stay on budget' },
    categories: ['finance'], sdk: { ocr: true, camera: true, localDb: true }, strings: { en: {} }, readme: { features: [], summary: '' },
    screenshots: [fakeScreen('home'), fakeScreen('list'), fakeScreen('map'), fakeScreen('dark')],
    icon: { dataUrl: dataUrl(png24(256, 256, [15, 122, 112])), path: 'icon.png' },
    prepared: null, developer: {}
  };
  const caps = Gen.shotSlides(A, 'en');
  const urls = await Gfx.shots(A, 'en', '#0f7a70', caps, 'play');
  check(urls.length >= 2 && urls.length <= 8, 'generator returns 2–8 Play shots', urls.length);
  let allOk = true, reasons = [];
  for (let i = 0; i < urls.length; i++) {
    const buf = Buffer.from(urls[i].split(',')[1], 'base64');
    const info = Gfx.inspectStoreImage(buf);
    if (!(info.format === 'png' && info.is24Bit && !info.hasAlpha && info.width === 1080 && info.height === 1920)) {
      allOk = false; reasons.push({ i, info });
    }
  }
  check(allOk, 'every generated shot is 1080×1920 24-bit PNG with no alpha', reasons);
  const chk = Gfx.playPhoneScreenshotIssues(urls.map((u, i) => ({ path: i + '.png', dataUrl: u })));
  check(chk.ok, 'generated set passes Play phone-screenshot rules', chk);

  const urlsP = await Gfx.shots(A, 'en', '#7c3aed', caps, 'play');
  const bufT = Buffer.from(urls[0].split(',')[1], 'base64');
  const bufP = Buffer.from(urlsP[0].split(',')[1], 'base64');
  check(bufT.length > 1000 && bufP.length > 1000 && Buffer.compare(bufT, bufP) !== 0, 'teal and purple themes produce different images');
}

console.log('\n[shots-preset] requirements row on a connected app');
function project(files) {
  const dir = path.join(HOME, 'proj-' + Math.random().toString(16).slice(2));
  for (const [p, c] of Object.entries(files)) { const f = path.join(dir, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c); }
  return dir;
}
const GRADLE = `plugins { id 'com.android.application' }
android { namespace "com.example.demo"
  defaultConfig { applicationId "com.example.demo"
    minSdk 24
    targetSdk 36
    versionCode 1
    versionName "1.0" } }
`;
const MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET"/>
  <application android:label="Demo">
    <activity android:name=".MainActivity" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
`;
const base = {
  'settings.gradle': 'rootProject.name = "Demo"\ninclude(":app")\n',
  'app/build.gradle': GRADLE,
  'app/src/main/AndroidManifest.xml': MANIFEST,
  'app/src/main/java/com/example/demo/MainActivity.java': 'package com.example.demo; class MainActivity {}',
  'README.md': '# Demo\n'
};

const goodDir = project({ ...base, 'play/screenshots/01.png': png24(1080, 1920, [15, 122, 112]), 'play/screenshots/02.png': png24(1080, 1920, [80, 20, 120]) });
const { st: stGood } = await E.connect({ source: 'path', path: goodDir, lang: 'en' }, { allowPath: true });
const reqGood = await E.release('requirements', stGood.id, {}, 'en');
const rowGood = (reqGood.rows || []).find(r => r.id === 'play.phone_screenshots');
check(rowGood && rowGood.severity === 'ok', 'valid prepared 1080×1920 pair is ok', rowGood);

const badDir = project({ ...base, 'play/screenshots/01.png': png24(1000, 2500, [15, 122, 112]), 'play/screenshots/02.png': png24(1080, 1920, [80, 20, 120]) });
const { st: stBad } = await E.connect({ source: 'path', path: badDir, lang: 'en' }, { allowPath: true });
const reqBad = await E.release('requirements', stBad.id, {}, 'en');
const rowBad = (reqBad.rows || []).find(r => r.id === 'play.phone_screenshots');
check(rowBad && rowBad.severity === 'block' && /2\.3/.test(rowBad.finding + (rowBad.action || '')), 'a 2.5× prepared screenshot is a block and cites 2.3×', rowBad);

const noneDir = project(base);
const { st: stNone } = await E.connect({ source: 'path', path: noneDir, lang: 'en' }, { allowPath: true });
const reqNone = await E.release('requirements', stNone.id, {}, 'en');
const rowNone = (reqNone.rows || []).find(r => r.id === 'play.phone_screenshots');
check(rowNone && rowNone.severity === 'info', 'no screenshots yet is info, not a block', rowNone);


console.log('\n[shots-preset] no truncation, short badges, unique titles');
function sampleApp(extra) {
  return {
    appName: 'SnapLedger', names: { en: 'SnapLedger', ko: '스냅레저' },
    tagline: { en: 'Track spending easily and stay on budget', ko: '지출을 쉽게 기록하고 예산을 관리하세요' },
    categories: ['finance'],
    sdk: { ocr: true, camera: true, localDb: true, notifications: true },
    strings: { en: {}, ko: {} }, readme: { features: [], summary: '' },
    screenshots: [
      { path: 'play/screenshots/01-home.png' },
      { path: 'play/screenshots/02-list.png' },
      { path: 'play/screenshots/03-map.png' },
      { path: 'play/screenshots/04-detail.png' },
      { path: 'play/screenshots/05-alerts.png' },
      { path: 'play/screenshots/06-settings.png' },
      { path: 'play/screenshots/07-dark.png' }
    ],
    prepared: null, developer: {}, ...(extra || {})
  };
}
const ellip = v => /…|\.\.\./.test(typeof v === 'string' ? v : JSON.stringify(v));
const titleText = parts => (Array.isArray(parts) ? parts.map(p => p.text).join(' ') : String(parts || '')).replace(/\s+/g, ' ').trim();

const longFeat = 'Suggests a category for each expense: groceries, dining, transport and more';
const head = Gen.toHeadline(longFeat, 'en');
check(!ellip(head) && !/groceries|dining/.test(titleText(head.title)), 'a long feature is shortened into a headline, not cut mid-phrase', head);
check(/category/i.test(titleText(head.title)) && /groceries/i.test(head.subtitle), 'the leftover after the headline becomes the subtitle', head);
check(head.title.length <= 2 && head.title.some(p => p.highlight && String(p.text).trim()), 'the headline is at most two lines with a highlight');
check(Gen.badgeOf(longFeat, 'en') === 'Categories' && !ellip(Gen.badgeOf(longFeat, 'en')), 'the badge is a short label, not a clipped sentence', Gen.badgeOf(longFeat, 'en'));
check(Gen.badgeOf('Set a monthly budget and see your progress at a glance', 'en') === 'Budget', 'budget feature gets a 1-word badge');
check(Gen.badgeOf('Helpful reminders at the right moment', 'en') === 'Reminders', 'reminder feature gets a 1-word badge');

function assertSlides(slides, label) {
  const keys = slides.map(s => Gen.titleKey(s.title));
  check(!slides.some(ellip), label + ': no title or badge uses an ellipsis');
  check(new Set(keys).size === keys.length, label + ': every shot title is unique', keys);
  const later = slides.filter(s => !s.showBrand);
  check(later.every(s => {
    const n = String(s.badge || '').trim().split(/\s+/).filter(Boolean).length;
    return s.badge && n >= 1 && n <= 3 && !ellip(s.badge);
  }), label + ': non-intro badges are 1–3 word labels', later.map(s => s.badge));
  check(later.every(s => s.subtitle && String(s.subtitle).trim() && s.title.some(p => p.highlight && String(p.text).trim())), label + ': every non-intro shot has a highlight phrase and a subtitle', later.map(s => ({ badge: s.badge, title: titleText(s.title), sub: s.subtitle })));
  return keys;
}

const full = Gen.shotSlides(sampleApp(), 'en');
assertSlides(full, 'seven named screens');
check(full.some(s => /Works offline/i.test(titleText(s.title))), 'offline is still a titled shot when it is a feature');
check(full.filter(s => /Works offline/i.test(titleText(s.title))).length === 1, 'Works offline is not repeated');

const fewFeats = Gen.shotSlides(sampleApp({ sdk: { ocr: true } }), 'en');
assertSlides(fewFeats, 'fewer features than screens');
check(fewFeats.some(s => s.kind === 'dark' || s.kind === 'settings' || /settings|dark mode|list|map|alerts|details/i.test(s.badge || '')), 'extra shots use the screen itself when features run out', fewFeats.map(s => ({ badge: s.badge, kind: s.kind, title: titleText(s.title) })));
check(!fewFeats.some((s, i) => i > 0 && /Works offline/i.test(titleText(s.title))), 'a short feature list is not padded with a repeated offline title');

const generic = Gen.shotSlides(sampleApp({ screenshots: [{ path: '1.png' }, { path: '2.png' }, { path: '3.png' }] }), 'en');
assertSlides(generic, 'generic screenshot paths');
check(generic.length <= 8, 'never more than 8 shots');

const koSlides = Gen.shotSlides(sampleApp(), 'ko');
assertSlides(koSlides, 'Korean');
check(koSlides.every(s => !ellip(s)), 'Korean titles and badges have no ellipsis');

if (hasGraphics) {
  const { createCanvas } = await import('@napi-rs/canvas');
  const c = createCanvas(1080, 400); const x = c.getContext('2d');
  const parts = head.title;
  const laid = Gfx.layoutTitle(x, parts, 1080 - 160, 116, 'en', 2);
  const painted = titleText(laid.lines.flat());
  check(!ellip(painted) && !ellip(Gfx.wrap(x, longFeat, 200, 2, { ellipsis: false }).join(' ')), 'wrap and title layout never insert an ellipsis when told not to', { painted, laid });
  check(painted.replace(/\s+/g, ' ').trim().toLowerCase() === titleText(parts).toLowerCase(), 'paintTitle keeps every title word instead of truncating', { painted, src: titleText(parts), fsFit: laid.fits });
  const longParts = [{ text: 'Suggests a category for each expense groceries dining transport and more', highlight: true }];
  const longLaid = Gfx.layoutTitle(x, longParts, 1080 - 160, 116, 'en', 2);
  let fs = 116, cur = longLaid, min = Math.max(22, Math.round(116 * .72));
  while (!cur.fits && fs > min) { fs -= 1; cur = Gfx.layoutTitle(x, longParts, 1080 - 160, fs, 'en', 2); }
  check(titleText(cur.lines.flat()).toLowerCase().includes('suggests a category'), 'shrinking the font still paints the start of a long title', cur);
}

console.log('\n[shots-preset] ' + pass + ' passed, ' + failN + ' failed');
if (failN) process.exit(1);
