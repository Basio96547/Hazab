/** يشعل الصفحة بعد أن يكتمل تحميلها، فلا يزاحم البارود النص والصور. */
const root = document.documentElement;

async function start(): Promise<void> {
  const header = document.querySelector<HTMLElement>('[data-art]');
  try {
    if (document.querySelector('[data-powder]')) await (await import('./stage')).Stage.light();
    else if (header) (await import('./header')).lightHeader(header);
  } catch (error) {
    root.classList.remove('live');
    console.warn('powder:', error);
  }
  if (!root.classList.contains('live')) return;
  // اليد زيادة: عطلها لا يوقف ما رُسم
  window.setTimeout(() => void import('./hand').then(({ lendHand }) => lendHand()).catch((error: unknown) => console.warn('powder:', error)), 900);
}

// `live` يضعه سكربت الرأس لمن يستطيع جهازه الرسم ولم يطلب تقليل الحركة ولا توفير البيانات
if (root.classList.contains('live')) {
  if (document.readyState === 'complete') void start();
  else addEventListener('load', () => void start(), { once: true });
}

export {};
