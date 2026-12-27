import assert from 'node:assert/strict';
import { classifyPackChange, cleanPackSize, hasPackConflict, matchPackRows, samePackSize } from '../src/utils/packSizeImport';
import type { Product } from '../src/types';
import { normalizeAliasValue } from '../src/utils/productAliases';

const product = (id: string, tradeName: string, extra: Partial<Product> = {}): Product => ({
  id, tradeName, normalizedName: tradeName.toLowerCase(), form: '', strength: '', manufacturer: '', category: 'عام', activeIngredientId: '', ...extra,
});

assert.equal(cleanPackSize('  ٢٠   TAB '), '20 TAB');
assert.equal(samePackSize('20 TAB', '20 tablets'), true);
assert.equal(samePackSize('20 TAB', '30 TAB'), false);
assert.equal(classifyPackChange('', '20 TAB'), 'new');
assert.equal(classifyPackChange('20 tab', '20 TAB'), 'same');
assert.equal(classifyPackChange('10 tab', '20 TAB'), 'different');

const catalog = [
  product('p1', 'Duphalac', { strength: '667gm/L', form: 'شراب' }),
  product('p2', 'Dosin', { strength: '4mg', form: 'أقراص' }),
  product('p3', 'Acyclovir', { strength: '5%', form: 'كريم' }),
];
const rows = [
  { index: 0, rowNumber: 2, name: 'Duphalac 667GM/L SYR', unit: '200 ml' },
  { index: 1, rowNumber: 3, name: 'DOSIN 4 MG TAB', unit: '20 TAB' },
  { index: 2, rowNumber: 4, name: 'ZZZ unknown thing', unit: '10' },
];
const result = matchPackRows(rows, catalog);
assert.ok(result[0].productId === 'p1' || result[0].suggestionIds.includes('p1'));
assert.equal(result[1].productId, 'p2');
assert.equal(result[2].productId, '');
assert.equal(result[2].status, 'none');
assert.equal(hasPackConflict(['20 TAB', '20 F.C TAB']), false);
assert.equal(hasPackConflict(['24 F.C TAB', '48 F.C TAB']), true);
const remembered = matchPackRows([{ index: 0, rowNumber: 2, name: 'ZZZ unknown thing', unit: '10' }], catalog, [
  { id: 'a1', supplierId: '*', scope: 'global', productId: 'p3', rawName: 'ZZZ unknown thing', normalizedName: normalizeAliasValue('ZZZ unknown thing'), identityKey: 'k', createdAt: '', createdByUid: '' },
]);
assert.equal(remembered[0].productId, 'p3');
assert.equal(remembered[0].matchedBy, 'alias');
console.log('packSizeImport tests passed');
