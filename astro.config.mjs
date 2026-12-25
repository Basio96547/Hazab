import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://saudi-fireworks.com',
  trailingSlash: 'always',
  // يحفظ المسافة بين كلمتين في وسمين متجاورين؛ الإعداد الافتراضي يحذفها
  compressHTML: true,
  devToolbar: { enabled: false },
  // ملفات البارود يُحمَّل بعضها من بعض بمسار نسبي، فتعمل داخل مجلد على GitHub أيضاً
  vite: { experimental: { renderBuiltUrl: (_, { hostType }) => (hostType === 'js' ? { relative: true } : undefined) } },
});
