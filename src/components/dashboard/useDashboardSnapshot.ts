import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { DashboardSourceLike, SNAPSHOT_POLL_MS } from './dashboardSnapshot';

/** 2 lời gọi API của 1 dashboard (xem `dashboardSnapshot.ts`) */
export type DashboardSource<T> = DashboardSourceLike<T>;

/**
 * Đọc snapshot dashboard + nút làm mới.
 * Server quyết định khi nào tính lại, nên client không tự gọi lại
 * (`staleTime: Infinity`, không refetch khi focus / kéo làm mới màn hình);
 * chỉ hỏi lại định kỳ khi server báo `status = 'refreshing'`.
 * Query key: `[domain, orgUnitId, year]`.
 */
export const useDashboardSnapshot = <T>(
  domain: string,
  year: number,
  source: DashboardSource<T>,
) => {
  const orgId = useAuthStore(s => s.selectedOrgUnit?.id ?? null);
  const queryClient = useQueryClient();
  const queryKey = [domain, orgId, year];

  const query = useQuery({
    queryKey,
    queryFn: () => source.get(orgId as string, year),
    enabled: !!orgId,
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: q =>
      q.state.data?.status === 'refreshing' ? SNAPSHOT_POLL_MS : false,
  });

  const mutation = useMutation({
    mutationFn: () => source.refresh(orgId as string, year),
    onSuccess: snapshot => queryClient.setQueryData(queryKey, snapshot),
  });

  return {
    snapshot: query.data,
    data: query.data?.data,
    isLoading: query.isLoading,
    error: query.error,
    retry: query.refetch,
    isRefreshing: mutation.isPending || query.data?.status === 'refreshing',
    /** Bấm "Làm mới" — lỗi trả qua Promise reject */
    refresh: mutation.mutateAsync,
  };
};
