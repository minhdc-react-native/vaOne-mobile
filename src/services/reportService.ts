import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import type {
  Account,
  CashBookParameter,
  CashBookRow,
  ReportResponse,
} from '@/types/report';
import { api } from './api/client';

/** Prefix tài khoản tiền mặt (giống web: filter startWith "111") */
export const CASH_ACCOUNT_PREFIX = '111';

const flattenTree = (nodes: Account[] = []): Account[] =>
  nodes.flatMap(n => [n, ...flattenTree(n.children)]);

export const reportService = {
  /** Cây tài khoản đang sử dụng (web: accountService.filterAccount) */
  getActiveAccounts: (quickSearch = '') =>
    api
      .post<Account[]>('/api/app/account/tree', {
        quickSearch,
        filterConditions: [
          {
            id: 'isActiveId',
            columnName: 'isActive',
            columnType: 'bool',
            operator: '=',
            value: true,
            hidden: true,
          },
        ],
        sorterConditions: [],
      })
      .then(flattenTree),

  /** Web: cashBookReportService.getReport */
  getCashBook: (parameter: CashBookParameter) =>
    api.post<ReportResponse<CashBookRow>>('/api/app/report/cash-book-report', {
      type: 'json',
      parameter,
    }),
};

const useOrgUnitId = () => useAuthStore(s => s.selectedOrgUnit?.id ?? null);

/** Danh sách tài khoản quỹ tiền mặt (TK 111*) đang sử dụng */
export const useCashAccounts = () => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['account', orgId, 'cash'],
    queryFn: () =>
      reportService
        .getActiveAccounts(CASH_ACCOUNT_PREFIX)
        .then(list =>
          list
            .filter(a => a.isActive && a.code?.startsWith(CASH_ACCOUNT_PREFIX))
            .sort((a, b) => a.code.localeCompare(b.code)),
        ),
    enabled: !!orgId,
    staleTime: 30 * 60 * 1000,
  });
};

/** Sổ quỹ tiền mặt; chỉ chạy khi đã chọn tài khoản */
export const useCashBookReport = (
  p: Pick<CashBookParameter, 'from' | 'to' | 'accountCode'> | null,
) => {
  const orgId = useOrgUnitId();
  return useQuery({
    queryKey: ['report', orgId, 'cash-book', p],
    queryFn: () =>
      reportService.getCashBook({
        time: '',
        from: p!.from,
        to: p!.to,
        accountCode: p!.accountCode,
        currencyMode: 'converted',
      }),
    enabled: !!orgId && !!p?.accountCode,
  });
};
