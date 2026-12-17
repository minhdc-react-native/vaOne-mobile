/**
 * Dashboard tổng thể (Trang chủ): kiểu dữ liệu + cách tổng hợp + DỮ LIỆU MẪU.
 *
 * Gom số liệu chính của 5 phân hệ: Tiền mặt - tiền gửi, Mua hàng - phải trả,
 * Bán hàng - phải thu, Hàng tồn kho, Tài sản - công cụ.
 * Đề xuất API (snapshot, xem `@/components/dashboard/dashboardSnapshot.ts`):
 *   GET  /api/app/dashboard/overview?year=
 *   POST /api/app/dashboard/overview/refresh?year=   (làm mới cả 5 phân hệ)
 * Server dựng từ snapshot của từng phân hệ bằng đúng phép gộp ở
 * `composeOverview` (để số trên Trang chủ luôn khớp số trong phân hệ).
 * Giống web: vaOnline2026 `src/features/home/overview/overviewDashboardData.ts`.
 */
import { createSampleSource } from '@/components/dashboard/dashboardSnapshot';
import {
  DashboardAlert,
  agingOverdue,
} from '@/components/dashboard/dashboardUtils';
import {
  CashBankDashboardData,
  buildSampleCashBankDashboard,
} from '@/screens/modules/cashBank/dashboard/cashBankDashboardData';
import {
  PurchaseDashboardData,
  buildSamplePurchaseDashboard,
} from '@/screens/modules/purchase/dashboard/purchaseDashboardData';
import {
  SalesDashboardData,
  buildSampleSalesDashboard,
} from '@/screens/modules/sales/dashboard/salesDashboardData';
import {
  InventoryDashboardData,
  buildSampleInventoryDashboard,
} from '@/screens/modules/inventory/dashboard/inventoryDashboardData';
import {
  AssetsDashboardData,
  buildSampleAssetsDashboard,
} from '@/screens/modules/assets/dashboard/assetsDashboardData';

/** Phân hệ nguồn của 1 số / cảnh báo (khớp route drawer + key i18n `menu.*`) */
export type OverviewModule =
  | 'cashBank'
  | 'purchase'
  | 'sales'
  | 'inventory'
  | 'assets';

/** 1 chỉ số: giá trị hiện tại + giá trị kỳ so sánh */
export interface OverviewKpi {
  value: number;
  previous: number;
}

export interface OverviewDashboardData {
  /** yyyy-MM-dd */
  asOf: string;
  /** Số dư (so với đầu tháng) */
  cash: OverviewKpi;
  receivable: OverviewKpi & { overdue: number };
  payable: OverviewKpi & { overdue: number };
  inventory: OverviewKpi;
  /** Giá trị còn lại TSCĐ (so với đầu năm) */
  fixedAssets: OverviewKpi;
  /** Phát sinh tháng này (so với tháng trước) */
  revenue: OverviewKpi;
  purchase: OverviewKpi;
  /** Kết quả bán hàng tháng này */
  netRevenue: number;
  cogs: number;
  /** Chi phí khấu hao + phân bổ tháng này */
  depreciation: number;
  /** 12 tháng: doanh thu, mua hàng, thu tiền, chi tiền */
  monthly: {
    year: number;
    month: number;
    revenue: number;
    purchase: number;
    receipt: number;
    payment: number;
  }[];
  /** Cảnh báo của các phân hệ, nặng trước */
  alerts: (DashboardAlert & { module: OverviewModule })[];
}

const LEVEL_ORDER: Record<DashboardAlert['level'], number> = {
  danger: 0,
  warning: 1,
  info: 2,
};

/** Gộp số liệu 5 phân hệ thành dashboard tổng thể (hàm thuần) */
export const composeOverview = (m: {
  cashBank: CashBankDashboardData;
  purchase: PurchaseDashboardData;
  sales: SalesDashboardData;
  inventory: InventoryDashboardData;
  assets: AssetsDashboardData;
}): OverviewDashboardData => {
  const { cashBank, purchase, sales, inventory, assets } = m;
  const tag = (module: OverviewModule, list: DashboardAlert[]) =>
    list.map(a => ({ ...a, module }));
  return {
    asOf: cashBank.asOf,
    cash: {
      value: cashBank.cashBalance + cashBank.bankBalance,
      previous: cashBank.openingBalance,
    },
    receivable: {
      value: sales.receivable,
      previous: sales.openingReceivable,
      overdue: agingOverdue(sales.aging),
    },
    payable: {
      value: purchase.payable,
      previous: purchase.openingPayable,
      overdue: agingOverdue(purchase.aging),
    },
    inventory: {
      value: inventory.stockValue,
      previous: inventory.openingStockValue,
    },
    fixedAssets: {
      value: assets.originalCost - assets.accumulatedDepreciation,
      previous: assets.openingNetValue,
    },
    revenue: { value: sales.revenue, previous: sales.prevRevenue },
    purchase: { value: purchase.purchase, previous: purchase.prevPurchase },
    netRevenue: sales.result.grossRevenue - sales.result.deductions,
    cogs: sales.result.cogs,
    depreciation: assets.depreciation + assets.allocation,
    monthly: cashBank.monthly.map((c, i) => ({
      year: c.year,
      month: c.month,
      revenue: sales.monthly[i]?.revenue ?? 0,
      purchase: purchase.monthly[i]?.purchase ?? 0,
      receipt: c.receipt,
      payment: c.payment,
    })),
    alerts: [
      ...tag('cashBank', cashBank.alerts),
      ...tag('sales', sales.alerts),
      ...tag('purchase', purchase.alerts),
      ...tag('inventory', inventory.alerts),
      ...tag('assets', assets.alerts),
    ].sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]),
  };
};

export const buildSampleOverviewDashboard = (
  today = new Date(),
  year = today.getFullYear(),
) =>
  composeOverview({
    cashBank: buildSampleCashBankDashboard(today, year),
    purchase: buildSamplePurchaseDashboard(today, year),
    sales: buildSampleSalesDashboard(today, year),
    inventory: buildSampleInventoryDashboard(today, year),
    assets: buildSampleAssetsDashboard(today, year),
  });

/** Nguồn MẪU (giả lập server). Khi có API: thay bằng 2 lời gọi `apiClient`. */
export const SAMPLE_OVERVIEW_SOURCE = createSampleSource((year, today) =>
  buildSampleOverviewDashboard(today, year),
);
