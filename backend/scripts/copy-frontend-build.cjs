// This script copies the latest frontend build from ../dist to backend/public
// Run this after every frontend build to keep backend/public in sync

const fs = require('fs');
const path = require('path');

const srcDir = path.resolve(__dirname, '../../dist');
const destDir = path.resolve(__dirname, '../public');

function copyRecursiveSync(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (let entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyRecursiveSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

copyRecursiveSync(srcDir, destDir);
console.log('Frontend build copied to backend/public.');
