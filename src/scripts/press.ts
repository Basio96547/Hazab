/** Safari على الآيفون لا يرسم `:active` إلا في صفحة تستمع للمس. */
document.addEventListener('touchstart', () => {}, { passive: true });

export {};
