// Tests for tools/store/check-store-assets.js, run with Node's built-in test
// runner (`npm run test:tools`). Images are minimal PNG and JPEG headers built
// in memory: the checker reads only the header, so no real pixels are needed.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { imageInfo, run } = require('../check-store-assets');

/** Minimal PNG: signature + IHDR. colorType 2 = RGB (no alpha), 6 = RGBA. */
function png(width, height, colorType = 2) {
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'ascii');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  buf[24] = 8;
  buf[25] = colorType;
  return buf;
}

/** Minimal JPEG: SOI, an APP0 segment, then SOF0 with the size. */
function jpeg(width, height) {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0x00, 0x00]);
  const sof = Buffer.alloc(11);
  sof[0] = 0xff; sof[1] = 0xc0; sof.writeUInt16BE(9, 2); sof[4] = 8;
  sof.writeUInt16BE(height, 5); sof.writeUInt16BE(width, 7); sof[9] = 1; sof[10] = 0;
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof]);
}

function write(root, rel, buf) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buf);
}

const fullListing = {
  locale: 'en-US',
  shared: { privacyPolicyUrl: 'https://example.com/privacy', supportUrl: 'https://example.com/support' },
  ios: { name: 'Rooms', subtitle: 'Plan together', description: 'A description.', keywords: 'rooms,chat,plan', copyright: '2026 Example Ltd' },
  android: { title: 'Rooms', shortDescription: 'Plan together with your group.', fullDescription: 'A description.', contactEmail: 'support@example.com' },
};

/** A project folder with every required asset valid. */
function validProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'store-check-'));
  for (let i = 1; i <= 3; i++) {
    write(root, `store/ios/screenshots/iphone-6.9/0${i}.png`, png(1320, 2868));
    write(root, `store/ios/screenshots/iphone-6.3/0${i}.png`, png(1206, 2622));
  }
  for (let i = 1; i <= 4; i++) write(root, `store/android/screenshots/phone/0${i}.jpg`, jpeg(1080, 1920));
  write(root, 'store/android/icon/play-icon-512.png', png(512, 512, 6));
  write(root, 'store/android/feature-graphic/feature-graphic.png', png(1024, 500));
  write(root, 'store/metadata/en-US/listing.json', Buffer.from(JSON.stringify(fullListing)));
  return root;
}

test('imageInfo reads PNG and JPEG sizes and PNG transparency', () => {
  assert.deepStrictEqual(imageInfo(png(1320, 2868)), { format: 'png', width: 1320, height: 2868, hasAlpha: false });
  assert.strictEqual(imageInfo(png(10, 10, 6)).hasAlpha, true);
  assert.deepStrictEqual(imageInfo(jpeg(1080, 1920)), { format: 'jpeg', width: 1080, height: 1920, hasAlpha: false });
  assert.strictEqual(imageInfo(Buffer.from('not an image')), null);
});

test('a complete, valid project has no errors', () => {
  const r = run(validProject());
  assert.deepStrictEqual(r.errors, []);
});

test('an empty project reports every missing required item', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'store-check-'));
  const r = run(root);
  const text = r.errors.join('\n');
  assert.match(text, /no iPhone screenshots/);
  assert.match(text, /Google Play Phone.*no screenshots/);
  assert.match(text, /icon missing/);
  assert.match(text, /feature graphic missing/);
  assert.match(text, /Listing text missing/);
});

test('wrong iPhone screenshot size is an error naming accepted sizes', () => {
  const root = validProject();
  write(root, 'store/ios/screenshots/iphone-6.9/04.png', png(1080, 1920));
  const r = run(root);
  assert.ok(r.errors.some((e) => /1080 x 1920 px is not an accepted size.*1320 x 2868/.test(e)), r.errors.join('\n'));
});

test('landscape iPhone screenshots are accepted', () => {
  const root = validProject();
  write(root, 'store/ios/screenshots/iphone-6.9/04.png', png(2868, 1320));
  assert.deepStrictEqual(run(root).errors, []);
});

test('Apple screenshots with transparency are rejected', () => {
  const root = validProject();
  write(root, 'store/ios/screenshots/iphone-6.3/04.png', png(1206, 2622, 6));
  assert.ok(run(root).errors.some((e) => /transparency/.test(e)));
});

test('more than 10 screenshots for one Apple device size is an error', () => {
  const root = validProject();
  for (let i = 4; i <= 11; i++) write(root, `store/ios/screenshots/iphone-6.9/${String(i).padStart(2, '0')}.png`, png(1320, 2868));
  assert.ok(run(root).errors.some((e) => /11 screenshots; the maximum is 10/.test(e)));
});

test('Google Play: too few phone screenshots and a bad aspect ratio are errors', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'store-check-'));
  write(root, 'store/android/screenshots/phone/01.png', png(400, 1000));
  const text = run(root).errors.join('\n');
  assert.match(text, /1 screenshot\(s\); the minimum is 2/);
  assert.match(text, /at most 2.3 times/);
});

test('Google Play: small screenshots trigger the promotion warning', () => {
  const root = validProject();
  fs.rmSync(path.join(root, 'store/android/screenshots/phone'), { recursive: true });
  for (let i = 1; i <= 4; i++) write(root, `store/android/screenshots/phone/0${i}.png`, png(720, 1280));
  const r = run(root);
  assert.deepStrictEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => /eligible for screenshot-based recommendations/.test(w)));
});

test('feature graphic with wrong size or transparency is an error', () => {
  const root = validProject();
  write(root, 'store/android/feature-graphic/feature-graphic.png', png(1024, 512));
  assert.ok(run(root).errors.some((e) => /Feature graphic: 1024 x 512/.test(e)));
  write(root, 'store/android/feature-graphic/feature-graphic.png', png(1024, 500, 6));
  assert.ok(run(root).errors.some((e) => /Feature graphic: has transparency/.test(e)));
});

test('listing text over the limits is reported per field', () => {
  const root = validProject();
  const listing = JSON.parse(JSON.stringify(fullListing));
  listing.ios.name = 'A'.repeat(31);
  listing.android.shortDescription = 'B'.repeat(81);
  listing.ios.keywords = 'k'.repeat(101);
  listing.shared.supportUrl = 'http://example.com';
  write(root, 'store/metadata/en-US/listing.json', Buffer.from(JSON.stringify(listing)));
  const text = run(root).errors.join('\n');
  assert.match(text, /ios\.name.*31 characters; the limit is 30/);
  assert.match(text, /android\.shortDescription.*81 characters; the limit is 80/);
  assert.match(text, /ios\.keywords.*101 bytes/);
  assert.match(text, /supportUrl.*https/);
});

test('promotional words in the Google Play title are a warning', () => {
  const root = validProject();
  const listing = JSON.parse(JSON.stringify(fullListing));
  listing.android.title = 'Best Rooms';
  write(root, 'store/metadata/en-US/listing.json', Buffer.from(JSON.stringify(listing)));
  assert.ok(run(root).warnings.some((w) => /promotional words.*best/.test(w)));
});

test('versioning: app.json with bad values is an error; remote versions pass', () => {
  const root = validProject();
  write(root, 'app.json', Buffer.from(JSON.stringify({ expo: { version: '1.0', ios: { bundleIdentifier: 'com.x.y' }, android: { package: 'com.x.y', versionCode: 0 } } })));
  let text = run(root).errors.join('\n');
  assert.match(text, /expo\.version "1\.0" must be major\.minor\.patch/);
  assert.match(text, /versionCode must be a whole number/);

  write(root, 'app.json', Buffer.from(JSON.stringify({ expo: { version: '1.0.0', runtimeVersion: { policy: 'appVersion' }, ios: { bundleIdentifier: 'com.x.y' }, android: { package: 'com.x.y' } } })));
  write(root, 'eas.json', Buffer.from(JSON.stringify({ cli: { appVersionSource: 'remote' }, build: { production: { autoIncrement: true } } })));
  const r = run(root);
  assert.deepStrictEqual(r.errors, []);
  assert.ok(r.passes.some((p) => /appVersionSource is "remote"/.test(p)));
});
