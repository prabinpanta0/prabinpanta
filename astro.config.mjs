import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';

// Old poem addresses (/poems/<date-number-slug>/) for poems that now
// live inside a collection redirect to their collection address
// (/collections/<collection>/<short-slug>/). Read from the poem files
// themselves at build time, so new poems get redirects automatically
// and standalone poems keep their /poems/<id>/ address untouched.
function poemRedirects() {
  const redirects = { '/graveyard': '/collections/graveyard-of-words' };
  let files = [];
  try {
    files = readdirSync('src/content/poems').filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'));
  } catch {
    return redirects;
  }
  for (const file of files) {
    const text = readFileSync(`src/content/poems/${file}`, 'utf8');
    const match = text.match(/^collection:\s*(\S+)\s*$/m);
    if (!match) continue;
    const collection = match[1].split('/').pop().replace(/\.ya?ml$/, '');
    const id = file.replace(/\.ya?ml$/, '');
    const segment = id.replace(/^\d{4}-\d{2}-\d{2}-(?:\d{3}-)?/, '') || id;
    redirects[`/poems/${id}`] = `/collections/${collection}/${segment}`;
  }
  return redirects;
}

export default defineConfig({
  site: 'https://prabinpanta.com.np',
  redirects: poemRedirects(),
  integrations: [
    svelte(),
    // The owner studio at /studio is hidden: keep it out of the sitemap.
    sitemap({ filter: (page) => !page.includes('/studio') }),
  ],
});
