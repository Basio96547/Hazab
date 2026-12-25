/** يرفع أقرب المدن إلى الزائر إلى رأس القائمة، حسب مكان شبكته. إن تعذّر شيء بقيت القائمة كما هي. */
const box = document.querySelector<HTMLElement>('[data-near]');
const list = box?.querySelector('ul');
const status = box?.querySelector<HTMLElement>('[role="status"]');
/** أبعد من هذا زائر خارج المملكة، فلا معنى لاقتراح */
const FAR = 1200;

function distance([lat, lng]: [number, number], [lat2, lng2]: [number, number]): number {
  const angle = Math.PI / 180;
  const half = Math.sin(((lat2 - lat) * angle) / 2) ** 2 + Math.cos(lat * angle) * Math.cos(lat2 * angle) * Math.sin(((lng2 - lng) * angle) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(half));
}

async function suggest(): Promise<void> {
  const reply = await fetch(box?.dataset['near'] ?? '');
  if (!reply.ok || !list) return;
  const { lat, lng } = (await reply.json()) as { lat?: number; lng?: number };
  if (typeof lat !== 'number' || typeof lng !== 'number') return;
  const near = [...list.children]
    .filter((item) => item instanceof HTMLElement)
    .map((item) => ({ item, km: distance([lat, lng], JSON.parse(item.dataset['at'] ?? '[0,0]') as [number, number]) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 6);
  const [first] = near;
  if (!first || first.km > FAR) return;
  list.prepend(...near.map(({ item }) => item));
  for (const { item, km } of near) {
    const place = item.querySelector<HTMLElement>('[data-live]');
    if (place) place.dataset['live'] = km < 10 ? 'بالقرب منك' : `نحو ${Math.round(km / 10) * 10} كم`;
  }
  if (status) status.textContent = `الأقرب إليك: ${first.item.querySelector('strong')?.textContent}`;
}
// الاقتراح زيادة، فلا يُطلب قبل أن يصل الزائر إلى القائمة
if (box) {
  new IntersectionObserver(([entry], observer) => {
    if (!entry?.isIntersecting) return;
    observer.disconnect();
    suggest().catch(() => undefined);
  }, { rootMargin: '400px' }).observe(box);
}

export {};
