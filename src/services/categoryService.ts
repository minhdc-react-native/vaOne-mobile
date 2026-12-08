import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import type {
  CategoryConfig,
  CategoryItem,
  CategoryPage,
  CategoryStatusFilter,
} from '@/types/category';
import type { FilterCondition } from '@/types/voucher';
import { api } from './api/client';

/**
 * Service dùng chung cho mọi danh mục (web: api/services/categories/*.service.ts —
 * các danh mục có cùng bộ API):
 *   POST /api/app/<endpoint>/tree   (dạng cây)
 *   POST /api/app/<endpoint>/pages  (dạng trang)
 *   GET / DELETE /api/app/<endpoint>/{id}
 *
 * Query key: ['category', orgId, endpoint, ...] — partner1/partner2 dùng chung
 * endpoint nên xóa ở danh mục này thì danh mục kia cũng được làm mới.
 */
export const CATEGORY_PAGE_SIZE = 30;

const statusCondition = (status: CategoryStatusFilter): FilterCondition[] =>
  status === 'all'
    ? []
    : [
        {
          id: 'isActiveId',
          columnName: 'isActive',
          columnType: 'bool',
          operator: '=',
          value: status === 'active',
          hidden: true,
        },
      ];

export const categoryService = {
  getTree: (c: CategoryConfig) =>
    api.post<CategoryItem[]>(`/api/app/${c.endpoint}/tree`, {
      quickSearch: '',
      filterConditions: c.filters ?? [],
      sorterConditions: [],
    }),
  getPage: (
    c: CategoryConfig,
    q: { keyword: string; status: CategoryStatusFilter; start: number },
  ) =>
    api.post<CategoryPage>(`/api/app/${c.endpoint}/pages`, {
      start: q.start,
      count: CATEGORY_PAGE_SIZE,
      quickSearch: q.keyword,
      filterConditions: [...(c.filters ?? []), ...statusCondition(q.status)],
      sorterConditions: [{ columnName: c.sortBy ?? 'code', operator: 'asc' }],
    }),
  getById: (c: CategoryConfig, id: string) =>
    api.get<CategoryItem>(`/api/app/${c.endpoint}/${id}`),
  /** Server tự kiểm tra quyền, dữ liệu đã phát sinh... và trả lỗi ABP */
  delete: (c: CategoryConfig, id: string) =>
    api.delete<void>(`/api/app/${c.endpoint}/${id}`),
};

const useOrgUnitId = () => useAuthStore(s => s.selectedOrgUnit?.id ?? null);

/** Toàn bộ cây (gồm cả bản ghi ngừng sử dụng) — lọc tại máy */
export const useCategoryTree = (c: CategoryConfig, enabled = true) => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['category', orgId, c.endpoint, c.id, 'tree'],
    queryFn: () => categoryService.getTree(c),
    enabled: !!orgId && enabled && c.kind === 'tree',
  });
};

/** Danh sách phân trang: tìm trên server, tải thêm khi cuộn */
export const useCategoryPage = (
  c: CategoryConfig,
  q: { keyword: string; status: CategoryStatusFilter },
  enabled = true,
) => {
  const orgId = useOrgUnitId();
  return useInfiniteQuery({
    queryKey: ['category', orgId, c.endpoint, c.id, 'page', q],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      categoryService.getPage(c, { ...q, start: pageParam }),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + (p.data?.length ?? 0), 0);
      return (last.data?.length ?? 0) > 0 && loaded < last.total
        ? loaded
        : undefined;
    },
    enabled: !!orgId && enabled && c.kind === 'page',
  });
};

export const useCategoryDetail = (c: CategoryConfig, id: string) => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['category', orgId, c.endpoint, 'detail', id],
    queryFn: () => categoryService.getById(c, id),
    enabled: !!orgId,
  });
};

export const useDeleteCategory = (c: CategoryConfig) => {
  const queryClient = useQueryClient();
  const orgId = useOrgUnitId();
  return useMutation({
    mutationFn: (item: Pick<CategoryItem, 'id'>) =>
      categoryService.delete(c, item.id),
    onSuccess: (_data, { id }) => {
      // Màn chi tiết có thể còn mở -> bỏ cache chi tiết thay vì refetch (sẽ 404)
      queryClient.removeQueries({
        queryKey: ['category', orgId, c.endpoint, 'detail', id],
      });
      queryClient.invalidateQueries({
        queryKey: ['category', orgId, c.endpoint],
      });
    },
  });
};
