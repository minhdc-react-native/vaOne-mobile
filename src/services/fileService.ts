import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ImageURISource } from 'react-native';
import { ENV } from '@/config/env';
import { useAuthStore } from '@/store/authStore';
import { isSvgMarkup } from '@/utils/fileIds';
import { api, ensureValidToken } from './api/client';

/**
 * Tệp đính kèm (ảnh hàng hóa, logo ngân hàng...) — web: api/services/file.service.ts
 * + api/hooks/useFile.ts. Web tải blob qua `GET /file/download/{id}` rồi tạo
 * object URL; mobile để `Image` của RN tự tải (kèm header xác thực) và tự cache,
 * không cần thư viện hay xử lý blob.
 */

export { parseFileIds } from '@/utils/fileIds';

export const fileDownloadUrl = (id: string) =>
  `${ENV.API_BASE_URL}/file/download/${encodeURIComponent(id)}`;

/**
 * Nguồn ảnh cho `<Image source>` có kèm Bearer / __tenant / __orgId.
 * Gọi `ensureValidToken` khi mở để token còn hạn; token đổi -> nguồn đổi -> ảnh tải lại.
 */
export const useFileImageSource = (
  id: string | null | undefined,
): ImageURISource | undefined => {
  const token = useAuthStore(s => s.token);
  const orgId = useAuthStore(s => s.selectedOrgUnit?.id);

  useEffect(() => {
    if (id) {
      ensureValidToken().catch(() => {});
    }
  }, [id]);

  return useMemo(() => {
    if (!id) {
      return undefined;
    }
    const headers: Record<string, string> = {};
    if (token?.accessToken) {
      headers.Authorization = `Bearer ${token.accessToken}`;
    }
    if (token?.tenantId) {
      headers.__tenant = token.tenantId;
    }
    if (orgId) {
      headers.__orgId = orgId;
    }
    return { uri: fileDownloadUrl(id), headers };
  }, [id, orgId, token?.accessToken, token?.tenantId]);
};

/**
 * Mã SVG của tệp — chỉ gọi khi `Image` không vẽ được tệp (SVG hoặc tệp lỗi).
 * Trả `null` nếu nội dung không phải SVG. Cache vĩnh viễn như web (staleTime Infinity).
 */
export const useFileSvg = (id: string | null | undefined, enabled: boolean) =>
  useQuery({
    queryKey: ['file-svg', id],
    queryFn: async () => {
      // client trả nguyên văn chuỗi khi body không phải JSON
      const text = await api.get<unknown>(
        `/file/download/${encodeURIComponent(id!)}`,
      );
      return isSvgMarkup(text) ? text : null;
    },
    enabled: !!id && enabled,
    staleTime: Infinity,
    retry: false,
  });
