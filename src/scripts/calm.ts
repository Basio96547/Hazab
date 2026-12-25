/** زائر قلّل الحركة أو وفّر البيانات: تبقى له الصور الساكنة. */
const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };

export const calm = connection?.saveData === true || matchMedia('(prefers-reduced-motion: reduce)').matches;
