/**
 * Dashboard Tiền mặt - tiền gửi: kiểu dữ liệu + DỮ LIỆU MẪU.
 *
 * Chưa có API. Đề xuất 1 API cho cả dashboard, trả snapshot đã lưu ở server
 * (xem `@/components/dashboard/dashboardSnapshot.ts`):
 *   GET  /api/app/dashboard/cash-bank?year=
 *   POST /api/app/dashboard/cash-bank/refresh?year=
 * Mọi số tiền là tiền hạch toán, trừ `CashBankAccountBalance.balance` theo
 * `currencyCode` của tài khoản. Khi có API: thay `SAMPLE_CASH_BANK_SOURCE` bằng 2 lời
 * gọi `apiClient`, giữ nguyên UI. Giống web: vaOnline2026
 * `src/features/cash-bank/dashboard/cashBankDashboardData.ts`.
 */
import { createSampleSource } from '@/components/dashboard/dashboardSnapshot';
import type { DashboardAlert } from '@/components/dashboard/dashboardUtils';

export interface CashBankMonthFlow {
  year: number;
  /** 1–12 */
  month: number;
  receipt: number;
  payment: number;
}

export interface CashBankAccountBalance {
  kind: 'cash' | 'bank';
  /** Tài khoản kế toán (1111, 1112, 1121…) */
  accountCode: string;
  name: string;
  /** Số tài khoản ngân hàng (kind = bank) */
  bankAccountNumber?: string;
  currencyCode: string;
  /** Số dư nguyên tệ */
  balance: number;
  /** Số dư quy đổi tiền hạch toán */
  balanceLocal: number;
}

export type CashBankAlert = DashboardAlert;

export interface CashBankDashboardData {
  /** Ngày chốt số liệu (ISO yyyy-MM-dd) */
  asOf: string;
  /** Số dư hiện tại (tiền hạch toán) */
  cashBalance: number;
  bankBalance: number;
  /** Tổng số dư đầu tháng — so sánh tăng/giảm */
  openingBalance: number;
  /** Phát sinh tháng này / tháng trước */
  receipt: number;
  payment: number;
  prevReceipt: number;
  prevPayment: number;
  /** Số chứng từ thu / chi trong tháng */
  receiptCount: number;
  paymentCount: number;
  /** 12 tháng của năm đang chọn (tháng 1 -> 12) */
  monthly: CashBankMonthFlow[];
  /** Tổng số dư cuối mỗi ngày, 30 ngày gần nhất, cũ -> mới */
  daily: { date: string; balance: number }[];
  accounts: CashBankAccountBalance[];
  /** Chi trong tháng theo mục thu/chi (danh mục Mục Thu/Chi) */
  paymentsByItem: { key: string; label: string; value: number }[];
  alerts: CashBankAlert[];
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;

/** Thu / chi mẫu (triệu đồng) theo tháng 1–12 */
const SAMPLE_MONTHLY: [number, number][] = [
  [3_120, 2_940],
  [2_480, 2_760],
  [3_950, 3_380],
  [3_610, 3_820],
  [4_240, 3_670],
  [3_880, 4_150],
  [3_850, 3_420],
  [4_120, 4_480],
  [3_640, 3_210],
  [4_960, 4_150],
  [4_380, 4_720],
  [3_275, 2_860],
];

/**
 * Dữ liệu mẫu, tính theo ngày hiện tại để nhãn ngày luôn hợp lý.
 * `year`: năm đang chọn — biểu đồ thu – chi lấy đủ 12 tháng của năm đó,
 * tháng chưa tới (năm hiện tại / năm sau) để 0.
 */
export const buildSampleCashBankDashboard = (
  today = new Date(),
  year = today.getFullYear(),
): CashBankDashboardData => {
  const curYear = today.getFullYear();
  const curMonth = today.getMonth() + 1;
  // Năm khác thì đổi nhẹ số liệu để thấy biểu đồ thay đổi
  const factor = 1 + ((year % 7) - 3) * 0.04;
  const monthly: CashBankMonthFlow[] = SAMPLE_MONTHLY.map(([r, p], i) => {
    const month = i + 1;
    const future = year > curYear || (year === curYear && month > curMonth);
    return {
      year,
      month,
      receipt: future ? 0 : Math.round(r * factor) * 1e6,
      payment: future ? 0 : Math.round(p * factor) * 1e6,
    };
  });
  const [thisReceipt, thisPayment] = SAMPLE_MONTHLY[curMonth - 1];
  const [prevReceipt, prevPayment] = SAMPLE_MONTHLY[(curMonth + 10) % 12];

  const accounts: CashBankAccountBalance[] = [
    {
      kind: 'bank',
      accountCode: '1121',
      name: 'Vietcombank - CN Hà Nội',
      bankAccountNumber: '0011 0045 6789',
      currencyCode: 'VND',
      balance: 3_284_150_000,
      balanceLocal: 3_284_150_000,
    },
    {
      kind: 'bank',
      accountCode: '1121',
      name: 'BIDV - CN Cầu Giấy',
      bankAccountNumber: '2151 0000 8888',
      currencyCode: 'VND',
      balance: 1_965_720_000,
      balanceLocal: 1_965_720_000,
    },
    {
      kind: 'bank',
      accountCode: '1122',
      name: 'Techcombank - USD',
      bankAccountNumber: '1903 5566 7788',
      currencyCode: 'USD',
      balance: 32_480.5,
      balanceLocal: 824_355_090,
    },
    {
      kind: 'cash',
      accountCode: '1111',
      name: 'Quỹ tiền mặt VND',
      currencyCode: 'VND',
      balance: 389_960_000,
      balanceLocal: 389_960_000,
    },
    {
      kind: 'cash',
      accountCode: '1112',
      name: 'Quỹ tiền mặt USD',
      currencyCode: 'USD',
      balance: 890,
      balanceLocal: 22_600_000,
    },
  ];
  const sum = (kind: 'cash' | 'bank') =>
    accounts
      .filter(a => a.kind === kind)
      .reduce((s, a) => s + a.balanceLocal, 0);
  const cashBalance = sum('cash');
  const bankBalance = sum('bank');

  // Số dư 30 ngày: xu hướng tăng nhẹ + dao động theo ngày thu / trả tiền,
  // dịch cả chuỗi để ngày cuối khớp tổng số dư hiện tại
  const raw = Array.from({ length: 30 }, (_, i) => {
    const wave = Math.sin(i / 2.3) * 310 + Math.cos(i / 5.1) * 180;
    const payday = i === 9 || i === 24 ? -640 : 0;
    return (i * 22 + wave + payday) * 1e6;
  });
  const shift = cashBalance + bankBalance - raw[raw.length - 1];
  const daily = raw.map((v, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - 29 + i);
    return { date: iso(d), balance: Math.round(v + shift) };
  });

  return {
    asOf: iso(today),
    cashBalance,
    bankBalance,
    openingBalance: daily[0].balance - 145_000_000,
    receipt: thisReceipt * 1e6,
    payment: thisPayment * 1e6,
    prevReceipt: prevReceipt * 1e6,
    prevPayment: prevPayment * 1e6,
    receiptCount: 86,
    paymentCount: 124,
    monthly,
    daily,
    accounts,
    paymentsByItem: [
      { key: 'supplier', label: 'Trả nhà cung cấp', value: 1_486_000_000 },
      { key: 'salary', label: 'Lương, thưởng', value: 742_500_000 },
      { key: 'tax', label: 'Nộp thuế, BHXH', value: 318_200_000 },
      { key: 'opex', label: 'Chi phí quản lý', value: 176_400_000 },
      { key: 'loan', label: 'Trả lãi vay', value: 82_300_000 },
      { key: 'bankFee', label: 'Phí ngân hàng', value: 21_600_000 },
      { key: 'other', label: 'Chi khác', value: 33_000_000 },
    ],
    alerts: [
      {
        level: 'danger',
        key: 'negativeFund',
        params: { fund: '1112 - Quỹ tiền mặt USD', date: '12' },
      },
      { level: 'warning', key: 'unreconciled', params: { count: 7 } },
      { level: 'info', key: 'exchangeRate', params: { currency: 'USD' } },
    ],
  };
};

/** Nguồn MẪU (giả lập server). Khi có API: thay bằng 2 lời gọi `apiClient`. */
export const SAMPLE_CASH_BANK_SOURCE = createSampleSource((year, today) =>
  buildSampleCashBankDashboard(today, year),
);
