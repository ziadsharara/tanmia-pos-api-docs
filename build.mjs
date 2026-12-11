import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { marked } from 'marked';

const config = JSON.parse(await readFile('scalar.config.json', 'utf8'));
const routes = Object.entries(config.navigation.routes);
const outputDir = 'dist';

for (const [route, entry] of routes) {
  const routeName = route.slice(1);
  const base = routeName ? '../' : './';
  const navigation = routes.map(([path, page]) => {
    const href = path === '/' ? base : `${base}${path.slice(1)}/`;
    const current = path === route ? ' aria-current="page"' : '';
    return `<a href="${href}"${current}>${page.title}</a>`;
  }).join('\n');
  const header = entry.type === 'openapi' ? '' : `<header class="site-header">
    <a class="site-title" href="${base}">${config.info.title}</a>
    <nav aria-label="Documentation">${navigation}</nav>
  </header>`;

  let content;
  if (entry.type === 'openapi') {
    content = `<main id="reference"></main>
<script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.87.0"></script>
<script>
  Scalar.createApiReference('#reference', {
    url: ${JSON.stringify(`${base}${entry.filepath}`)},
    defaultOpenAllTags: false,
    defaultOpenFirstTag: false,
    expandAllModelSections: false,
    hideTestRequestButton: true,
    agent: { disabled: true }
  });
</script>`;
  } else {
    const markdown = await readFile(entry.filepath, 'utf8');
    const guide = (await marked.parse(markdown))
      .replace(/href="\/"/g, `href="${base}"`)
      .replace(/href="\/(?!\/)([\w-]+)"/g, `href="${base}$1/"`);
    content = `<main class="guide">${guide}</main>`;
  }

  const output = join(outputDir, routeName, 'index.html');
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${entry.title} | ${config.info.title}</title>
  <link rel="stylesheet" href="${base}styles.css">
</head>
<body>
  ${header}
  ${content}
</body>
</html>
`);
}

await copyFile('openapi.yaml', join(outputDir, 'openapi.yaml'));
await copyFile('styles.css', join(outputDir, 'styles.css'));
await writeFile(join(outputDir, 'health.json'), '{"status":"UP"}\n');

const legacyReference = join(outputDir, 'api');
await mkdir(legacyReference, { recursive: true });
await writeFile(join(legacyReference, 'index.html'), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Tanmia POS API Reference</title>
  <script>location.replace('../' + location.hash);</script>
</head>
<body><a href="../">Open the API reference</a></body>
</html>
`);
