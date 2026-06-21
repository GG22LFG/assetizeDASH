// Inline the built CSS and JS into a single self-contained HTML file.
// Output: crbrl-marketing-manager.html (offline, no CDNs, no Babel runtime)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve('dist');
const assetsDir = resolve(distDir, 'assets');
const assets = readdirSync(assetsDir);
const cssFile = assets.find(f => f.endsWith('.css'));
const jsFile  = assets.find(f => f.endsWith('.js'));
if (!cssFile || !jsFile) {
  console.error('missing CSS or JS in dist/assets'); process.exit(1);
}
const css = readFileSync(resolve(assetsDir, cssFile), 'utf8');
const js  = readFileSync(resolve(assetsDir, jsFile),  'utf8');

// Escape any </script> inside the JS (rare but possible in strings)
const safeJs = js.replace(/<\/script>/g, '<\\/script>');

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CRBRL.AI · Marketing Manager</title>
  <style>${css}</style>
</head>
<body>
  <div id="root"></div>
  <script>${safeJs}</script>
</body>
</html>
`;

writeFileSync('crbrl-marketing-manager.html', html);
console.log('wrote crbrl-marketing-manager.html (' + Math.round(html.length / 1024) + ' KB)');
