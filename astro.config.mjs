import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://saudi-fireworks.com',
  trailingSlash: 'always',
  // يحفظ المسافة بين كلمتين في وسمين متجاورين؛ الإعداد الافتراضي يحذفها
  compressHTML: true,
  devToolbar: { enabled: false },
});
