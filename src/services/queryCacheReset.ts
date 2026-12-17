/**
 * Nguồn web: src/core/auth/queryCacheReset.ts
 *
 * Xoá toàn bộ cache React Query khi phiên kết thúc (đăng xuất) hoặc đổi sang user khác,
 * để dữ liệu của người trước không hiện cho người sau. Bắt mọi đường đổi trạng thái:
 * đăng xuất chủ động, refresh token bị từ chối (client.ts), đổi mật khẩu.
 */
type AuthSnapshot = { user: { id?: string } | null };
type AuthStoreLike = {
  subscribe: (
    listener: (state: AuthSnapshot, previousState: AuthSnapshot) => void,
  ) => () => void;
};
type QueryClientLike = { clear: () => void };

export const initQueryCacheReset = (
  store: AuthStoreLike,
  client: QueryClientLike,
) =>
  store.subscribe((state, previousState) => {
    const previousUserId = previousState.user?.id ?? null;
    const userId = state.user?.id ?? null;
    if (previousUserId && previousUserId !== userId) {
      client.clear();
    }
  });
