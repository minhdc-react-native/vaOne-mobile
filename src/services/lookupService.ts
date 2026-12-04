import type { FilterCondition, FilterPage } from '@/types/voucher';
import { accountService } from './accountService';
import { api } from './api/client';
import { flattenAccountTree } from '@/utils/accountTree';

/**
 * Tra cứu danh mục cho bộ chọn (combobox của web):
 * web: categories/warehouse.service.ts, categories/product.service.ts — filterXxx(search)
 * dùng defaultFilterPageActive (chỉ bản ghi đang sử dụng) + quickSearch.
 */
export interface LookupItem {
  id: string;
  code: string;
  name: string;
  unitCode?: string | null;
}

export interface LookupPage {
  total: number;
  data: LookupItem[];
}

const ACTIVE_ONLY: FilterCondition = {
  id: 'isActiveId',
  columnName: 'isActive',
  columnType: 'bool',
  operator: '=',
  value: true,
  hidden: true,
};

export const LOOKUP_PAGE_SIZE = 30;

const page = (search: string, start: number): FilterPage => ({
  start,
  count: LOOKUP_PAGE_SIZE,
  quickSearch: search,
  filterConditions: [ACTIVE_ONLY],
  sorterConditions: [{ columnName: 'code', operator: 'asc' }],
});

export const lookupService = {
  warehouses: (search: string, start: number) =>
    api.post<LookupPage>('/api/app/warehouse/pages', page(search, start)),
  products: (search: string, start: number) =>
    api.post<LookupPage>('/api/app/product/pages', page(search, start)),
};

/** Tiền tệ đang sử dụng (web: useGetCurrencyCombo — lấy hết, danh mục nhỏ) */
export interface Currency {
  id: string;
  code: string;
  name: string;
  exchangeRate?: number | null;
}

export const fetchActiveCurrencies = () =>
  api
    .post<{ total: number; data: Currency[] }>('/api/app/currency/pages', {
      start: 0,
      count: 500,
      quickSearch: '',
      filterConditions: [ACTIVE_ONLY],
      sorterConditions: [{ columnName: 'code', operator: 'asc' }],
    })
    .then(r => r.data ?? []);

/**
 * Bộ chọn tài khoản theo đầu mã (web: AccountCombobox filter { type: "list", values: "515" }).
 * Cây tài khoản nhỏ -> 1 trang, tìm trên server bằng quickSearch rồi lọc đầu mã.
 */
export const accountLookup =
  (prefixes: string[]) =>
  (search: string, start: number): Promise<LookupPage> =>
    start > 0
      ? Promise.resolve({ total: 0, data: [] })
      : accountService
          .getTree({ quickSearch: search, activeOnly: true })
          .then(tree => {
            const data = flattenAccountTree(tree)
              .map(r => r.account)
              .filter(a => prefixes.some(p => a.code.startsWith(p)))
              .map(a => ({ id: a.code, code: a.code, name: a.name }));
            return { total: data.length, data };
          });
