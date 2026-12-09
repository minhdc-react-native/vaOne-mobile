import { useQueries } from '@tanstack/react-query';
import { getDocumentType } from '@/constants/documentTypes';
import { useAuthStore } from '@/store/authStore';
import type { TimeRangeKey } from '@/utils/timeRange';
import { countAssets, countAssetVouchers } from './fixedAssetService';
import { countOrders } from './orderService';
import { buildDocumentFilters } from './documentFilters';
import { voucherService } from './voucherService';

const countVouchers = (code: string, period: TimeRangeKey, year: number) =>
  voucherService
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

/**
 * Số chứng từ trong kỳ của nhiều mã (voucher và order lẫn nhau) cho ô nghiệp vụ
 * trên màn tổng quan phân hệ. Mỗi mã 1 request nhỏ (count = 1, chỉ lấy total).
 */
export const useDocumentCounts = (
  codes: string[],
  period: TimeRangeKey,
  year: number,
) => {
  const orgId = useAuthStore(s => s.selectedOrgUnit?.id ?? null);
  return useQueries({
    queries: codes.map(code => ({
      queryKey: ['document-count', orgId, code, period, year],
      queryFn: () => {
        const type = getDocumentType(code);
        switch (type?.kind) {
          case 'order':
            return countOrders(code, period, year);
          case 'assetVoucher':
            return countAssetVouchers(code, period, year);
          case 'asset':
            return countAssets(type.assetType ?? 1, period, year);
          default:
            return countVouchers(code, period, year);
        }
      },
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
