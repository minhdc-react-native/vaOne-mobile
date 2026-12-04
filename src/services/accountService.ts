import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import type { Account } from '@/types/account';
import type { FilterCondition } from '@/types/voucher';
import { api } from './api/client';

/** Giống web: src/api/services/categories/account.service.ts + hooks/useAccount.ts */

interface FilterTree {
  quickSearch: string;
  filterConditions: FilterCondition[];
  sorterConditions: { columnName: string; operator: 'asc' | 'desc' }[];
}

const ACTIVE_ONLY: FilterCondition = {
  id: 'isActiveId',
  columnName: 'isActive',
  columnType: 'bool',
  operator: '=',
  value: true,
  hidden: true,
};

export const accountService = {
  /** Cây tài khoản (con nằm trong `children`) */
  getTree: (opts: { quickSearch?: string; activeOnly?: boolean } = {}) =>
    api.post<Account[]>('/api/app/account/tree', {
      quickSearch: opts.quickSearch ?? '',
      filterConditions: opts.activeOnly ? [ACTIVE_ONLY] : [],
      sorterConditions: [],
    } satisfies FilterTree),
  getById: (id: string) => api.get<Account>(`/api/app/account/${id}`),
  /** Server tự kiểm tra quyền, trùng mã... và trả lỗi ABP */
  update: (data: Account) =>
    api.put<Account>(`/api/app/account/${data.id}`, data),
  delete: (id: string) => api.delete<void>(`/api/app/account/${id}`),
};

const useOrgUnitId = () => useAuthStore(s => s.selectedOrgUnit?.id ?? null);

/** Toàn bộ cây tài khoản (gồm cả tài khoản ngừng sử dụng) cho màn danh mục */
export const useAccountTree = () => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['account', orgId, 'tree'],
    queryFn: () => accountService.getTree(),
    enabled: !!orgId,
  });
};

export const useAccountDetail = (id: string) => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['account', orgId, 'detail', id],
    queryFn: () => accountService.getById(id),
    enabled: !!orgId,
  });
};

/** Sau khi sửa/xóa: cập nhật cache chi tiết rồi tải lại mọi query tài khoản */
export const useUpdateAccount = () => {
  const queryClient = useQueryClient();
  const orgId = useOrgUnitId();
  return useMutation({
    mutationFn: accountService.update,
    onSuccess: saved => {
      queryClient.setQueryData(['account', orgId, 'detail', saved.id], saved);
      queryClient.invalidateQueries({ queryKey: ['account', orgId] });
    },
  });
};

export const useDeleteAccount = () => {
  const queryClient = useQueryClient();
  const orgId = useOrgUnitId();
  return useMutation({
    mutationFn: (account: Pick<Account, 'id'>) =>
      accountService.delete(account.id),
    onSuccess: (_data, { id }) => {
      // Màn chi tiết có thể còn mở -> không refetch chi tiết (sẽ 404)
      queryClient.invalidateQueries({
        queryKey: ['account', orgId],
        predicate: q => !(q.queryKey[2] === 'detail' && q.queryKey[3] === id),
      });
    },
  });
};
