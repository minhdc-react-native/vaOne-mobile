/**
 * Dashboard Mua hàng - phải trả: kiểu dữ liệu + DỮ LIỆU MẪU.
 *
 * Chưa có API. Đề xuất (snapshot, xem `@/components/dashboard/dashboardSnapshot.ts`):
 *   GET  /api/app/dashboard/purchase?year=
 *   POST /api/app/dashboard/purchase/refresh?year=
 * Số tiền là tiền hạch toán. Phải trả = dư Có TK 331 (chi tiết theo NCC),
 * trả trước = dư Nợ TK 331. Giá trị mua chưa gồm thuế GTGT.
 * Giống web: vaOnline2026 `src/features/purchase-payable/dashboard/purchaseDashboardData.ts`.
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

export interface PurchaseDashboardData {
  /** yyyy-MM-dd */
  asOf: string;
  /** Tổng nợ phải trả NCC hiện tại / đầu tháng */
  payable: number;
  openingPayable: number;
  /** Đã trả trước cho NCC (dư Nợ 331) */
  advance: number;
  aging: AgingBuckets;
  /** Giá trị hàng mua tháng này / tháng trước (chưa VAT) + số hóa đơn */
  purchase: number;
  prevPurchase: number;
  purchaseCount: number;
  /** Đã trả NCC tháng này / tháng trước + số chứng từ */
  paid: number;
  prevPaid: number;
  paidCount: number;
  /** Thuế GTGT đầu vào tháng này */
  inputVat: number;
  /** 12 tháng của năm: giá trị mua / đã trả */
  monthly: { year: number; month: number; purchase: number; paid: number }[];
  /** NCC có dư nợ lớn nhất */
  topSuppliers: PartnerDebt[];
  /** Khoản đến hạn trả trong 30 ngày tới (sớm nhất trước) */
  upcoming: DueItem[];
  /** Đơn mua hàng đang thực hiện */
  orders: {
    openCount: number;
    orderedValue: number;
    receivedValue: number;
    invoicedValue: number;
  };
  /** Giá trị mua trong năm theo nhóm vật tư hàng hóa */
  byGroup: { key: string; label: string; value: number }[];
  alerts: DashboardAlert[];
}

/** Mua / trả mẫu theo tháng (triệu đồng) */
const SAMPLE_MONTHLY: [number, number][] = [
  [2_840, 2_510],
  [1_960, 2_230],
  [3_420, 2_980],
  [3_150, 3_260],
  [3_680, 3_120],
  [3_310, 3_540],
  [3_560, 3_080],
  [3_940, 3_710],
  [3_210, 3_350],
  [4_280, 3_760],
  [3_870, 4_020],
  [2_960, 2_640],
];

export const buildSamplePurchaseDashboard = (
  today = new Date(),
  year = today.getFullYear(),
): PurchaseDashboardData => {
  const f = sampleYearFactor(year);
  const monthly = sampleMonthPairs(year, today, SAMPLE_MONTHLY).map(m => ({
    year: m.year,
    month: m.month,
    purchase: m.a,
    paid: m.b,
  }));
  const cur = today.getMonth();
  const [purchase, paid] = SAMPLE_MONTHLY[cur];
  const [prevPurchase, prevPaid] = SAMPLE_MONTHLY[(cur + 11) % 12];
  const aging: AgingBuckets = {
    notDue: 3_126_400_000,
    d1_30: 684_200_000,
    d31_60: 312_500_000,
    d61_90: 128_900_000,
    over90: 96_300_000,
  };
  const payable = Object.values(aging).reduce((s, v) => s + v, 0);
  return {
    asOf: isoAddDays(today, 0),
    payable,
    openingPayable: payable - 214_000_000,
    advance: 186_500_000,
    aging,
    purchase: purchase * 1e6,
    prevPurchase: prevPurchase * 1e6,
    purchaseCount: 64,
    paid: paid * 1e6,
    prevPaid: prevPaid * 1e6,
    paidCount: 47,
    inputVat: Math.round(purchase * 0.082) * 1e6,
    monthly,
    topSuppliers: [
      {
        code: 'NCC001',
        name: 'Công ty CP Thép Hòa Phát',
        balance: 1_284_600_000,
        overdue: 212_000_000,
        turnover: Math.round(9_860_000_000 * f),
      },
      {
        code: 'NCC014',
        name: 'Công ty TNHH Nhựa Tiền Phong',
        balance: 846_300_000,
        overdue: 0,
        turnover: Math.round(6_420_000_000 * f),
      },
      {
        code: 'NCC007',
        name: 'Công ty CP Bao bì Sài Gòn',
        balance: 612_800_000,
        overdue: 154_700_000,
        turnover: Math.round(4_180_000_000 * f),
      },
      {
        code: 'NCC022',
        name: 'Công ty TNHH Vận tải Minh Long',
        balance: 438_200_000,
        overdue: 96_300_000,
        turnover: Math.round(2_740_000_000 * f),
      },
      {
        code: 'NCC031',
        name: 'Công ty CP Điện máy Thành Đạt',
        balance: 297_500_000,
        overdue: 0,
        turnover: Math.round(1_960_000_000 * f),
      },
    ],
    upcoming: [
      {
        voucherNo: 'HDM0458',
        partnerName: 'Công ty CP Thép Hòa Phát',
        dueDate: isoAddDays(today, 2),
        amount: 418_000_000,
      },
      {
        voucherNo: 'HDM0461',
        partnerName: 'Công ty TNHH Nhựa Tiền Phong',
        dueDate: isoAddDays(today, 5),
        amount: 265_400_000,
      },
      {
        voucherNo: 'HDM0466',
        partnerName: 'Công ty CP Bao bì Sài Gòn',
        dueDate: isoAddDays(today, 9),
        amount: 182_600_000,
      },
      {
        voucherNo: 'HDM0472',
        partnerName: 'Công ty CP Điện máy Thành Đạt',
        dueDate: isoAddDays(today, 16),
        amount: 97_300_000,
      },
    ],
    orders: {
      openCount: 18,
      orderedValue: 4_386_000_000,
      receivedValue: 2_914_000_000,
      invoicedValue: 2_472_000_000,
    },
    byGroup: [
      { key: 'material', label: 'Nguyên vật liệu', value: 18_420_000_000 },
      { key: 'goods', label: 'Hàng hóa', value: 12_960_000_000 },
      { key: 'packaging', label: 'Bao bì', value: 3_840_000_000 },
      { key: 'service', label: 'Dịch vụ mua ngoài', value: 2_710_000_000 },
      { key: 'tools', label: 'Công cụ dụng cụ', value: 1_260_000_000 },
      { key: 'fuel', label: 'Nhiên liệu', value: 820_000_000 },
      { key: 'other', label: 'Khác', value: 430_000_000 },
    ].map(g => ({ ...g, value: Math.round(g.value * f) })),
    alerts: [
      {
        level: 'danger',
        key: 'overdue90',
        params: { count: 2, amount: '96,3 tr' },
      },
      { level: 'warning', key: 'dueSoon', params: { count: 2, days: 7 } },
      { level: 'info', key: 'inputInvoices', params: { count: 12 } },
    ],
  };
};

/** Nguồn MẪU (giả lập server). Khi có API: thay bằng 2 lời gọi `apiClient`. */
export const SAMPLE_PURCHASE_SOURCE = createSampleSource((year, today) =>
  buildSamplePurchaseDashboard(today, year),
);
