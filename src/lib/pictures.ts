import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export interface Picture {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const files = new Map<string, string[]>();

function list(folder: string): string[] {
  let names = files.get(folder);
  if (!names) {
    names = readdirSync(join('public', folder));
    files.set(folder, names);
  }
  return names;
}

/** النسخ الأصغر من صورة، كما هي على القرص: name-600.webp بجانب name.jpg. */
export function srcset({ src, width }: Picture): string | undefined {
  const folder = dirname(src);
  const name = src.slice(folder.length + 1, src.lastIndexOf('.'));
  const smaller = list(folder)
    .map((file) => ({ file, size: file.startsWith(`${name}-`) ? Number(/^\d+(?=\.webp$)/.exec(file.slice(name.length + 1))?.[0]) : NaN }))
    .filter(({ size }) => size > 0 && size < width)
    .sort((a, b) => a.size - b.size)
    .map(({ file, size }) => `${folder}/${file} ${size}w`);
  return smaller.length ? [...smaller, `${src} ${width}w`].join(', ') : undefined;
}
