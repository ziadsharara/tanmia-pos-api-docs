import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { marked } from 'marked';
import { parse } from 'yaml';

const config = JSON.parse(await readFile('scalar.config.json', 'utf8'));
const spec = parse(await readFile('openapi.yaml', 'utf8'));
const routes = Object.entries(config.navigation.routes);
const outputDir = 'dist';
const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
const sectionPaths = new Map();
const slugify = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

for (const tag of spec.tags ?? []) sectionPaths.set(tag.name, {});

for (const [path, pathItem] of Object.entries(spec.paths)) {
  const sharedFields = Object.fromEntries(Object.entries(pathItem).filter(([key]) => !methods.includes(key)));
  for (const method of methods) {
    const operation = pathItem[method];
    if (!operation) continue;
    for (const tag of operation.tags?.length ? operation.tags : ['Other endpoints']) {
      if (!sectionPaths.has(tag)) sectionPaths.set(tag, {});
      const paths = sectionPaths.get(tag);
      paths[path] = { ...sharedFields, ...paths[path], [method]: operation };
    }
  }
}

const reserved = new Set([...routes.map(([route]) => route.slice(1)), 'api', 'introduction', 'models']);
const sections = [...sectionPaths].filter(([, paths]) => Object.keys(paths).length).map(([title, paths]) => {
  const slug = slugify(title) || 'section';
  let route = slug;
  for (let suffix = 2; reserved.has(route); suffix++) route = `${slug}-${suffix}`;
  reserved.add(route);
  return [`/${route}`, { title, tag: title, paths }];
});
const introduction = routes.find(([route]) => route === '/');
const models = ['/models', { title: 'Models', paths: {} }];
const navigationRoutes = [introduction, ...sections, models];
const legacySections = Object.fromEntries(sections.map(([route, entry]) => [slugify(entry.tag), `${route.slice(1)}/`]));

for (const [route, entry] of [...routes, ...sections, models]) {
  const routeName = route.slice(1);
  const base = routeName ? '../' : './';
  const navigation = navigationRoutes.map(([path, page]) => {
    const href = path === '/' ? base : `${base}${path.slice(1)}/`;
    const current = path === route ? ' aria-current="page"' : '';
    return `<a href="${href}"${current}>${page.title}</a>`;
  }).join('\n');
  const output = join(outputDir, routeName, 'index.html');
  await mkdir(dirname(output), { recursive: true });

  let content;
  if (entry.paths) {
    const { description, ...sectionInfo } = spec.info;
    const sectionSpec = {
      ...spec,
      info: { ...sectionInfo, title: entry.title },
      paths: entry.paths,
      tags: entry.tag ? [{ name: entry.tag, ...spec.tags?.find((tag) => tag.name === entry.tag) }] : [],
    };
    await writeFile(join(dirname(output), 'openapi.json'), JSON.stringify(sectionSpec));
    content = `<main id="reference"></main>
<script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.87.0"></script>
<script>
  Scalar.createApiReference('#reference', {
    url: './openapi.json',
    showSidebar: false,
    hideModels: ${Boolean(entry.tag)},
    defaultOpenAllTags: true,
    expandAllModelSections: true,
    hideTestRequestButton: true,
    forceDarkModeState: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    agent: { disabled: true }
  });
</script>`;
  } else {
    const markdown = await readFile(entry.filepath, 'utf8');
    const source = route === '/' ? `# ${spec.info.title}\n\n${spec.info.description ?? ''}\n\n${markdown}` : markdown;
    const guide = (await marked.parse(source))
      .replace(/href="\/"/g, `href="${base}"`)
      .replace(/href="\/(?!\/)([\w-]+)"/g, `href="${base}$1/"`);
    content = `<main class="guide">${guide}</main>`;
  }

  await writeFile(output, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${entry.title} | ${config.info.title}</title>
  <link rel="stylesheet" href="${base}styles.css">
  ${route === '/' ? '<script src="./legacy-links.js"></script>' : ''}
</head>
<body class="documentation">
  <nav class="section-navigation" aria-label="Documentation sections">${navigation}</nav>
  ${content}
</body>
</html>
`);
}

await copyFile('openapi.yaml', join(outputDir, 'openapi.yaml'));
await copyFile('styles.css', join(outputDir, 'styles.css'));
await writeFile(join(outputDir, 'health.json'), '{"status":"UP"}\n');
await writeFile(join(outputDir, 'legacy-links.js'), `const hash = location.hash;
const tag = hash.match(/^#tag\/([^/]+)/)?.[1];
const route = /^#models?(?:\/|$)/.test(hash) ? 'models/' : ${JSON.stringify(legacySections)}[tag];
if (route) location.replace('./' + route + hash);
`);

for (const route of ['api', 'introduction']) {
  const legacyPage = join(outputDir, route);
  await mkdir(legacyPage, { recursive: true });
  await writeFile(join(legacyPage, 'index.html'), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Tanmia POS API Reference</title>
  <script>location.replace('../' + location.hash);</script>
</head>
<body><a href="../">Open the API reference</a></body>
</html>
`);
}
