/**
 * من ترك الصفحة مفتوحة ورجع إليها يجد آخر نسخة: تُقارن بالتي على الموقع، وتُفتح من جديد إن تغيّرت. لا تُفتح
 * وهو يكتب أو يشاهد شيئاً، ولا مرتين من أجل النسخة نفسها.
 */
const REST = 30_000;
const KEY = 'fresh';
/** سطر الإحصائيات تضيفه Cloudflare حين تُفتح الصفحة، ولا تضيفه حين تُطلب من هنا */
const NOT_OURS = /<script[^>]*(?:cloudflareinsights\.com|\/cdn-cgi\/)[^>]*><\/script>|\s+/g;

let mine = '';
let typed = false;
let asked = Date.now();

async function read(cache: RequestCache): Promise<string> {
  const reply = await fetch(location.pathname, { cache }).catch(() => undefined);
  return reply?.ok && !reply.redirected ? (await reply.text()).replace(NOT_OURS, '') : '';
}
async function short(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].slice(0, 8).join('.');
}
const busy = (): boolean =>
  typed || Boolean(document.fullscreenElement ?? document.querySelector('dialog[open]')) || [...document.querySelectorAll('video')].some(({ paused, muted }) => !paused && !muted);

async function check(): Promise<void> {
  if (document.hidden || !mine || Date.now() - asked < REST) return;
  asked = Date.now();
  const now = await read('no-cache');
  if (!now || now === mine || busy()) return;
  const version = await short(now);
  try {
    if (sessionStorage.getItem(KEY) === version) return;
    sessionStorage.setItem(KEY, version);
  } catch {
    return; // بلا تخزين لا يُعرف هل فُتحت من أجلها من قبل
  }
  location.reload();
}

/** عامل خدمة قديم كان يحفظ الصفحات: يُزال ومعه ما حفظه. */
async function forget(): Promise<void> {
  for (const key of ['hazab_device_id', 'hazab_review_submitted', 'hz-fuse']) localStorage.removeItem(key);
  const worker = await navigator.serviceWorker?.getRegistration();
  if (!(await worker?.unregister())) return;
  for (const name of await caches.keys()) await caches.delete(name);
}

addEventListener('load', () => {
  // النسخة التي وصلت الزائر، من ذاكرة المتصفح بلا شبكة
  window.setTimeout(async () => (mine = await read('force-cache')), 2000);
  window.setTimeout(() => void forget().catch(() => undefined), 3000);
}, { once: true });
document.addEventListener('input', () => (typed = true), { passive: true });
document.addEventListener('visibilitychange', () => void check());
addEventListener('pageshow', ({ persisted }) => persisted && void check());
// صفحة قديمة طلبت ملفاً حذفته النسخة الجديدة
addEventListener('vite:preloadError', () => {
  asked = 0;
  void check();
});

export {};
