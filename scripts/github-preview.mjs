/**
 * يجهّز نسخة المتابعة على GitHub Pages من البناء نفسه، ولا يُستعمل في الموقع الحقيقي:
 * الموقع هناك داخل مجلد باسم المستودع، ولا يصح أن تفهرسه جوجل، وبعض صفحاته لم يُبنَ بعد.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = 'dist';
const folder = `/${process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'Hazab'}`;
const live = 'https://saudi-fireworks.com';

const built = (path) => {
  const clean = path.split(/[?#]/)[0];
  return existsSync(join(root, clean, clean.endsWith('/') ? 'index.html' : ''));
};
const move = (path) => (built(path) ? folder + path : live + path);

for (const file of readdirSync(root, { recursive: true })) {
  if (!/\.(html|css)$/.test(file)) continue;
  const path = join(root, file);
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
console.log(`جاهز للنشر تحت ${folder}/`);
