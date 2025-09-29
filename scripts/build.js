const fs = require('fs/promises');
const path = require('path');

const root = path.resolve(__dirname, '..');
const docsDir = path.join(root, 'docs');
const assetsDir = path.join(docsDir, 'assets');
const dataDir = path.join(docsDir, 'data');

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

function inlineData(html, data) {
  const json = JSON.stringify(data).replace(/</g, '\\u003C');
  const scriptTag = `<script id="models-data" type="application/json">${json}</script>`;
  return html.replace('<!-- DATA_PLACEHOLDER -->', scriptTag);
}

async function build() {
  const dataPath = path.join(root, 'data', 'models.json');
  const modelsRaw = await fs.readFile(dataPath, 'utf8');
  const models = JSON.parse(modelsRaw);

  await fs.rm(docsDir, { recursive: true, force: true });
  await ensureDir(assetsDir);
  await ensureDir(dataDir);

  const templatePath = path.join(root, 'src', 'index.html');
  let html = await fs.readFile(templatePath, 'utf8');
  html = inlineData(html, models);

  const buildMeta = {
    generatedAt: new Date().toISOString(),
    entries: models.length,
  };
  const metaScript = `<script id="build-meta" type="application/json">${JSON.stringify(buildMeta)}</script>`;
  html = html.replace('<!-- BUILD_META_PLACEHOLDER -->', metaScript);

  await fs.writeFile(path.join(docsDir, 'index.html'), html, 'utf8');

  const styleSrc = path.join(root, 'src', 'styles.css');
  const styleDest = path.join(assetsDir, 'styles.css');
  await fs.copyFile(styleSrc, styleDest);

  const scriptSrc = path.join(root, 'src', 'main.js');
  const scriptDest = path.join(assetsDir, 'main.js');
  await fs.copyFile(scriptSrc, scriptDest);

  await fs.writeFile(path.join(dataDir, 'models.json'), modelsRaw, 'utf8');

  const wasmSrc = path.join(root, 'wasm', 'table_utils', 'target', 'wasm32-unknown-unknown', 'release', 'table_utils.wasm');
  const wasmDest = path.join(assetsDir, 'table_utils.wasm');
  await fs.copyFile(wasmSrc, wasmDest);
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
