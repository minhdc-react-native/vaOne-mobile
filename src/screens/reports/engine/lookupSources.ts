/**
 * Nguồn dữ liệu cho ô chọn trong bộ lọc báo cáo — bám theo các combobox của web
 * vaOnline2026 (AccountCombobox, PartnerMultiSelect, ProductGroup..., BankAccount...):
 * danh mục đang sử dụng (isActive = true), tìm trên server bằng quickSearch.
 */
import { api } from '@/services/api/client';
import { accountService } from '@/services/accountService';
import { LOOKUP_PAGE_SIZE, lookupService } from '@/services/lookupService';
import { flattenAccountTree, getMaxAccountLevel } from '@/utils/accountTree';
import type { Account } from '@/types/account';
import type { FilterCondition } from '@/types/voucher';
import type { SelectItem } from '@/components/common';
import type { LookupSource, OptionSource } from './types';

const ACTIVE: FilterCondition = {
  id: 'isActiveId',
  columnName: 'isActive',
  columnType: 'bool',
  operator: '=',
  value: true,
  hidden: true,
};
const boolEq = (columnName: string): FilterCondition => ({
  id: `${columnName}Id`,
  columnName,
  columnType: 'bool',
  operator: '=',
  value: true,
});
const intEq = (columnName: string, value: number): FilterCondition => ({
  id: `${columnName}Id`,
  columnName,
  columnType: 'int',
  operator: '=',
  value,
});

type Page = { total: number; data: SelectItem[] };
const EMPTY: Page = { total: 0, data: [] };

/** Danh mục dạng trang: POST /api/app/<endpoint>/pages */
const pages =
  (
    endpoint: string,
    conditions: FilterCondition[] = [],
    map: (x: any) => SelectItem = x => ({
      id: x.id,
      code: x.code,
      name: x.name,
    }),
    sortColumn = 'code',
  ) =>
  (search: string, start: number): Promise<Page> =>
    api
      .post<{ total: number; data: any[] }>(`/api/app/${endpoint}/pages`, {
        start,
        count: LOOKUP_PAGE_SIZE,
        quickSearch: search,
        filterConditions: [ACTIVE, ...conditions],
        sorterConditions: [{ columnName: sortColumn, operator: 'asc' }],
      })
      .then(r => ({ total: r.total ?? 0, data: (r.data ?? []).map(map) }));

/** Danh mục dạng cây: POST /api/app/<endpoint>/tree -> trải phẳng, 1 trang */
const tree =
  (endpoint: string, conditions: FilterCondition[] = []) =>
  (search: string, start: number): Promise<Page> => {
    if (start > 0) {
      return Promise.resolve(EMPTY);
    }
    const flat = (nodes: any[] = []): any[] =>
      nodes.flatMap(n => [n, ...flat(n.children)]);
    return api
      .post<any[]>(`/api/app/${endpoint}/tree`, {
        quickSearch: search,
        filterConditions: [ACTIVE, ...conditions],
        sorterConditions: [],
      })
      .then(list => {
        const data = flat(list).map(x => ({
          id: x.id,
          code: x.code,
          name: x.name,
        }));
        return { total: data.length, data };
      });
  };

/** Tài khoản đang sử dụng thỏa điều kiện; id = mã tài khoản (web gửi mã) */
export const accountSource = (
  id: string,
  accept: (a: Account) => boolean = () => true,
): LookupSource => ({
  id: `account:${id}`,
  fetchPage: (search, start) =>
    start > 0
      ? Promise.resolve(EMPTY)
      : accountService
          .getTree({ quickSearch: search, activeOnly: true })
          .then(t => {
            const data = flattenAccountTree(t)
              .map(r => r.account)
              .filter(a => a.isActive !== false && accept(a))
              .map(a => ({ id: a.code, code: a.code, name: a.name }));
            return { total: data.length, data };
          }),
});

/** Toàn bộ tài khoản đang sử dụng (để gửi "tất cả tài khoản hợp lệ") */
export const fetchActiveAccounts = () =>
  accountService
    .getTree({ activeOnly: true })
    .then(t => flattenAccountTree(t).map(r => r.account));

/**
 * Bậc tài khoản 1..N theo độ sâu cây tài khoản đang sử dụng
 * (web: useGetLevelAccount — api/hooks/categories/useAccount.ts).
 */
export const accountLevelOptions: OptionSource = {
  id: 'accountLevel',
  fetch: () =>
    accountService.getTree({ activeOnly: true }).then(t =>
      Array.from({ length: getMaxAccountLevel(t) }, (_, i) => ({
        value: String(i + 1),
        labelKey: 'reports.filter.levelN',
        labelParams: { n: i + 1 },
      })),
    ),
};

export const startsWith =
  (...prefixes: string[]) =>
  (a: Account) =>
    prefixes.some(p => a.code.startsWith(p));

/** 0 tất cả, 1 khách hàng, 2 nhà cung cấp, 3 nhân viên (web: partnerType) */
export const partnerSource = (type: 0 | 1 | 2 | 3 = 0): LookupSource => ({
  id: `partner:${type}`,
  fetchPage: pages(
    'partner',
    type === 1
      ? [boolEq('isCustomer')]
      : type === 2
      ? [boolEq('isSupplier')]
      : type === 3
      ? [boolEq('isEmployee')]
      : [],
  ),
});

export const SOURCES = {
  product: { id: 'product', fetchPage: lookupService.products },
  warehouse: { id: 'warehouse', fetchPage: lookupService.warehouses },
  productGroup: { id: 'productGroup', fetchPage: tree('product-group') },
  partnerGroup: { id: 'partnerGroup', fetchPage: tree('partner-group') },
  department: { id: 'department', fetchPage: tree('department') },
  expense: { id: 'expense', fetchPage: tree('expense') },
  cashFlowItem: { id: 'cashFlowItem', fetchPage: tree('cash-flow-item') },
  trackCost: { id: 'trackCost', fetchPage: pages('track-cost') },
  currency: { id: 'currency', fetchPage: pages('currency') },
  /** Tài khoản ngân hàng: mã = số tài khoản (web: BankAccountCombobox) */
  bankAccount: {
    id: 'bankAccount',
    fetchPage: pages(
      'bank-account',
      [],
      x => ({ id: x.id, code: x.accountNumber, name: x.bankName ?? '' }),
      'accountNumber',
    ),
  },
} satisfies Record<string, LookupSource>;

/**
 * Mã thuế theo loại 1 bán ra / 2 mua vào; giá trị = mã
 * (web: TaxCategoryMultiSelect taxType, valueField "code").
 */
export const taxCategorySource = (taxType: 1 | 2): LookupSource => ({
  id: `taxCategory:${taxType}`,
  fetchPage: pages('tax-category', [
    { ...intEq('taxType', taxType), hidden: true },
  ]),
});

/** Loại tài sản theo kiểu 1 TSCĐ / 2 CCDC */
export const fixedAssetGroupSource = (type: 1 | 2): LookupSource => ({
  id: `fixedAssetGroup:${type}`,
  fetchPage: tree('fixed-asset-group', [intEq('type', type)]),
});

/** Tài sản / công cụ theo kiểu (sổ GTT/GTC) */
export const fixedAssetSource = (type: 1 | 2): LookupSource => ({
  id: `fixedAsset:${type}`,
  fetchPage: pages('fixed-asset-tools', [intEq('type', type)]),
});
