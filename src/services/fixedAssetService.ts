import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import type { FixedAsset, FixedAssetVoucher, Page } from '@/types/fixedAsset';
import type { FilterCondition, FilterPage } from '@/types/voucher';
import { getTimeRange, TimeRangeKey } from '@/utils/timeRange';
import { buildDocumentFilters, DocumentQuery } from './documentFilters';
import type { DepreciationBody } from '@/screens/tools/depreciation/depreciationUtils';
import { api } from './api/client';

/**
 * Giống web:
 * - src/api/services/fixedAssetVoucher.service.ts (chứng từ tài sản / công cụ)
 * - src/api/services/fixedAssetTools.service.ts   (sổ tài sản / công cụ)
 */
export const fixedAssetVoucherService = {
  getPage: (filter: FilterPage) =>
    api.post<Page<FixedAssetVoucher>>(
      '/api/app/fixed-asset-voucher/pages',
      filter,
    ),
  getById: (id: string) =>
    api.get<FixedAssetVoucher>(`/api/app/fixed-asset-voucher/${id}`),
  delete: (id: string) =>
    api.delete<void>(`/api/app/fixed-asset-voucher/${id}`),
};

export const fixedAssetService = {
  getPage: (filter: FilterPage) =>
    api.post<Page<FixedAsset>>('/api/app/fixed-asset-tools/pages', filter),
  getById: (id: string) =>
    api.get<FixedAsset>(`/api/app/fixed-asset-tools/${id}`),
  delete: (id: string) => api.delete<void>(`/api/app/fixed-asset-tools/${id}`),
};

const PAGE_SIZE = 20;
const useOrgUnitId = () => useAuthStore(s => s.selectedOrgUnit?.id ?? null);

const nextPage = <T>(last: Page<T>, pages: Page<T>[]) => {
  const loaded = pages.reduce((n, p) => n + (p.data?.length ?? 0), 0);
  return (last.data?.length ?? 0) > 0 && loaded < last.total
    ? loaded
    : undefined;
};

// ---------------- Chứng từ tài sản / công cụ

const VOUCHER_SORTERS = [
  { columnName: 'voucherDate', operator: 'desc' as const },
  { columnName: 'voucherNo', operator: 'desc' as const },
];

export const useAssetVoucherList = (q: DocumentQuery) => {
  const orgId = useOrgUnitId();
  return useInfiniteQuery({
    queryKey: ['fixed-asset-voucher', orgId, 'list', q],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fixedAssetVoucherService.getPage({
        start: pageParam,
        count: PAGE_SIZE,
        quickSearch: q.quickSearch ?? '',
        filterConditions: buildDocumentFilters(q, 'voucherDate'),
        sorterConditions: VOUCHER_SORTERS,
      }),
    getNextPageParam: nextPage,
    enabled: !!orgId,
  });
};

export const useAssetVoucherDetail = (id: string) => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['fixed-asset-voucher', orgId, 'detail', id],
    queryFn: () => fixedAssetVoucherService.getById(id),
    enabled: !!orgId,
  });
};

export const countAssetVouchers = (
  code: string,
  period: TimeRangeKey,
  year: number,
) =>
  fixedAssetVoucherService
    .getPage({
      start: 0,
      count: 1,
      quickSearch: '',
      filterConditions: buildDocumentFilters(
        { voucherCode: code, period, year },
        'voucherDate',
      ),
      sorterConditions: [],
    })
    .then(r => r.total ?? 0);

// ---------------- Sổ tài sản / công cụ (Ghi tăng)

export interface AssetQuery {
  /** 1 tài sản cố định, 2 công cụ dụng cụ */
  type: 1 | 2;
  period: TimeRangeKey;
  /** Năm của kỳ */
  year: number;
  quickSearch?: string;
}

/** Web: getFilterConditionByFixedAssetToolsType + lọc ngày tăng theo kỳ */
const buildAssetFilters = ({
  type,
  period,
  year,
}: AssetQuery): FilterCondition[] => {
  const filters: FilterCondition[] = [
    {
      id: 'typeId',
      columnName: 'type',
      columnType: 'int',
      operator: '=',
      value: type,
      hidden: true,
    },
  ];
  const range = getTimeRange(period, new Date(), year);
  if (range) {
    filters.push(
      {
        id: 'idFromDate',
        columnName: 'voucherDate',
        columnType: 'date',
        operator: '>=',
        value: range.from,
        hidden: true,
      },
      {
        id: 'idToDate',
        columnName: 'voucherDate',
        columnType: 'date',
        operator: '<=',
        value: range.to,
        hidden: true,
      },
    );
  }
  return filters;
};

const ASSET_SORTERS = [
  { columnName: 'voucherDate', operator: 'desc' as const },
  { columnName: 'code', operator: 'asc' as const },
];

export const useAssetList = (q: AssetQuery) => {
  const orgId = useOrgUnitId();
  return useInfiniteQuery({
    queryKey: ['fixed-asset', orgId, 'list', q],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fixedAssetService.getPage({
        start: pageParam,
        count: PAGE_SIZE,
        quickSearch: q.quickSearch ?? '',
        filterConditions: buildAssetFilters(q),
        sorterConditions: ASSET_SORTERS,
      }),
    getNextPageParam: nextPage,
    enabled: !!orgId,
  });
};

export const useAssetDetail = (id: string) => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['fixed-asset', orgId, 'detail', id],
    queryFn: () => fixedAssetService.getById(id),
    enabled: !!orgId,
  });
};

export const countAssets = (type: 1 | 2, period: TimeRangeKey, year: number) =>
  fixedAssetService
    .getPage({
      start: 0,
      count: 1,
      quickSearch: '',
      filterConditions: buildAssetFilters({ type, period, year }),
      sorterConditions: [],
    })
    .then(r => r.total ?? 0);

// ---------------- Xóa (cả 2 loại): bỏ khỏi danh sách đang hiển thị rồi tải lại

const useDeleteFrom = <T extends { id: string }>(
  domain: 'fixed-asset-voucher' | 'fixed-asset',
  remove: (id: string) => Promise<void>,
) => {
  const queryClient = useQueryClient();
  const orgId = useOrgUnitId();
  return useMutation({
    mutationFn: (item: Pick<T, 'id'>) => remove(item.id),
    onSuccess: (_data, { id }) => {
      queryClient.setQueriesData<InfiniteData<Page<T>>>(
        { queryKey: [domain, orgId, 'list'] },
        old =>
          old && {
            ...old,
            pages: old.pages.map(p => ({
              ...p,
              total: Math.max(0, (p.total ?? 0) - 1),
              data: (p.data ?? []).filter(x => x.id !== id),
            })),
          },
      );
      queryClient.invalidateQueries({
        queryKey: [domain, orgId],
        predicate: q => q.queryKey[2] !== 'detail',
      });
      queryClient.invalidateQueries({ queryKey: ['document-count', orgId] });
    },
  });
};

export const useDeleteAssetVoucher = () =>
  useDeleteFrom<FixedAssetVoucher>(
    'fixed-asset-voucher',
    fixedAssetVoucherService.delete,
  );
export const useDeleteAsset = () =>
  useDeleteFrom<FixedAsset>('fixed-asset', fixedAssetService.delete);

// ---------------- Tính khấu hao (type 1) / phân bổ (type 2) — tác vụ nền

export const depreciationService = {
  calculate: (body: DepreciationBody) =>
    api.post<void>('/api/app/fixed-asset-depreciation/calculate', body),
};

export const useDepreciationCalculate = () =>
  useMutation({ mutationFn: depreciationService.calculate });
