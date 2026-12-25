/**
 * رقم الجوال كما يكتبه الناس: أرقام عربية أو فارسية من لوحة المفاتيح، ومسافات وأقواس، وعلامات اتجاه
 * خفية تأتي مع اللصق، وصفر بعد رمز الدولة. الناتج +9665XXXXXXXX للسعودي، أو null لما ليس رقماً.
 */
export function phone(typed: string): string | null {
  const digits = typed
    .normalize('NFKC')
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/[\s().\p{Dash}\p{Cf}]/gu, '')
    .replace(/^00/, '+');
  if (!/^\+?\d{7,15}$/.test(digits)) return null;
  const saudi = /^(?:\+?9660?|0)?(5\d{8})$/.exec(digits);
  if (saudi) return `+966${saudi[1]}`;
  return digits.startsWith('+') || digits.length < 11 ? digits : `+${digits}`;
}
