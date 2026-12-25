/** أسئلة «ما أنسب عرض لمناسبتك؟»: تُظهر سؤالاً بعد سؤال ثم التوصية، وتجهّز بها رسالة واتساب. */
const quiz = document.querySelector<HTMLElement>('[data-quiz]');
const steps = [...(quiz?.children ?? [])] as HTMLElement[];
const result = quiz?.querySelector<HTMLElement>('[data-result]');
const effects = JSON.parse(quiz?.dataset['quiz'] ?? '{}') as Record<string, string[]>;
const link = result?.querySelector('a');
const chat = link?.href;
let answers: HTMLButtonElement[] = [];

function show(step: HTMLElement | undefined): void {
  for (const each of steps) each.hidden = each !== step;
  (step === result ? result : step?.querySelector('button'))?.focus();
}
quiz?.addEventListener('click', ({ target }) => {
  const button = target instanceof Element ? target.closest('button') : null;
  if (!button) return;
  answers = 'again' in button.dataset ? [] : [...answers, button];
  const list = effects[answers.map(({ value }) => value).join(' ')];
  if (!list) return show(steps[answers.length]);
  const [occasion, place] = answers.map(({ dataset }) => dataset['said']);
  result?.querySelector('ul')?.replaceChildren(...list.map((name) => Object.assign(document.createElement('li'), { textContent: name })));
  if (link) link.href = `${chat}?text=${encodeURIComponent(`مرحباً، أبي استشارة لمناسبة (${occasion}) — الموقع ${place}، والمؤثرات المقترحة: ${list.join('، ')}`)}`;
  show(result ?? undefined);
});

export {};
