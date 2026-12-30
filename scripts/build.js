#!/usr/bin/env node
/* Zero-dependency static PWA builder for Island Diary
 * Outputs complete deployable static site to dist/, syncs root GitHub Pages files,
 * and keeps package.json version aligned with src/config.js APP_VERSION.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const config = require(path.join(ROOT, 'src', 'config.js'));

const JS_BUNDLE_ORDER = [
  'src/config.js',
  'src/data/chapters.js',
  'src/data/field-notes.js',
  'src/data/species.js',
  'src/data/dialogues.js',
  'src/core/storage.js',
  'src/core/backup.js',
  'src/core/storm.js',
  'src/core/milestones.js',
  'src/core/minigame.js',
  'src/core/simulation.js',
  'src/core/interact.js',
  'src/ui/dom-utils.js',
  'src/ui/modals.js',
  'src/ui/backup-ui.js',
  'src/ui/minigame-ui.js',
  'src/ui/app.js'
];

const ART_FILES = [
  'sprites-data.js',
  'cgs-data.js'
];

function readUtf8(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function checkSyntax(code, filename) {
  new vm.Script(code, { filename });
}

function syncPackageVersion() {
  const pkgPath = path.join(ROOT, 'package.json');
  if (!fs.existsSync(pkgPath)) return;
  const verMatch = String(config.APP_VERSION || '').match(/^v(\d+)$/);
  if (!verMatch) return;
  const semver = `${verMatch[1]}.0.0`;
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  if (pkg.version !== semver) {
    pkg.version = semver;
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  }
}

function build() {
  const css = readUtf8('src/styles/main.css');
  const template = readUtf8('src/template.html');
  const swTemplate = readUtf8('src/sw.template.js');

  const bundledJs = JS_BUNDLE_ORDER.map((rel) => {
    const src = readUtf8(rel);
    checkSyntax(src, rel);
    return `/* === ${rel} === */\n${src}`;
  }).join('\n\n');

  checkSyntax(bundledJs, 'dist/bundle.js');

  const swCode = swTemplate
    .replace(/__APP_VERSION__/g, config.APP_VERSION)
    .replace(/__ART_VERSION__/g, config.ART_CACHE_VERSION);
  checkSyntax(swCode, 'dist/sw.js');

  const finalHtml = template
    .replace('/* __INLINE_CSS__ */', () => css)
    .replace('/* __INLINE_JS__ */', () => bundledJs);

  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'index.html'), finalHtml, 'utf8');
  fs.writeFileSync(path.join(DIST, 'sw.js'), swCode, 'utf8');

  // Copy static PWA assets into dist/
  ['manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'].forEach((file) => {
    const srcFile = path.join(ROOT, file);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(DIST, file));
    }
  });
  // Clean stale legacy art-data.js in dist/assets if present
  const oldDistArt = path.join(DIST, 'assets', 'art-data.js');
  if (fs.existsSync(oldDistArt)) fs.unlinkSync(oldDistArt);

  ART_FILES.forEach((f) => {
    fs.copyFileSync(path.join(ROOT, 'assets', f), path.join(DIST, 'assets', f));
  });

  // Sync deployable index.html and sw.js to root for GitHub Pages (main / root)
  fs.writeFileSync(path.join(ROOT, 'index.html'), finalHtml, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'sw.js'), swCode, 'utf8');
  syncPackageVersion();

  const htmlKb = (Buffer.byteLength(finalHtml, 'utf8') / 1024).toFixed(1);
  const sprKb = (fs.statSync(path.join(DIST, 'assets', 'sprites-data.js')).size / 1024).toFixed(1);
  const cgKb = (fs.statSync(path.join(DIST, 'assets', 'cgs-data.js')).size / 1024).toFixed(1);
  console.log(`[build] Success! Version=${config.APP_VERSION} Tier=${config.APP_TIER}`);
  console.log(`[build] dist/index.html (${htmlKb} KB) + sprites-data.js (${sprKb} KB) + lazy cgs-data.js (${cgKb} KB)`);
  console.log(`[build] sw.js CACHE_NAME=island-pet-pwa-${config.APP_VERSION}, ART_CACHE_NAME=island-pet-art-${config.ART_CACHE_VERSION}`);
  console.log('[build] Root index.html, sw.js & package.json synced.');
}

build();
