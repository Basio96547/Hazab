/**
 * يجهّز نسخة المتابعة على GitHub Pages من البناء نفسه، ولا يُستعمل في الموقع الحقيقي:
 * لا يصح أن تفهرسها جوجل، وبعض صفحاتها لم يُبنَ بعد. ومسارات الملفات تصير نسبية إلى
 * الصفحة نفسها، فتعمل على عنوان GitHub (داخل مجلد باسم المستودع) وعلى نطاق خاص معاً.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = 'dist';
const live = 'https://saudi-fireworks.com';
const [owner, repository] = (process.env.GITHUB_REPOSITORY ?? 'Basio96547/Hazab').split('/');
// صفحة 404 تظهر على أي مسار، فلا يصح فيها مسار نسبي
const home = `https://${owner.toLowerCase()}.github.io/${repository}/`;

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
      .replace(/(\s(?:href|src|data-photo|data-wide|data-tall)=")(\/[^"]*)/g, (_, start, target) => start + move(target))
      .replace(/(\ssrcset=")([^"]+)/g, (_, start, set) => start + set.replace(/(^|,\s*)(\/\S+)/g, (__, gap, target) => gap + move(target)));
  }
  text = text.replace(/(url\(["']?)(\/[^"')]+)/g, (_, start, target) => start + move(target));
  writeFileSync(path, text);
}
console.log('نسخة المتابعة جاهزة للنشر');
