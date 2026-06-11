#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const iosOnly = args.includes('--ios');
const androidOnly = args.includes('--android');
const all = !iosOnly && !androidOnly;

const targets = [];

if (all || iosOnly) {
  targets.push(
    path.join(root, 'ios', 'build'),
    path.join(root, '.cache', 'metro'),
  );
}

if (all || androidOnly) {
  targets.push(
    path.join(root, 'android', 'build'),
    path.join(root, 'android', '.gradle'),
    path.join(root, '.cache', 'gradle-tmp'),
  );
}

// Also sweep stale Metro entries from the system /tmp (older than 1 day)
function cleanStaleTmp() {
  const tmpDir = os.tmpdir();
  let entries;
  try {
    entries = fs.readdirSync(tmpDir);
  } catch {
    return;
  }
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
  let swept = 0;
  for (const entry of entries) {
    if (!entry.startsWith('metro-')) continue;
    const full = path.join(tmpDir, entry);
    try {
      const stat = fs.statSync(full);
      if (stat.mtimeMs < oneDayAgo) {
        fs.rmSync(full, {recursive: true, force: true});
        swept++;
      }
    } catch {
      // ignore
    }
  }
  if (swept > 0) {
    console.log(`  swept ${swept} stale metro-* entr${swept === 1 ? 'y' : 'ies'} from ${tmpDir}`);
  }
}

function sizeOf(dir) {
  // Rough size via recursive stat — best effort
  let total = 0;
  try {
    const walk = (d) => {
      for (const entry of fs.readdirSync(d, {withFileTypes: true})) {
        const full = path.join(d, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else {
          try { total += fs.statSync(full).size; } catch {}
        }
      }
    };
    walk(dir);
  } catch {}
  return total;
}

function humanSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

let totalFreed = 0;

for (const target of targets) {
  if (!fs.existsSync(target)) {
    console.log(`  skip  ${path.relative(root, target)} (not found)`);
    continue;
  }
  const size = sizeOf(target);
  fs.rmSync(target, {recursive: true, force: true});
  totalFreed += size;
  console.log(`  rm    ${path.relative(root, target)}  (${humanSize(size)})`);
}

if (all || iosOnly) cleanStaleTmp();

console.log(`\nDone. ~${humanSize(totalFreed)} freed.`);
