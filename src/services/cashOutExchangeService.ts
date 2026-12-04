import { useMutation, useQuery } from '@tanstack/react-query';
import type { CashOutExchangeBody } from '@/screens/tools/cashOutExchange/cashOutExchangeUtils';
import { useAuthStore } from '@/store/authStore';
import { api } from './api/client';
import { fetchActiveCurrencies } from './lookupService';

/**
 * Web: voucherService.onCashOutExchange — POST /api/app/cash-out-exchange/execute
 * và partnerSettlementService (GET /api/app/partner-settlement/settings) lấy TK lãi/lỗ mặc định.
 */
export interface PartnerSettlementSettings {
  gainAccountCode?: string | null;
  lossAccountCode?: string | null;
}

export const cashOutExchangeService = {
  execute: (body: CashOutExchangeBody) =>
    api.post<void>('/api/app/cash-out-exchange/execute', body),
  settings: () =>
    api.get<PartnerSettlementSettings>('/api/app/partner-settlement/settings'),
};

const useOrgUnitId = () => useAuthStore(s => s.selectedOrgUnit?.id ?? null);

export const useCashOutExchange = () =>
  useMutation({ mutationFn: cashOutExchangeService.execute });

export const usePartnerSettlementSettings = () => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['partner-settlement', orgId, 'settings'],
    queryFn: cashOutExchangeService.settings,
    enabled: !!orgId,
  });
};

/** Ngoại tệ (tỷ giá khác 1) — web: currencies.filter(item => item.exchangeRate !== 1) */
export const useForeignCurrencies = () => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['currency', orgId, 'active'],
    queryFn: fetchActiveCurrencies,
    enabled: !!orgId,
    staleTime: 10 * 60 * 1000,
    select: list => list.filter(c => c.exchangeRate !== 1),
  });
};
