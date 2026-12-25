import { url } from './schema/company';

/** نص داخل وسم XML أو سمة فيه. */
export const xml = (text: string): string => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
export const link = (path: string): string => xml(url(path));
export const file = (body: string): Response => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
