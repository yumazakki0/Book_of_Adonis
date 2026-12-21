const fs = require('node:fs');
const path = require('node:path');
const { defineConfig } = require('vite');

const publicDir = path.resolve(__dirname, 'public');

function collectHtmlFiles(directory) {
  const entries = {};

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      Object.assign(entries, collectHtmlFiles(entryPath));
    } else if (entry.name.endsWith('.html')) {
      const relativePath = path.relative(publicDir, entryPath).replace(/\.html$/, '');
      entries[relativePath.split(path.sep).join('/')] = entryPath;
    }
  }

  return entries;
}

module.exports = defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  root: publicDir,
  envDir: __dirname,
  publicDir,
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: collectHtmlFiles(publicDir),
    },
  },
});
