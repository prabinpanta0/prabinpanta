import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://prabinpanta.com.np',
  integrations: [
    svelte(),
    // The owner studio at /studio is hidden: keep it out of the sitemap.
    sitemap({ filter: (page) => !page.includes('/studio') }),
  ],
});
