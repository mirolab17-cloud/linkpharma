import { Product } from '../types';
import { ProductMatcher } from './fuzzyMatch';
import { convertArabicNumerals } from './arabicNormalize';
import { normalizeForMatch } from './productIdentity';

export interface PackRow { index: number; rowNumber: number; name: string; unit: string }

export interface PackAutoMatch {
  row: PackRow;
  status: 'exact' | 'fuzzy' | 'none';
  productId: string;
  suggestionIds: string[];
  matchedBy?: string;
}

export type PackChange = 'new' | 'same' | 'different';

/** ينظف نص الوحدة القادم من الملف دون تغيير معناه. */
export function cleanPackSize(value: unknown): string {
  return convertArabicNumerals(String(value ?? '')).replace(/\s+/g, ' ').trim();
}

const numbersOf = (value: string) => (normalizeForMatch(value).match(/\d+(?:\.\d+)?/g) || []).join('/');

/** 20 TAB = 20 tablets؛ نعتبرهما نفس العبوة إذا تطابقت الأرقام أو النص بعد التطبيع. */
export function samePackSize(a: string, b: string): boolean {
  const left = normalizeForMatch(a);
  const right = normalizeForMatch(b);
  if (!left || !right) return false;
  if (left === right) return true;
  const leftNums = numbersOf(a);
  return Boolean(leftNums) && leftNums === numbersOf(b);
}

export function classifyPackChange(current: string, next: string): PackChange {
  const before = cleanPackSize(current);
  if (!before) return 'new';
  return samePackSize(before, next) ? 'same' : 'different';
}

/** نفس محرك المطابقة المستخدم في استيراد الأسعار (اسم، هوية، تقريبي) لكن بالاسم فقط حتى لا تُستبعد الأصناف بسبب عبوتها القديمة. */
export function matchPackRows(rows: PackRow[], products: Product[]): PackAutoMatch[] {
  const matcher = new ProductMatcher(products);
  return rows.map((row) => {
    const result = matcher.match(row.name);
    return {
      row,
      status: result.status,
      productId: result.status === 'exact' && result.matchedProduct ? result.matchedProduct.id : '',
      suggestionIds: result.suggestions.map((item) => item.product.id),
      matchedBy: result.matchedBy,
    };
  });
}
