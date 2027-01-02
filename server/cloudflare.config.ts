import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from './index.ts' with { type: 'cf-worker' };

/**
 * الصفحات والملفات والروابط القديمة تعطيها Cloudflare مباشرة بلا حد يومي. كود السيرفر يعمل لما ليس ملفاً:
 * النماذج والمقاطع والعناوين غير الموجودة، ولصفحة 404 نفسها كي تصل بحالتها الصحيحة،
 * ولملفي توثيق جوجل لأن Cloudflare تحذف ‎.html من العنوان وجوجل يطلبه كاملاً.
 */
export default defineConfig({
  worker: {
    name: 'hazab',
    entrypoint,
    compatibilityDate: '2026-12-17',
    workersDev: false,
    previewUrls: false,
    observability: { enabled: true },
    assets: { runWorkerFirst: ['/404', '/404/', '/404.html', '/google*'] },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: 'hazab-reviews' }),
      VIDEOS: bindings.r2({ name: 'saudi-fireworks-videos' }),
      EMAIL: bindings.sendEmail(),
      IP_HASH_SECRET: bindings.secret(),
    },
  },
});
