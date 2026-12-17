/**
 * Dashboard Bán hàng - phải thu: kiểu dữ liệu + DỮ LIỆU MẪU.
 *
 * Chưa có API. Đề xuất (snapshot, xem `@/components/dashboard/dashboardSnapshot.ts`):
 *   GET  /api/app/dashboard/sales?year=
 *   POST /api/app/dashboard/sales/refresh?year=
 * Số tiền là tiền hạch toán. Phải thu = dư Nợ TK 131 (chi tiết theo khách hàng),
 * khách trả trước = dư Có TK 131. Doanh thu = TK 511 chưa gồm thuế GTGT;
 * giảm trừ = TK 521; giá vốn = TK 632.
 * Giống web: vaOnline2026 `src/features/sale-receivable/dashboard/salesDashboardData.ts`.
 */
import { createSampleSource } from '@/components/dashboard/dashboardSnapshot';
import {
  AgingBuckets,
  DashboardAlert,
  DueItem,
  PartnerDebt,
  isoAddDays,
  sampleMonthPairs,
  sampleYearFactor,
} from '@/components/dashboard/dashboardUtils';

export interface SalesDashboardData {
  /** yyyy-MM-dd */
  asOf: string;
  /** Tổng nợ phải thu khách hàng hiện tại / đầu tháng */
  receivable: number;
  openingReceivable: number;
  /** Khách hàng trả trước (dư Có 131) */
  customerAdvance: number;
  aging: AgingBuckets;
  /** Doanh thu tháng này / tháng trước + số hóa đơn */
  revenue: number;
  prevRevenue: number;
  invoiceCount: number;
  /** Đã thu tiền khách hàng tháng này / tháng trước + số chứng từ */
  collected: number;
  prevCollected: number;
  collectedCount: number;
  /** Kết quả bán hàng tháng này */
  result: {
    grossRevenue: number;
    deductions: number;
    cogs: number;
  };
  /** 12 tháng của năm: doanh thu / đã thu */
  monthly: {
    year: number;
    month: number;
    revenue: number;
    collected: number;
  }[];
  /** Khách hàng doanh thu lớn nhất trong năm (kèm dư nợ) */
  topCustomers: PartnerDebt[];
  /** Khoản đến hạn thu trong 30 ngày tới */
  upcoming: DueItem[];
  /** Đơn bán hàng chưa hoàn thành */
  orders: {
    openCount: number;
    orderedValue: number;
    deliveredValue: number;
    invoicedValue: number;
  };
  /** Doanh thu năm theo nhóm hàng */
  byGroup: { key: string; label: string; value: number }[];
  alerts: DashboardAlert[];
}

/** Doanh thu / đã thu mẫu theo tháng (triệu đồng) */
const SAMPLE_MONTHLY: [number, number][] = [
  [4_620, 4_180],
  [3_180, 3_640],
  [5_240, 4_720],
  [4_960, 4_810],
  [5_580, 5_060],
  [5_120, 5_340],
  [5_460, 4_980],
  [5_930, 5_420],
  [5_210, 5_380],
  [6_480, 5_760],
  [6_050, 6_190],
  [4_870, 4_320],
];

export const buildSampleSalesDashboard = (
  today = new Date(),
  year = today.getFullYear(),
): SalesDashboardData => {
  const f = sampleYearFactor(year);
  const monthly = sampleMonthPairs(year, today, SAMPLE_MONTHLY).map(m => ({
    year: m.year,
    month: m.month,
    revenue: m.a,
    collected: m.b,
  }));
  const cur = today.getMonth();
  const [revenue, collected] = SAMPLE_MONTHLY[cur];
  const [prevRevenue, prevCollected] = SAMPLE_MONTHLY[(cur + 11) % 12];
  const aging: AgingBuckets = {
    notDue: 4_812_600_000,
    d1_30: 1_046_300_000,
    d31_60: 428_700_000,
    d61_90: 216_400_000,
    over90: 184_900_000,
  };
  const receivable = Object.values(aging).reduce((s, v) => s + v, 0);
  const gross = revenue * 1e6 + 132_000_000;
  return {
    asOf: isoAddDays(today, 0),
    receivable,
    openingReceivable: receivable - 386_000_000,
    customerAdvance: 248_300_000,
    aging,
    revenue: revenue * 1e6,
    prevRevenue: prevRevenue * 1e6,
    invoiceCount: 152,
    collected: collected * 1e6,
    prevCollected: prevCollected * 1e6,
    collectedCount: 118,
    result: {
      grossRevenue: gross,
      deductions: 132_000_000,
      cogs: Math.round(revenue * 0.742) * 1e6,
    },
    monthly,
    topCustomers: [
      {
        code: 'KH0012',
        name: 'Công ty CP Xây dựng Hà Đô',
        turnover: Math.round(11_240_000_000 * f),
        balance: 1_486_000_000,
        overdue: 318_400_000,
      },
      {
        code: 'KH0035',
        name: 'Công ty TNHH Thương mại An Phát',
        turnover: Math.round(8_960_000_000 * f),
        balance: 962_500_000,
        overdue: 0,
      },
      {
        code: 'KH0008',
        name: 'Công ty CP Đầu tư Phú Thịnh',
        turnover: Math.round(7_120_000_000 * f),
        balance: 874_200_000,
        overdue: 184_900_000,
      },
      {
        code: 'KH0051',
        name: 'Siêu thị Vinmart - CN Cầu Giấy',
        turnover: Math.round(5_380_000_000 * f),
        balance: 412_600_000,
        overdue: 0,
      },
      {
        code: 'KH0027',
        name: 'Công ty TNHH Nội thất Hòa Bình',
        turnover: Math.round(4_260_000_000 * f),
        balance: 538_100_000,
        overdue: 127_300_000,
      },
    ],
    upcoming: [
      {
        voucherNo: 'HDB1284',
        partnerName: 'Công ty CP Xây dựng Hà Đô',
        dueDate: isoAddDays(today, 1),
        amount: 524_000_000,
      },
      {
        voucherNo: 'HDB1291',
        partnerName: 'Công ty TNHH Thương mại An Phát',
        dueDate: isoAddDays(today, 4),
        amount: 318_600_000,
      },
      {
        voucherNo: 'HDB1297',
        partnerName: 'Siêu thị Vinmart - CN Cầu Giấy',
        dueDate: isoAddDays(today, 8),
        amount: 206_400_000,
      },
      {
        voucherNo: 'HDB1305',
        partnerName: 'Công ty TNHH Nội thất Hòa Bình',
        dueDate: isoAddDays(today, 13),
        amount: 148_200_000,
      },
    ],
    orders: {
      openCount: 26,
      orderedValue: 6_842_000_000,
      deliveredValue: 4_915_000_000,
      invoicedValue: 4_386_000_000,
    },
    byGroup: [
      { key: 'finished', label: 'Thành phẩm', value: 32_460_000_000 },
      { key: 'goods', label: 'Hàng hóa', value: 18_920_000_000 },
      { key: 'service', label: 'Dịch vụ', value: 6_340_000_000 },
      { key: 'install', label: 'Lắp đặt, bảo trì', value: 2_810_000_000 },
      { key: 'scrap', label: 'Phế liệu', value: 640_000_000 },
      { key: 'other', label: 'Khác', value: 520_000_000 },
    ].map(g => ({ ...g, value: Math.round(g.value * f) })),
    alerts: [
      {
        level: 'danger',
        key: 'overdue90',
        params: { count: 3, amount: '184,9 tr' },
      },
      { level: 'warning', key: 'overCreditLimit', params: { count: 2 } },
      { level: 'info', key: 'notInvoiced', params: { count: 7 } },
    ],
  };
};

/** Nguồn MẪU (giả lập server). Khi có API: thay bằng 2 lời gọi `apiClient`. */
export const SAMPLE_SALES_SOURCE = createSampleSource((year, today) =>
  buildSampleSalesDashboard(today, year),
);
