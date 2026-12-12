import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { UploadCloud, Download, CheckCircle2, AlertTriangle, FileSpreadsheet, Undo2, Pencil, X, Search } from 'lucide-react';
import { getProducts, getGlobalProductAliases, saveGlobalProductAliasesBatch, updateProductsPackSizeBatch, rebuildCatalogSnapshots, PackSizeChange } from '../../services/dataStorage';
import { Product, ProductAlias } from '../../types';
import { findCatalogHeader } from '../../utils/catalogImport';
import { classifyPackChange, cleanPackSize, hasPackConflict, matchPackRows, PackRow } from '../../utils/packSizeImport';
import { normalizeArabic } from '../../utils/arabicNormalize';
import { SearchSelect } from '../../components/SearchSelect';
import { useToastStore } from '../../store/useToastStore';

const NAME_ALIASES = ['الاسم', 'اسم الصنف', 'إسم الصنف', 'الاسم التجاري', 'tradeName', 'productName', 'name', 'اسم'];
const UNIT_ALIASES = ['الوحدة', 'وحدة', 'حجم العبوة', 'عبوة', 'packSize', 'pack size', 'unit', 'pack'];
const PAGE_SIZE = 40;
const UNDO_KEY = 'linkpharma_packsize_last_batch';

type Filter = 'all' | 'apply' | 'review' | 'none' | 'different' | 'same';

const describe = (product?: Product) => product ? [product.strength, product.form, product.manufacturer].filter(Boolean).join(' · ') : '';

export const PackSizeUpdate: React.FC = () => {
  const { success, error } = useToastStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, any>[]>([]);
  const [fileName, setFileName] = useState('');
  const [nameCol, setNameCol] = useState('');
  const [unitCol, setUnitCol] = useState('');
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [applyOverrides, setApplyOverrides] = useState<Record<number, boolean>>({});
  const [overwrite, setOverwrite] = useState(false);
  const [aliases, setAliases] = useState<ProductAlias[]>([]);
  const [saveLinks, setSaveLinks] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastBatch, setLastBatch] = useState<PackSizeChange[]>(() => {
    try { return JSON.parse(localStorage.getItem(UNDO_KEY) || '[]'); } catch { return []; }
  });

  useEffect(() => {
    void getProducts().then(setProducts).catch(() => error('تعذر تحميل الأصناف.'));
    void getGlobalProductAliases().then(setAliases).catch(() => setAliases([]));
  }, []);

  const productById = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const productOptions = useMemo(() => products.map((product) => ({
    id: product.id,
    label: product.tradeName,
    subLabel: [product.strength, product.form, product.packSize, product.manufacturer].filter(Boolean).join(' · '),
  })), [products]);

  const headers = useMemo(() => Object.keys(rawRows[0] || {}), [rawRows]);

  const rows: PackRow[] = useMemo(() => rawRows.flatMap((row, index) => {
    const name = String(row[nameCol] ?? '').replace(/\s+/g, ' ').trim();
    const unit = cleanPackSize(row[unitCol]);
    return name ? [{ index, rowNumber: index + 2, name, unit }] : [];
  }), [rawRows, nameCol, unitCol]);

  const autoMatches = useMemo(() => rows.length && products.length ? matchPackRows(rows, products, aliases) : [], [rows, products, aliases]);

  const items = useMemo(() => {
    const base = autoMatches.map((auto) => {
      const productId = auto.row.index in overrides ? overrides[auto.row.index] : auto.productId;
      const product = productId ? productById.get(productId) : undefined;
      const change = product && auto.row.unit ? classifyPackChange(product.packSize || '', auto.row.unit) : null;
      return { auto, productId, product, change, manual: auto.row.index in overrides };
    });
    // أكثر من صف يستهدف نفس الصنف بوحدات مختلفة = تعارض؛ لا يُعتمد تلقائياً.
    const units = new Map<string, string[]>();
    base.forEach((item) => {
      if (!item.productId || !item.auto.row.unit) return;
      units.set(item.productId, [...(units.get(item.productId) || []), item.auto.row.unit]);
    });
    return base.map((item) => {
      const conflict = Boolean(item.productId && hasPackConflict(units.get(item.productId) || []));
      const eligible = Boolean(item.product && item.auto.row.unit && (item.change === 'new' || item.change === 'different') && !conflict);
      const defaultApply = eligible && (item.change === 'new' || overwrite || item.manual);
      const apply = eligible && (item.auto.row.index in applyOverrides ? applyOverrides[item.auto.row.index] : defaultApply);
      return { ...item, conflict, eligible, apply };
    });
  }, [autoMatches, overrides, applyOverrides, overwrite, productById]);

  const counts = useMemo(() => ({
    all: items.length,
    apply: items.filter((item) => item.apply).length,
    review: items.filter((item) => !item.productId && item.auto.suggestionIds.length > 0).length,
    none: items.filter((item) => !item.productId && item.auto.suggestionIds.length === 0).length,
    different: items.filter((item) => item.change === 'different').length,
    same: items.filter((item) => item.change === 'same').length,
  }), [items]);

  const visible = useMemo(() => {
    const term = normalizeArabic(search);
    return items.filter((item) => {
      if (term && !normalizeArabic(item.auto.row.name).includes(term) && !normalizeArabic(item.product?.tradeName || '').includes(term)) return false;
      switch (filter) {
        case 'apply': return item.apply;
        case 'review': return !item.productId && item.auto.suggestionIds.length > 0;
        case 'none': return !item.productId && item.auto.suggestionIds.length === 0;
        case 'different': return item.change === 'different';
        case 'same': return item.change === 'same';
        default: return true;
      }
    });
  }, [items, filter, search]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const parsed = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' }) as Record<string, any>[];
      if (!parsed.length) { error('الملف لا يحتوي على صفوف بيانات.'); return; }
      const cols = Object.keys(parsed[0]);
      setNameCol(findCatalogHeader(cols, NAME_ALIASES) || cols[0] || '');
      setUnitCol(findCatalogHeader(cols, UNIT_ALIASES) || (cols[1] ?? ''));
      setRawRows(parsed);
      setFileName(file.name);
      setOverrides({}); setApplyOverrides({}); setEditing(null); setFilter('all'); setSearch(''); setPage(1);
      setProducts(await getProducts());
    } catch (exception: any) {
      error(`تعذر قراءة الملف: ${exception?.message || 'خطأ غير معروف'}`);
    } finally {
      event.target.value = '';
    }
  };

  const setProductFor = (rowIndex: number, productId: string) => {
    setOverrides((current) => ({ ...current, [rowIndex]: productId }));
    setApplyOverrides((current) => { const next = { ...current }; delete next[rowIndex]; return next; });
    setEditing(null);
  };

  const finish = async (message: string) => {
    try { await rebuildCatalogSnapshots(); } catch (snapshotError) { console.warn('Catalog snapshot rebuild deferred:', snapshotError); }
    setProducts(await getProducts());
    success(message);
  };

  const commit = async () => {
    const updates = items.filter((item) => item.apply && item.productId).map((item) => ({ id: item.productId, packSize: item.auto.row.unit }));
    if (!updates.length) { error('لا توجد صفوف معتمدة للتحديث.'); return; }
    setBusy(true);
    try {
      const changes = await updateProductsPackSizeBatch(updates);
      let linked = 0;
      if (saveLinks) {
        const links = items.filter((item) => item.manual && item.productId).map((item) => ({ productId: item.productId, rawName: item.auto.row.name }));
        if (links.length) {
          const outcome = await saveGlobalProductAliasesBatch(links).catch(() => null);
          linked = outcome?.saved || 0;
        }
      }
      setLastBatch(changes);
      try { localStorage.setItem(UNDO_KEY, JSON.stringify(changes)); } catch { /* التخزين المحلي اختياري */ }
      setRawRows([]); setOverrides({}); setApplyOverrides({}); setFileName('');
      await finish(`تم تحديث حجم العبوة لـ ${changes.length} صنف${linked ? `، وحُفظ ${linked} ربط في القاموس` : ''}. يمكنك التراجع.`);
      void getGlobalProductAliases().then(setAliases).catch(() => undefined);
    } catch (exception: any) {
      error(`فشل التحديث: ${exception?.message || 'خطأ غير معروف'}`);
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    if (!lastBatch.length) return;
    setBusy(true);
    try {
      await updateProductsPackSizeBatch(lastBatch.map((change) => ({ id: change.id, packSize: change.before })));
      setLastBatch([]);
      try { localStorage.removeItem(UNDO_KEY); } catch { /* اختياري */ }
      await finish('تم التراجع عن آخر تحديث.');
    } catch (exception: any) {
      error(`فشل التراجع: ${exception?.message || 'خطأ غير معروف'}`);
    } finally {
      setBusy(false);
    }
  };

  const download = (data: Record<string, unknown>[], name: string) => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data), 'Sheet1');
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(new Blob([XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })]));
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  };

  const exportReview = () => download(items.map((item) => ({
    'الاسم في الملف': item.auto.row.name,
    'الوحدة الجديدة': item.auto.row.unit,
    'الصنف المطابق': item.product?.tradeName || '',
    'العبوة الحالية': item.product?.packSize || '',
    'الحالة': item.apply ? 'سيُحدَّث' : item.conflict ? 'تعارض' : item.change === 'same' ? 'بدون تغيير' : !item.productId ? 'غير مطابق' : 'غير معتمد',
  })), 'packsize-review.xlsx');

  const tabs: Array<{ key: Filter; label: string }> = [
    { key: 'all', label: 'الكل' },
    { key: 'apply', label: 'سيُحدَّث' },
    { key: 'review', label: 'يحتاج مراجعة' },
    { key: 'none', label: 'غير موجود' },
    { key: 'different', label: 'يختلف عن الحالي' },
    { key: 'same', label: 'بدون تغيير' },
  ];

  return <div dir="rtl" className="space-y-5 pb-16">
    <header className="rounded-3xl bg-gradient-to-br from-[#0f9d7a] to-[#073b4c] p-6 text-white">
      <p className="text-xs font-bold text-emerald-100">كتالوج فارما لينك</p>
      <h1 className="mt-2 text-2xl font-black">تحديث حجم العبوة من ملف</h1>
      <p className="mt-2 text-sm text-white/80">ارفع ملفاً فيه عمود الاسم وعمود الوحدة. تتم المطابقة تلقائياً مثل استيراد الأسعار، وتراجع وتغيّر أي ربط قبل الاعتماد.</p>
    </header>

    <section className="rounded-2xl border bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded-xl bg-[#0f9d7a] px-4 py-3 text-xs font-bold text-white"><UploadCloud className="ml-1 inline w-4" /> رفع Excel / CSV<input hidden type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} /></label>
        <button type="button" onClick={() => download([{ 'الاسم': 'Augmentin 1gm tab', 'الوحدة': '14 TAB' }], 'packsize-template.xlsx')} className="rounded-xl border px-4 py-3 text-xs font-bold"><Download className="ml-1 inline w-4" /> تحميل القالب</button>
        {fileName && <span className="text-xs text-slate-500"><FileSpreadsheet className="ml-1 inline w-4" />{fileName}</span>}
        {lastBatch.length > 0 && <button type="button" disabled={busy} onClick={undo} className="mr-auto rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800 disabled:opacity-50"><Undo2 className="ml-1 inline w-4" /> تراجع عن آخر تحديث ({lastBatch.length})</button>}
      </div>
      <p className="mt-3 text-xs text-slate-500">عمودان فقط: «الاسم» و«الوحدة» (مثل 20 TAB أو 120 ML). يُحدَّث حقل حجم العبوة فقط ولا يُغيَّر أي حقل آخر.</p>
    </section>

    {rawRows.length > 0 && <>
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-emerald-950">عمود الاسم<select value={nameCol} onChange={(event) => setNameCol(event.target.value)} className="mt-1 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-normal">{headers.map((header) => <option key={header} value={header}>{header}</option>)}</select></label>
          <label className="text-xs font-bold text-emerald-950">عمود الوحدة<select value={unitCol} onChange={(event) => setUnitCol(event.target.value)} className="mt-1 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-normal">{headers.map((header) => <option key={header} value={header}>{header}</option>)}</select></label>
        </div>
        <label className="mt-3 flex items-center gap-2 text-xs font-bold text-emerald-950"><input type="checkbox" checked={overwrite} onChange={(event) => setOverwrite(event.target.checked)} /> استبدال العبوة الحالية إذا كانت مختلفة (الافتراضي: ملء الفارغ فقط)</label>
        <label className="mt-2 flex items-center gap-2 text-xs font-bold text-emerald-950"><input type="checkbox" checked={saveLinks} onChange={(event) => setSaveLinks(event.target.checked)} /> حفظ الروابط اليدوية في قاموس الأسماء ليُتعرَّف عليها تلقائياً في المرات القادمة</label>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {tabs.map((tab) => <button key={tab.key} type="button" onClick={() => { setFilter(tab.key); setPage(1); }} className={`rounded-xl px-3 py-2 text-xs font-bold ${filter === tab.key ? 'bg-[#0f9d7a] text-white' : 'border bg-white'}`}>{tab.label} ({counts[tab.key]})</button>)}
          <div className="relative mr-auto min-w-[180px]"><Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="بحث بالاسم..." className="w-full rounded-xl border py-2 pr-9 pl-3 text-xs" /></div>
        </div>

        <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-right text-xs">
          <thead><tr className="border-b bg-slate-50"><th className="p-2 w-10">✓</th><th className="p-2">الاسم في الملف</th><th className="p-2">الوحدة الجديدة</th><th className="p-2 min-w-[260px]">الصنف المطابق</th><th className="p-2">العبوة الحالية</th><th className="p-2">الحالة</th></tr></thead>
          <tbody>{pageItems.map((item) => {
            const rowIndex = item.auto.row.index;
            const suggestions = item.productId ? [] : item.auto.suggestionIds.map((id) => productById.get(id)).filter((p): p is Product => Boolean(p));
            return <tr key={rowIndex} className="border-b align-top">
              <td className="p-2"><input type="checkbox" disabled={!item.eligible} checked={item.apply} onChange={(event) => setApplyOverrides((current) => ({ ...current, [rowIndex]: event.target.checked }))} /></td>
              <td className="p-2 font-bold" dir="ltr">{item.auto.row.name}<span className="block font-normal text-[10px] text-slate-400">صف {item.auto.row.rowNumber}</span></td>
              <td className="p-2 font-bold text-[#0f9d7a]" dir="ltr">{item.auto.row.unit || <span className="font-normal text-slate-400">— بلا وحدة</span>}</td>
              <td className="p-2">
                {editing === rowIndex
                  ? <div className="flex items-start gap-1"><div className="flex-1"><SearchSelect placeholder="ابحث واربط بصنف..." options={productOptions} value={item.productId || ''} onChange={(id) => setProductFor(rowIndex, id)} /></div><button type="button" onClick={() => setEditing(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="إغلاق"><X className="h-4 w-4" /></button></div>
                  : <div className="space-y-1.5">
                    {item.product
                      ? <div className="flex items-start justify-between gap-2 rounded-lg bg-emerald-50/70 px-2 py-1.5"><div className="min-w-0"><span className="block truncate font-bold text-[#0f9d7a]" dir="ltr">{item.product.tradeName}</span><span className="block text-[10px] text-slate-500">{describe(item.product) || 'بيانات الهوية غير مكتملة'}{item.manual ? ' · ربط يدوي' : item.auto.matchedBy ? ' · تلقائي' : ''}</span></div><div className="flex shrink-0 gap-1"><button type="button" onClick={() => setEditing(rowIndex)} className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-[#0f9d7a]" title="تغيير الصنف"><Pencil className="h-3.5 w-3.5" /></button><button type="button" onClick={() => setProductFor(rowIndex, '')} className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-rose-600" title="إلغاء الربط"><X className="h-3.5 w-3.5" /></button></div></div>
                      : <button type="button" onClick={() => setEditing(rowIndex)} className="rounded-lg border border-dashed px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:border-[#0f9d7a] hover:text-[#0f9d7a]">ربط يدوي بصنف</button>}
                    {suggestions.length > 0 && <div className="space-y-1"><p className="text-[10px] text-amber-700">اقتراحات (اضغط لاعتماد الربط):</p>{suggestions.map((product) => <button key={product.id} type="button" onClick={() => setProductFor(rowIndex, product.id)} className="block w-full rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-right hover:bg-amber-100"><span className="block truncate font-bold" dir="ltr">{product.tradeName}</span><span className="block text-[10px] text-slate-500">{[describe(product), product.packSize].filter(Boolean).join(' · ')}</span></button>)}</div>}
                  </div>}
              </td>
              <td className="p-2" dir="ltr">{item.product?.packSize || <span className="text-slate-400">—</span>}</td>
              <td className="p-2 font-bold">
                {!item.productId ? <span className="text-rose-600"><AlertTriangle className="ml-1 inline w-4" />{suggestions.length ? 'اختر من الاقتراحات' : 'غير موجود'}</span>
                  : !item.auto.row.unit ? <span className="text-slate-500">بلا وحدة في الملف</span>
                  : item.conflict ? <span className="text-amber-700"><AlertTriangle className="ml-1 inline w-4" />تعارض: صفوف بوحدات مختلفة لنفس الصنف</span>
                  : item.change === 'same' ? <span className="text-slate-500">بدون تغيير</span>
                  : item.change === 'different' ? <span className="text-amber-700">{item.apply ? 'سيُستبدل' : 'يختلف — غير معتمد'}</span>
                  : <span className="text-emerald-600"><CheckCircle2 className="ml-1 inline w-4" />{item.apply ? 'سيُملأ' : 'غير معتمد'}</span>}
              </td>
            </tr>;
          })}</tbody>
        </table></div>
        {visible.length === 0 && <p className="py-8 text-center text-xs text-slate-400">لا توجد صفوف في هذا التصفية.</p>}

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>{visible.length} صف · صفحة {currentPage} من {totalPages}</span>
          <div className="flex gap-2"><button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">السابق</button><button type="button" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} className="rounded-lg border px-3 py-1.5 disabled:opacity-40">التالي</button></div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy || counts.apply === 0} onClick={commit} className="rounded-xl bg-[#0f9d7a] px-5 py-3 text-xs font-bold text-white disabled:opacity-50">{busy ? 'جاري التحديث...' : `اعتماد تحديث ${counts.apply} صنف`}</button>
          <button type="button" onClick={exportReview} className="rounded-xl border px-4 py-3 text-xs font-bold"><Download className="ml-1 inline w-4" /> تصدير المراجعة</button>
        </div>
      </section>
    </>}
  </div>;
};
