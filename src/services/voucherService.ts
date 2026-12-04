import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import type {
  FilterCondition,
  FilterPage,
  Voucher,
  VoucherPage,
  VoucherStatus,
} from '@/types/voucher';
import { getTimeRange, TimeRangeKey } from '@/utils/timeRange';
import { api } from './api/client';

/** Giống web: src/api/services/voucher.service.ts */
export const voucherService = {
  getPage: (filter: FilterPage) =>
    api.post<VoucherPage>('/api/app/voucher/pages', filter),
  getById: (id: string) => api.get<Voucher>(`/api/app/voucher/${id}`),
  /** Server tự kiểm tra quyền Delete và khóa sổ, trả lỗi ABP nếu không cho xóa */
  delete: (id: string) => api.delete<void>(`/api/app/voucher/${id}`),
};

export interface VoucherQuery {
  voucherCode: string;
  period: TimeRangeKey;
  status?: VoucherStatus;
  quickSearch?: string;
}

const PAGE_SIZE = 20;

const buildFilters = ({
  voucherCode,
  period,
  status,
}: VoucherQuery): FilterCondition[] => {
  const filters: FilterCondition[] = [
    {
      id: 'idVoucherCode',
      columnName: 'voucherCode',
      columnType: 'string',
      operator: '=',
      value: voucherCode,
      hidden: true,
    },
  ];
  const range = getTimeRange(period);
  if (range) {
    filters.push(
      {
        id: 'idVoucherFromDate',
        columnName: 'voucherDate',
        columnType: 'date',
        operator: '>=',
        value: range.from,
        hidden: true,
      },
      {
        id: 'idVoucherToDate',
        columnName: 'voucherDate',
        columnType: 'date',
        operator: '<=',
        value: range.to,
        hidden: true,
      },
    );
  }
  if (status !== undefined) {
    filters.push({
      id: 'idStatus',
      columnName: 'status',
      columnType: 'int',
      operator: '=',
      value: status,
      hidden: true,
    });
  }
  return filters;
};

const SORTERS = [
  { columnName: 'voucherDate', operator: 'desc' as const },
  { columnName: 'voucherNo', operator: 'desc' as const },
];

const useOrgUnitId = () => useAuthStore(s => s.selectedOrgUnit?.id ?? null);

/** Danh sách chứng từ, tải thêm khi cuộn (infinite scroll) */
export const useVoucherList = (q: VoucherQuery) => {
  const orgId = useOrgUnitId();
  return useInfiniteQuery({
    queryKey: ['voucher', orgId, 'list', q],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      voucherService.getPage({
        start: pageParam,
        count: PAGE_SIZE,
        quickSearch: q.quickSearch ?? '',
        filterConditions: buildFilters(q),
        sorterConditions: SORTERS,
      }),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + (p.data?.length ?? 0), 0);
      return (last.data?.length ?? 0) > 0 && loaded < last.total
        ? loaded
        : undefined;
    },
    enabled: !!orgId,
  });
};

export const useVoucherDetail = (id: string) => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['voucher', orgId, 'detail', id],
    queryFn: () => voucherService.getById(id),
    enabled: !!orgId,
  });
};

/** Số chứng từ trong tháng của từng loại (chỉ lấy `total`, count = 1) */
export const useVoucherCounts = (codes: string[], period: TimeRangeKey) => {
  const orgId = useOrgUnitId();
  return useQueries({
    queries: codes.map(code => ({
      queryKey: ['voucher', orgId, 'count', code, period],
      queryFn: () =>
        voucherService
          .getPage({
            start: 0,
            count: 1,
            quickSearch: '',
            filterConditions: buildFilters({ voucherCode: code, period }),
            sorterConditions: [],
          })
          .then(r => r.total ?? 0),
      enabled: !!orgId,
      staleTime: 5 * 60 * 1000,
    })),
    combine: results => ({
      counts: Object.fromEntries(
        codes.map((c, k) => [c, results[k]?.data]),
      ) as Record<string, number | undefined>,
      loading: Object.fromEntries(
        codes.map((c, k) => [c, !!results[k]?.isLoading]),
      ) as Record<string, boolean>,
    }),
  });
};

/**
 * Xóa chứng từ (giống web useVoucher().onDeleteVoucher).
 * Bỏ ngay dòng đã xóa khỏi các danh sách đang hiển thị rồi tải lại
 * danh sách + số đếm để tổng số khớp với server.
 */
export const useDeleteVoucher = () => {
  const queryClient = useQueryClient();
  const orgId = useOrgUnitId();
  return useMutation({
    mutationFn: (voucher: Pick<Voucher, 'id'>) =>
      voucherService.delete(voucher.id),
    onSuccess: (_data, { id }) => {
      queryClient.setQueriesData<InfiniteData<VoucherPage>>(
        { queryKey: ['voucher', orgId, 'list'] },
        old =>
          old && {
            ...old,
            pages: old.pages.map(p => ({
              ...p,
              total: Math.max(0, (p.total ?? 0) - 1),
              data: (p.data ?? []).filter(v => v.id !== id),
            })),
          },
      );
      // Không đụng tới query chi tiết: màn chi tiết có thể còn đang mở
      // (refetch sẽ ra 404); cache của nó tự bị dọn khi không còn dùng.
      queryClient.invalidateQueries({
        queryKey: ['voucher', orgId],
        predicate: q => q.queryKey[2] !== 'detail',
      });
    },
  });
};
