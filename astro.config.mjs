// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://cgpacalculatorai.com',
  adapter: cloudflare(),
  integrations: [
    sitemap({
      filter: (page) => {
        const url = new URL(page);
        const p = url.pathname;
        const manualUnis = ['anna', 'ktu', 'srm', 'vit', 'ipu', 'saveetha'];
        const isManualUni = manualUnis.some(u => p === '/' + u + '/' || p.startsWith('/' + u + '/'));
        if (p === '/404' || p === '/500' || p.startsWith('/status') || p.startsWith('/my-results') || p.startsWith('/request-college') || p.startsWith('/api/') || p === '/tools/ask' || p === '/tools/scanner' || p === '/tools/what-if' || isManualUni) {
          return false;
        }
        return true;
      },
      serialize(item) {
        const urlObj = new URL(item.url);
        // Handle root URL: remove trailing slash from the full URL
        if (urlObj.hostname === 'cgpacalculatorai.com' && urlObj.pathname === '/') {
          urlObj.pathname = '';
        } else if (urlObj.pathname.endsWith('/')) {
          urlObj.pathname = urlObj.pathname.slice(0, -1);
        }
        item.url = urlObj.toString();
        return item;
      }
    })
  ],
  vite: {
    plugins: [tailwindcss()]
  },
  // Ensure Astro does not add trailing slashes
  trailingSlash: 'never'
});