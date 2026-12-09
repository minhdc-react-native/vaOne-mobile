import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import type { Order, OrderPage } from '@/types/order';
import type { FilterPage } from '@/types/voucher';
import { buildDocumentFilters, DocumentQuery } from './documentFilters';
import { api } from './api/client';

/** Giống web: src/api/services/order.service.ts (getOrder, getOrderById, deleteOrder) */
export const orderService = {
  getPage: (filter: FilterPage) =>
    api.post<OrderPage>('/api/app/order/pages', filter),
  getById: (id: string) => api.get<Order>(`/api/app/order/${id}`),
  /** Server tự kiểm tra quyền Delete, khóa sổ, chứng từ đã được tham chiếu... */
  delete: (id: string) => api.delete<void>(`/api/app/order/${id}`),
};

const PAGE_SIZE = 20;

const SORTERS = [
  { columnName: 'orderDate', operator: 'desc' as const },
  { columnName: 'orderNo', operator: 'desc' as const },
];

const useOrgUnitId = () => useAuthStore(s => s.selectedOrgUnit?.id ?? null);

/** Danh sách order theo mã chứng từ, tải thêm khi cuộn */
export const useOrderList = (q: DocumentQuery) => {
  const orgId = useOrgUnitId();
  return useInfiniteQuery({
    queryKey: ['order', orgId, 'list', q],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      orderService.getPage({
        start: pageParam,
        count: PAGE_SIZE,
        quickSearch: q.quickSearch ?? '',
        filterConditions: buildDocumentFilters(q, 'orderDate'),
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

export const useOrderDetail = (id: string) => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['order', orgId, 'detail', id],
    queryFn: () => orderService.getById(id),
    enabled: !!orgId,
  });
};

/** Số order trong kỳ của 1 mã (chỉ lấy `total`) — dùng cho ô nghiệp vụ */
export const countOrders = (
  code: string,
  period: DocumentQuery['period'],
  year: number,
) =>
  orderService
    .getPage({
      start: 0,
      count: 1,
      quickSearch: '',
      filterConditions: buildDocumentFilters(
        { voucherCode: code, period, year },
        'orderDate',
      ),
      sorterConditions: [],
    })
    .then(r => r.total ?? 0);

/** Xóa order: bỏ ngay khỏi danh sách đang hiển thị rồi tải lại danh sách + số đếm */
export const useDeleteOrder = () => {
  const queryClient = useQueryClient();
  const orgId = useOrgUnitId();
  return useMutation({
    mutationFn: (order: Pick<Order, 'id'>) => orderService.delete(order.id),
    onSuccess: (_data, { id }) => {
      queryClient.setQueriesData<InfiniteData<OrderPage>>(
        { queryKey: ['order', orgId, 'list'] },
        old =>
          old && {
            ...old,
            pages: old.pages.map(p => ({
              ...p,
              total: Math.max(0, (p.total ?? 0) - 1),
              data: (p.data ?? []).filter(o => o.id !== id),
            })),
          },
      );
      queryClient.invalidateQueries({
        queryKey: ['order', orgId],
        predicate: q => q.queryKey[2] !== 'detail',
      });
      // Số đếm trên màn tổng quan phân hệ
      queryClient.invalidateQueries({ queryKey: ['document-count', orgId] });
    },
  });
};
