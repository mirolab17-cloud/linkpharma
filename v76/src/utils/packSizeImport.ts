import { Product, ProductAlias } from '../types';
import { normalizeAliasValue } from './productAliases';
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

/** صفوف تستهدف نفس الصنف بوحدات مختلفة فعلاً (20 TAB و20 F.C TAB تُعدّان نفس العبوة). */
export function hasPackConflict(units: string[]): boolean {
  for (let i = 0; i < units.length; i += 1) for (let j = i + 1; j < units.length; j += 1) if (!samePackSize(units[i], units[j])) return true;
  return false;
}

/**
 * نفس محرك المطابقة المستخدم في استيراد الأسعار (اسم، هوية، تقريبي) لكن بالاسم فقط حتى لا تُستبعد الأصناف بسبب عبوتها القديمة.
 * الأسماء المحفوظة سابقاً في القاموس العام تُطابَق أولاً (ربط مرة واحدة ويُتذكَّر).
 */
export function matchPackRows(rows: PackRow[], products: Product[], aliases: ProductAlias[] = []): PackAutoMatch[] {
  const matcher = new ProductMatcher(products);
  const productIds = new Set(products.map((product) => product.id));
  const aliasTarget = new Map<string, string>();
  aliases.forEach((alias) => {
    if ((alias.scope === 'global' || alias.supplierId === '*') && productIds.has(alias.productId)) aliasTarget.set(alias.normalizedName, alias.productId);
  });
  return rows.map((row) => {
    const remembered = aliasTarget.get(normalizeAliasValue(row.name));
    if (remembered) return { row, status: 'exact', productId: remembered, suggestionIds: [], matchedBy: 'alias' };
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
