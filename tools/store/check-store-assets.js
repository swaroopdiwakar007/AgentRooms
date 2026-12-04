#!/usr/bin/env node
/**
 * check-store-assets.js: checks that AgentRooms is ready for App Store and
 * Google Play submission, as far as files in this repository can show.
 *
 * Run:  npm run store:check            (checks ./store and ./app.json)
 *       node tools/store/check-store-assets.js --root <folder>
 *
 * What it checks
 *   1. Screenshots in store/ios/screenshots/<device>/ and
 *      store/android/screenshots/<device>/: file type (PNG or JPEG), pixel
 *      size against the store's accepted sizes, count per device, file size,
 *      and transparency (Apple rejects screenshots with an alpha channel).
 *   2. Graphics: the Google Play icon (512 x 512 PNG, max 1024 KB) and feature
 *      graphic (1024 x 500, no alpha), and the Expo app icon (1024 x 1024).
 *   3. Listing text in store/metadata/<locale>/listing.json: required fields
 *      present and within each store's character limits.
 *   4. Versioning in app.json and eas.json (once the Expo app exists).
 *
 * Output: a report of errors (must fix before submitting), warnings (should
 * review) and passes. Exit code 1 if there is any error, otherwise 0.
 *
 * The rules are in RULES below, with the date they were last checked against
 * the stores' own pages. Store requirements change: re-check the sources
 * listed in docs/release/STORE_REQUIREMENTS.md before each submission.
 * No dependencies: image sizes are read directly from PNG and JPEG headers.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const RULES = {
  checkedOn: '2026-12-04',
  ios: {
    // Folder name -> accepted portrait sizes (landscape = same sizes swapped).
    screenshotSets: {
      'iphone-6.9': { label: 'iPhone 6.9" (Dynamic Island large)', sizes: [[1320, 2868], [1290, 2796], [1260, 2736]] },
      'iphone-6.5': { label: 'iPhone 6.5" (Face ID large)', sizes: [[1284, 2778], [1242, 2688]] },
      'iphone-6.3': { label: 'iPhone 6.3" (Dynamic Island medium)', sizes: [[1206, 2622], [1179, 2556]] },
      'ipad-13': { label: 'iPad 13"', sizes: [[2064, 2752], [2048, 2732]] },
    },
    // At least one of these iPhone sets must be present.
    requiredIphoneSets: ['iphone-6.9', 'iphone-6.5', 'iphone-6.3'],
    minCount: 1,
    maxCount: 10,
    alphaAllowed: false,
  },
  android: {
    screenshotSets: {
      phone: { label: 'Phone', minCount: 2, maxCount: 8, minSide: 320, maxSide: 3840, maxRatio: 2.3, required: true },
      'large-screen': { label: 'Tablet and Chromebook (large screens)', minCount: 4, maxCount: 8, minSide: 1080, maxSide: 7680, maxRatio: 2.3, required: false },
    },
    maxFileBytes: 8 * 1024 * 1024,
    promotionMinCount: 4,
    promotionMinSide: 1080,
    icon: { file: 'android/icon/play-icon-512.png', width: 512, height: 512, maxBytes: 1024 * 1024, format: 'png' },
    featureGraphic: { file: 'android/feature-graphic/feature-graphic', width: 1024, height: 500, alphaAllowed: false },
  },
  text: {
    ios: {
      name: { max: 30, min: 2, required: true, label: 'App name' },
      subtitle: { max: 30, label: 'Subtitle' },
      promotionalText: { max: 170, label: 'Promotional text' },
      description: { max: 4000, required: true, label: 'Description' },
      keywords: { maxBytes: 100, required: true, label: 'Keywords' },
      whatsNew: { max: 4000, label: "What's New (required for every version after the first)" },
      copyright: { required: true, label: 'Copyright' },
    },
    android: {
      title: { max: 30, required: true, label: 'App name' },
      shortDescription: { max: 80, required: true, label: 'Short description' },
      fullDescription: { max: 4000, required: true, label: 'Full description' },
      releaseNotes: { max: 500, label: 'Release notes' },
      contactEmail: { required: true, label: 'Contact email' },
    },
    shared: {
      privacyPolicyUrl: { required: true, url: true, label: 'Privacy policy URL' },
      supportUrl: { required: true, url: true, label: 'Support URL (App Store)' },
      marketingUrl: { url: true, label: 'Marketing URL' },
    },
    bannedPlayWords: ['best', '#1', 'top', 'new', 'free', 'discount', 'sale', 'million downloads'],
  },
  versionCodeMax: 2100000000,
};

// ---------- Image header reading ----------

/** Returns { format, width, height, hasAlpha } or null if not PNG or JPEG. */
function imageInfo(buf) {
  // PNG: 8-byte signature, then IHDR: width (16), height (20), color type (25).
  if (buf.length >= 26 && buf.readUInt32BE(0) === 0x89504e47 && buf.readUInt32BE(4) === 0x0d0a1a0a) {
    const colorType = buf[25];
    // Color types 4 and 6 carry alpha; a tRNS chunk adds transparency to others.
    const hasTrns = buf.includes(Buffer.from('tRNS'));
    return { format: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), hasAlpha: colorType === 4 || colorType === 6 || hasTrns };
  }
  // JPEG: find a start-of-frame marker (C0-CF except C4, C8, CC).
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { format: 'jpeg', height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7), hasAlpha: false };
      }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}

function listImages(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => /\.(png|jpe?g)$/i.test(f))
    .sort()
    .map((f) => {
      const file = path.join(dir, f);
      const buf = fs.readFileSync(file);
      return { name: f, file, bytes: buf.length, info: imageInfo(buf) };
    });
}

// ---------- Checks ----------

function createReport() {
  const r = { errors: [], warnings: [], passes: [] };
  r.error = (m) => r.errors.push(m);
  r.warn = (m) => r.warnings.push(m);
  r.pass = (m) => r.passes.push(m);
  return r;
}

function checkIosScreenshots(storeDir, r) {
  const base = path.join(storeDir, 'ios', 'screenshots');
  const present = [];
  for (const [folder, set] of Object.entries(RULES.ios.screenshotSets)) {
    const images = listImages(path.join(base, folder));
    if (images.length === 0) continue;
    present.push(folder);
    const where = `iOS ${set.label} (store/ios/screenshots/${folder})`;
    if (images.length > RULES.ios.maxCount) r.error(`${where}: ${images.length} screenshots; the maximum is ${RULES.ios.maxCount}.`);
    let ok = 0;
    for (const img of images) {
      if (!img.info) { r.error(`${where}/${img.name}: not a readable PNG or JPEG.`); continue; }
      const { width: w, height: h } = img.info;
      const accepted = set.sizes.some(([a, b]) => (w === a && h === b) || (w === b && h === a));
      if (!accepted) {
        r.error(`${where}/${img.name}: ${w} x ${h} px is not an accepted size. Use one of: ${set.sizes.map(([a, b]) => `${a} x ${b}`).join(', ')} (portrait, or the same swapped for landscape).`);
        continue;
      }
      if (img.info.hasAlpha && !RULES.ios.alphaAllowed) { r.error(`${where}/${img.name}: has transparency (alpha channel). Apple rejects this; export without alpha.`); continue; }
      ok++;
    }
    if (ok === images.length) r.pass(`${where}: ${images.length} screenshot(s), all valid.`);
  }
  if (!RULES.ios.requiredIphoneSets.some((s) => present.includes(s))) {
    r.error('iOS: no iPhone screenshots. Add at least one set; recommended: store/ios/screenshots/iphone-6.9 (1320 x 2868) and iphone-6.3 (1206 x 2622).');
  } else if (!present.includes('iphone-6.9') || !present.includes('iphone-6.3')) {
    r.warn('iOS: Apple\'s pages were not read verbatim on ' + RULES.checkedOn + '; to be safe, provide both the 6.9" (1320 x 2868) and the 6.3" (1206 x 2622) iPhone sets, and confirm which is required in App Store Connect.');
  }
  if (!present.includes('ipad-13')) r.warn('iOS: no iPad 13" screenshots. These are required if the app runs on iPad (Expo: ios.supportsTablet). Not needed for iPhone-only apps.');
}

function checkAndroidScreenshots(storeDir, r) {
  const base = path.join(storeDir, 'android', 'screenshots');
  for (const [folder, set] of Object.entries(RULES.android.screenshotSets)) {
    const images = listImages(path.join(base, folder));
    const where = `Google Play ${set.label} (store/android/screenshots/${folder})`;
    if (images.length === 0) {
      if (set.required) r.error(`${where}: no screenshots; at least ${set.minCount} are required.`);
      else r.warn(`${where}: no screenshots. Needed if the app is offered for tablets or Chromebooks (minimum ${set.minCount}).`);
      continue;
    }
    if (images.length < set.minCount) r.error(`${where}: ${images.length} screenshot(s); the minimum is ${set.minCount}.`);
    if (images.length > set.maxCount) r.error(`${where}: ${images.length} screenshots; the maximum is ${set.maxCount}.`);
    let ok = 0;
    let promoReady = 0;
    for (const img of images) {
      if (!img.info) { r.error(`${where}/${img.name}: not a readable PNG or JPEG.`); continue; }
      const { width: w, height: h } = img.info;
      const short = Math.min(w, h);
      const long = Math.max(w, h);
      const problems = [];
      if (short < set.minSide || long > set.maxSide) problems.push(`each side must be ${set.minSide} to ${set.maxSide} px`);
      if (long / short > set.maxRatio) problems.push(`the long side may be at most ${set.maxRatio} times the short side`);
      if (img.bytes > RULES.android.maxFileBytes) problems.push('file is larger than 8 MB');
      if (problems.length) { r.error(`${where}/${img.name}: ${w} x ${h} px: ${problems.join('; ')}.`); continue; }
      if (short >= RULES.android.promotionMinSide) promoReady++;
      ok++;
    }
    if (ok === images.length) r.pass(`${where}: ${images.length} screenshot(s), all valid.`);
    if (folder === 'phone' && promoReady < RULES.android.promotionMinCount) {
      r.warn(`${where}: only ${promoReady} screenshot(s) at 1080 px or more on the short side. Google Play needs at least ${RULES.android.promotionMinCount} (for example 1080 x 1920) for the app to be eligible for screenshot-based recommendations.`);
    }
  }
}

function findWithExtension(storeDir, stem) {
  for (const ext of ['.png', '.jpg', '.jpeg']) {
    const file = path.join(storeDir, stem + ext);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

function checkGraphics(storeDir, projectDir, r) {
  const icon = RULES.android.icon;
  const iconFile = path.join(storeDir, icon.file);
  if (!fs.existsSync(iconFile)) {
    r.error(`Google Play icon missing: store/${icon.file} (${icon.width} x ${icon.height} PNG, up to 1024 KB, transparency allowed).`);
  } else {
    const buf = fs.readFileSync(iconFile);
    const info = imageInfo(buf);
    if (!info || info.format !== 'png') r.error(`store/${icon.file}: must be a PNG.`);
    else if (info.width !== icon.width || info.height !== icon.height) r.error(`store/${icon.file}: ${info.width} x ${info.height} px; must be ${icon.width} x ${icon.height}.`);
    else if (buf.length > icon.maxBytes) r.error(`store/${icon.file}: larger than 1024 KB.`);
    else r.pass('Google Play icon: valid.');
  }

  const fg = RULES.android.featureGraphic;
  const fgFile = findWithExtension(storeDir, fg.file);
  if (!fgFile) {
    r.error(`Google Play feature graphic missing: store/${fg.file}.png or .jpg (${fg.width} x ${fg.height}, no transparency).`);
  } else {
    const info = imageInfo(fs.readFileSync(fgFile));
    if (!info) r.error('Feature graphic: not a readable PNG or JPEG.');
    else if (info.width !== fg.width || info.height !== fg.height) r.error(`Feature graphic: ${info.width} x ${info.height} px; must be ${fg.width} x ${fg.height}.`);
    else if (info.hasAlpha) r.error('Feature graphic: has transparency; use JPEG or a 24-bit PNG without alpha.');
    else r.pass('Google Play feature graphic: valid.');
  }

  const appJson = readJson(path.join(projectDir, 'app.json'));
  const iconPath = appJson && appJson.expo && appJson.expo.icon;
  if (iconPath) {
    const file = path.resolve(projectDir, iconPath);
    const info = fs.existsSync(file) ? imageInfo(fs.readFileSync(file)) : null;
    if (!info) r.error(`App icon (app.json expo.icon = ${iconPath}): file missing or not a PNG.`);
    else if (info.width !== 1024 || info.height !== 1024) r.error(`App icon ${iconPath}: ${info.width} x ${info.height} px; Expo and the App Store need 1024 x 1024.`);
    else if (info.hasAlpha) r.warn(`App icon ${iconPath}: has transparency. The iOS App Store icon must not; Expo flattens it for iOS builds, but check it looks right on a solid background.`);
    else r.pass('Expo app icon: 1024 x 1024, no transparency.');
  }
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; }
}

function checkText(storeDir, r) {
  const metaDir = path.join(storeDir, 'metadata');
  const locales = fs.existsSync(metaDir) ? fs.readdirSync(metaDir).filter((d) => fs.existsSync(path.join(metaDir, d, 'listing.json'))) : [];
  if (locales.length === 0) { r.error('Listing text missing: store/metadata/<locale>/listing.json.'); return; }
  for (const locale of locales) {
    const rel = `store/metadata/${locale}/listing.json`;
    const data = readJson(path.join(metaDir, locale, 'listing.json'));
    if (!data) { r.error(`${rel}: not valid JSON.`); continue; }
    let problems = 0;
    for (const [section, fields] of Object.entries(RULES.text)) {
      if (section === 'bannedPlayWords') continue;
      const values = data[section] || {};
      for (const [key, rule] of Object.entries(fields)) {
        const value = typeof values[key] === 'string' ? values[key].trim() : '';
        const where = `${rel} ${section}.${key} (${rule.label})`;
        if (!value) { if (rule.required) { r.error(`${where}: required but empty.`); problems++; } continue; }
        const chars = [...value].length;
        if (rule.max && chars > rule.max) { r.error(`${where}: ${chars} characters; the limit is ${rule.max}.`); problems++; }
        if (rule.min && chars < rule.min) { r.error(`${where}: ${chars} characters; the minimum is ${rule.min}.`); problems++; }
        if (rule.maxBytes) {
          const bytes = Buffer.byteLength(value, 'utf8');
          if (bytes > rule.maxBytes) { r.error(`${where}: ${bytes} bytes; the limit is ${rule.maxBytes} bytes (UTF-8).`); problems++; }
          const short = value.split(',').map((k) => k.trim()).filter((k) => k && k.length < 2);
          if (short.length) r.warn(`${where}: very short keywords: ${short.join(', ')}.`);
          if (/,\s/.test(value)) r.warn(`${where}: spaces after commas count toward the 100-byte limit; separate keywords with commas only.`);
        }
        if (rule.url && !/^https:\/\//i.test(value)) { r.error(`${where}: must be a full https:// URL.`); problems++; }
      }
    }
    const playText = ['title', 'shortDescription'].map((k) => (data.android && data.android[k]) || '').join(' ').toLowerCase();
    const banned = RULES.text.bannedPlayWords.filter((w) => new RegExp(`(^|[^a-z0-9#])${w.replace('#', '\\#')}([^a-z0-9]|$)`).test(playText));
    if (banned.length) r.warn(`${rel} android: avoid promotional words in the title and short description (Google Play policy): ${banned.join(', ')}.`);
    if (problems === 0) r.pass(`${rel}: required fields present and within limits.`);
  }
}

function checkVersioning(projectDir, r) {
  const appJson = readJson(path.join(projectDir, 'app.json'));
  if (!appJson || !appJson.expo) { r.warn('Versioning: no app.json yet (Expo app not scaffolded), so versions were not checked.'); return; }
  const expo = appJson.expo;
  if (!/^\d+\.\d+\.\d+$/.test(String(expo.version || ''))) r.error(`app.json expo.version "${expo.version || ''}" must be major.minor.patch, for example 1.0.0.`);
  else r.pass(`app.json expo.version ${expo.version}.`);

  const eas = readJson(path.join(projectDir, 'eas.json'));
  const remote = eas && eas.cli && eas.cli.appVersionSource === 'remote';
  if (remote) {
    r.pass('eas.json cli.appVersionSource is "remote": EAS manages iOS build numbers and Android version codes.');
    const prod = eas.build && eas.build.production;
    if (!prod || prod.autoIncrement !== true) r.warn('eas.json build.production.autoIncrement is not true; build numbers will not increase automatically.');
  } else {
    if (!expo.ios || !/^\d+(\.\d+){0,2}$/.test(String(expo.ios.buildNumber || ''))) r.error('app.json expo.ios.buildNumber missing or not numeric (for example "1"). Or set cli.appVersionSource to "remote" in eas.json.');
    const vc = expo.android && expo.android.versionCode;
    if (!Number.isInteger(vc) || vc < 1 || vc > RULES.versionCodeMax) r.error(`app.json expo.android.versionCode must be a whole number from 1 to ${RULES.versionCodeMax}. Or set cli.appVersionSource to "remote" in eas.json.`);
  }
  if (!expo.runtimeVersion) r.warn('app.json expo.runtimeVersion not set. Needed before using EAS Update; the recommended policy is { "policy": "appVersion" }.');
  if (!expo.ios || !expo.ios.bundleIdentifier) r.error('app.json expo.ios.bundleIdentifier missing. It is permanent once the app is created in App Store Connect.');
  if (!expo.android || !expo.android.package) r.error('app.json expo.android.package missing. It is permanent once the app is uploaded to Google Play.');
}

function run(root) {
  const projectDir = path.resolve(root || process.cwd());
  const storeDir = path.join(projectDir, 'store');
  const r = createReport();
  checkIosScreenshots(storeDir, r);
  checkAndroidScreenshots(storeDir, r);
  checkGraphics(storeDir, projectDir, r);
  checkText(storeDir, r);
  checkVersioning(projectDir, r);
  return r;
}

function main() {
  const i = process.argv.indexOf('--root');
  const r = run(i > -1 ? process.argv[i + 1] : undefined);
  const out = [`Store readiness check (rules last checked ${RULES.checkedOn})`, ''];
  out.push(`ERRORS (${r.errors.length}): must fix before submitting`, ...r.errors.map((m) => `  x ${m}`), '');
  out.push(`WARNINGS (${r.warnings.length}): review`, ...r.warnings.map((m) => `  ! ${m}`), '');
  out.push(`PASSED (${r.passes.length})`, ...r.passes.map((m) => `  ok ${m}`));
  process.stdout.write(out.join('\n') + '\n');
  process.exit(r.errors.length ? 1 : 0);
}

if (require.main === module) main();
module.exports = { RULES, imageInfo, run };
