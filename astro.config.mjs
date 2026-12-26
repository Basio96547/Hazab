import { writeFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import oldLinks from './src/content/old-links.json' with { type: 'json' };

/** العنوان الواحد كما قد يُكتب: `/x/` و`/x` و`/x/index.html`. */
const spellings = (path) => (path.endsWith('/') ? [path, path.slice(0, -1), `${path}index.html`] : [path]).filter(Boolean);

/** ملف `_redirects` تنفّذه Cloudflare قبل كود السيرفر، فتعمل الروابط القديمة ولو انتهى حد الطلبات اليومي. */
const redirects = {
  name: 'redirects',
  hooks: {
    'astro:build:done': ({ dir, pages }) => {
      const own = pages.map(({ pathname }) => `/${pathname}`).filter((path) => path.endsWith('/') && path !== '/404/');
      const lines = [
        ...own.flatMap((path) => spellings(path).filter((typed) => typed !== path).map((typed) => [typed, path])),
        ...Object.entries(oldLinks).flatMap(([old, now]) => spellings(old).map((typed) => [typed, now])),
      ];
      writeFileSync(new URL('_redirects', dir), lines.map((line) => `${line.join(' ')} 301\n`).join(''));
    },
  },
};

export default defineConfig({
  site: 'https://saudi-fireworks.com',
  trailingSlash: 'always',
  integrations: [redirects],
  // يحفظ المسافة بين كلمتين في وسمين متجاورين؛ الإعداد الافتراضي يحذفها
  compressHTML: true,
  devToolbar: { enabled: false },
  // ملفات البارود يُحمَّل بعضها من بعض بمسار نسبي، فتعمل داخل مجلد على GitHub أيضاً
  vite: { experimental: { renderBuiltUrl: (_, { hostType }) => (hostType === 'js' ? { relative: true } : undefined) } },
});
