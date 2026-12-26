/**
 * يجهّز نسخة المتابعة على GitHub Pages من البناء نفسه، ولا يُستعمل في الموقع الحقيقي:
 * لا يصح أن تفهرسها جوجل. ومسارات الملفات تصير نسبية إلى
 * الصفحة نفسها، فتعمل على عنوان GitHub (داخل مجلد باسم المستودع) وعلى نطاق خاص معاً.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = 'dist';
const live = 'https://saudi-fireworks.com';
const [owner, repository] = (process.env.GITHUB_REPOSITORY ?? 'Basio96547/Hazab').split('/');
// صفحة 404 تظهر على أي مسار، فلا يصح فيها مسار نسبي
const home = `https://${owner.toLowerCase()}.github.io/${repository}/`;

// المقاطع أكبر من أن تُحفظ في المستودع، والموقع لا يعطيها لصفحة من موقع آخر: تُنزَّل مرة وتُحفظ بين مرات النشر
const videos = JSON.parse(readFileSync('src/content/videos.json', 'utf8')).map(({ slug }) => `${slug}.mp4`);
mkdirSync('.videos', { recursive: true });
mkdirSync(join(root, 'assets/video'), { recursive: true });
await Promise.all(videos.map(async (name) => {
  const saved = join('.videos', name);
  try {
    // المحفوظ يُترك إن طابق حجمه الذي على الموقع، فيُستبدل مقطع تغيّر أو نُزّل ناقصاً
    const reply = await fetch(`${live}/assets/video/${name}`);
    const size = Number(reply.headers.get('content-length'));
    if (!reply.ok || !reply.headers.get('content-type')?.startsWith('video/')) throw new Error(`HTTP ${reply.status}`);
    if (size && existsSync(saved) && statSync(saved).size === size) await reply.body?.cancel();
    else {
      const film = Buffer.from(await reply.arrayBuffer());
      if (size && film.length !== size) throw new Error('نُزّل ناقصاً');
      writeFileSync(saved, film);
    }
    copyFileSync(saved, join(root, 'assets/video', name));
  } catch (error) {
    console.warn(`مقطع لن يعمل في نسخة المتابعة: ${name} (${error.message})`);
  }
}));

const built = (path) => {
  const clean = path.split(/[?#]/)[0];
  return existsSync(join(root, clean, clean.endsWith('/') ? 'index.html' : ''));
};

for (const file of readdirSync(root, { recursive: true })) {
  if (!/\.(html|css)$/.test(file)) continue;
  const path = join(root, file);
  const up = file === '404.html' ? home : '../'.repeat(file.split(/[\\/]/).length - 1) || './';
  const move = (target) => {
    if (!built(target)) return live + target;
    // متصفحات فتحت الموقع وقت ربطه بنطاق خاطئ حفظت تحويلاً دائماً لعنوان المجلد وحده
    return up + (/^\/(?=[?#]|$)/.test(target) ? `index.html${target.slice(1)}` : target.slice(1));
  };

  let text = readFileSync(path, 'utf8');
  if (file.endsWith('.html')) {
    text = text
      .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, nofollow">')
      .replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, '')
      .replace(/(\s(?:href|src|poster|data-photo|data-wide|data-tall)="|\sstyle="background-image:url\()(\/[^")]*)/g, (_, start, target) => start + move(target))
      .replace(/(\ssrcset=")([^"]+)/g, (_, start, set) => start + set.replace(/(^|,\s*)(\/\S+)/g, (__, gap, target) => gap + move(target)));
  }
  text = text.replace(/(url\(["']?)(\/[^"')]+)/g, (_, start, target) => start + move(target));
  writeFileSync(path, text);
}
console.log('نسخة المتابعة جاهزة للنشر');
