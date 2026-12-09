import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { selectIsLoggedIn, useAuthStore } from '@/store/authStore';
import type { Currency, OrgGroup, OrgUnit, OrgUnitDto } from '@/types/auth';
import { api } from './api/client';

/** Giống web: src/api/services/org-unit.service.ts + hooks/useOrgUnit.ts */
export const orgUnitService = {
  getMyList: () => api.get<OrgUnitDto[]>('/api/app/org-unit/my-list'),

  /** Không lấy được ngoại tệ -> dùng mặc định theo mã (web cũng xử lý vậy) */
  async getCurrencyByCode(code: string, orgId: string): Promise<Currency> {
    try {
      return await api.get<Currency>('/api/app/currency/by-code', {
        query: { code },
        headers: { __orgId: orgId },
      });
    } catch {
      return { id: '', code: code || 'VND' };
    }
  },

  /** Chuyển ĐVCS từ API thành ĐVCS đang làm việc (kèm ngoại tệ hạch toán) */
  async toSelected(unit: OrgUnitDto): Promise<OrgUnit> {
    const currency = await orgUnitService.getCurrencyByCode(
      unit.currencyCode,
      unit.id,
    );
    return {
      id: unit.id,
      name: unit.name,
      code: unit.code,
      address: unit.address,
      taxCode: unit.taxCode,
      currencyCode: unit.currencyCode,
      currency,
    };
  },
};

/** Nhóm ĐVCS theo MST -> danh sách công ty */
const groupByCompany = (data: OrgUnitDto[]): OrgGroup[] => {
  const map = new Map<string, OrgGroup>();
  for (const unit of data) {
    let group = map.get(unit.taxCode);
    if (!group) {
      group = { taxCode: unit.taxCode, companyName: unit.name, units: [] };
      map.set(unit.taxCode, group);
    }
    group.units.push(unit);
  }
  return Array.from(map.values());
};

export const ORG_UNIT_QUERY_KEY = ['org-unit', 'my-list'] as const;

export const useMyCompanies = () => {
  const enabled = useAuthStore(selectIsLoggedIn);
  return useQuery({
    queryKey: ORG_UNIT_QUERY_KEY,
    queryFn: orgUnitService.getMyList,
    select: groupByCompany,
    enabled,
  });
};

/** startDate của ĐVCS đang chọn, lấy từ cache my-list (không lưu thêm vào store) */
export const useSelectedOrgStartDate = (): string | null => {
  const orgId = useAuthStore(s => s.selectedOrgUnit?.id ?? null);
  const { data } = useMyCompanies();
  return useMemo(
    () =>
      data?.flatMap(group => group.units).find(unit => unit.id === orgId)
        ?.startDate ?? null,
    [data, orgId],
  );
};
