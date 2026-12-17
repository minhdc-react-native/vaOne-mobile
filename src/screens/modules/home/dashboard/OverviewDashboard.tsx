import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AlertsCard,
  DashboardCard,
  DashboardScaffold,
  KpiTile,
  MetricListCard,
  MonthlyFlowCard,
  SERIES_COLORS,
  TileRow,
  percentChange,
  useDashboardFormat,
  useDashboardSnapshot,
  usePercent,
} from '@/components/dashboard';
import { useSelectedYear } from '@/store/periodStore';
import { colors } from '@/theme';
import {
  BadgePercent,
  Building2,
  ChartColumn,
  CircleCheck,
  HandCoins,
  Package,
  ReceiptText,
  Scale,
  ShoppingCart,
  Wallet,
  WalletCards,
} from '@/theme/icons';
import type { DrawerParamList } from '@/navigation/types';
import {
  OverviewDashboardData,
  OverviewModule,
  SAMPLE_OVERVIEW_SOURCE,
} from './overviewDashboardData';

/**
 * Dashboard tổng thể (Trang chủ): số chính của 5 phân hệ.
 * Đang dùng dữ liệu mẫu — xem `overviewDashboardData.ts`.
 *
 *  ┌ 6 ô chỉ số (chạm để mở phân hệ): Tiền, Doanh thu tháng, Phải thu,
 *  │ Phải trả, Hàng tồn kho, TSCĐ còn lại
 *  ├ Kết quả kinh doanh tháng (doanh thu thuần, giá vốn, lãi gộp, khấu hao)
 *  ├ Công nợ: phải thu / phải trả, tỷ lệ quá hạn
 *  ├ Doanh thu – mua hàng 12 tháng
 *  └ Thu – chi tiền 12 tháng
 * Tab "Cần chú ý" (view = 'alerts'): cảnh báo của mọi phân hệ, gom theo phân hệ.
 */

/** Phân hệ -> route trên drawer + key tên ở i18n */
const MODULE_ROUTE: Record<OverviewModule, keyof DrawerParamList> = {
  cashBank: 'CashBank',
  purchase: 'Purchase',
  sales: 'Sales',
  inventory: 'Inventory',
  assets: 'Assets',
};

export const useOverviewDashboard = (year: number) => ({
  ...useDashboardSnapshot('overview-dashboard', year, SAMPLE_OVERVIEW_SOURCE),
  isSample: true as const,
});

export const OverviewDashboard: React.FC<{
  /** `overview`: số liệu tổng hợp · `alerts`: cảnh báo của các phân hệ */
  view?: 'overview' | 'alerts';
  /** Mở phân hệ khi chạm ô chỉ số */
  onOpenModule?: (route: keyof DrawerParamList) => void;
}> = ({ view = 'overview', onOpenModule }) => {
  const year = useSelectedYear();
  const query = useOverviewDashboard(year);
  return (
    <DashboardScaffold query={query}>
      {(data, y) =>
        view === 'alerts' ? (
          <OverviewAlerts data={data} />
        ) : (
          <OverviewDashboardBody
            data={data}
            year={y}
            onOpenModule={onOpenModule}
          />
        )
      }
    </DashboardScaffold>
  );
};

const LEVEL_RANK = { danger: 0, warning: 1, info: 2 } as const;

/** Tab "Cần chú ý": cảnh báo gom theo phân hệ, phân hệ có cảnh báo nặng hơn đứng trước */
const OverviewAlerts: React.FC<{ data: OverviewDashboardData }> = ({
  data,
}) => {
  const { t } = useTranslation();
  const groups = useMemo(() => {
    const map = new Map<OverviewModule, OverviewDashboardData['alerts']>();
    for (const a of data.alerts) {
      map.set(a.module, [...(map.get(a.module) ?? []), a]);
    }
    return [...map.entries()].sort(
      ([, a], [, b]) =>
        Math.min(...a.map(x => LEVEL_RANK[x.level])) -
        Math.min(...b.map(x => LEVEL_RANK[x.level])),
    );
  }, [data.alerts]);

  if (!groups.length) {
    return (
      <DashboardCard title={t('dashboard.alertsTitle')} icon={CircleCheck}>
        <Text style={styles.empty}>{t('dashboard.noAlerts')}</Text>
      </DashboardCard>
    );
  }
  return (
    <View>
      {groups.map(([module, list]) => (
        <AlertsCard
          key={module}
          title={t(`menu.${module}`)}
          alerts={list.map(a => ({ ...a, prefix: `dashboard.${module}` }))}
        />
      ))}
    </View>
  );
};

const OverviewDashboardBody: React.FC<{
  data: OverviewDashboardData;
  year: number;
  onOpenModule?: (route: keyof DrawerParamList) => void;
}> = ({ data, year, onOpenModule }) => {
  const { t } = useTranslation();
  const { compact } = useDashboardFormat();
  const pct = usePercent();
  const open = (m: OverviewModule) =>
    onOpenModule ? () => onOpenModule(MODULE_ROUTE[m]) : undefined;

  const grossProfit = data.netRevenue - data.cogs;
  const margin = data.netRevenue ? (grossProfit / data.netRevenue) * 100 : 0;
  const recOverduePct = data.receivable.value
    ? (data.receivable.overdue / data.receivable.value) * 100
    : 0;
  const payOverduePct = data.payable.value
    ? (data.payable.overdue / data.payable.value) * 100
    : 0;
  const netDebt = data.receivable.value - data.payable.value;

  const salesMonths = useMemo(
    () =>
      data.monthly.map(m => ({
        month: m.month,
        values: [m.revenue, m.purchase],
      })),
    [data.monthly],
  );
  const cashMonths = useMemo(
    () =>
      data.monthly.map(m => ({
        month: m.month,
        values: [m.receipt, m.payment],
      })),
    [data.monthly],
  );

  return (
    <View>
      <TileRow>
        <KpiTile
          label={t('dashboard.overview.cash')}
          value={compact(data.cash.value)}
          icon={Wallet}
          color={colors.info}
          tint={colors.infoLight}
          delta={percentChange(data.cash.value, data.cash.previous)}
          note={t('dashboard.vsMonthStart')}
          onPress={open('cashBank')}
        />
        <KpiTile
          label={t('dashboard.overview.revenue')}
          value={compact(data.revenue.value)}
          icon={ReceiptText}
          color={colors.success}
          tint={colors.successLight}
          delta={percentChange(data.revenue.value, data.revenue.previous)}
          note={t('dashboard.vsPrevMonth')}
          onPress={open('sales')}
        />
      </TileRow>
      <TileRow>
        <KpiTile
          label={t('dashboard.overview.receivable')}
          value={compact(data.receivable.value)}
          icon={HandCoins}
          color={colors.primaryDark}
          tint={colors.primaryLight}
          delta={percentChange(data.receivable.value, data.receivable.previous)}
          upIsGood={false}
          note={t('dashboard.overdueAmount', {
            amount: compact(data.receivable.overdue),
          })}
          onPress={open('sales')}
        />
        <KpiTile
          label={t('dashboard.overview.payable')}
          value={compact(data.payable.value)}
          icon={ShoppingCart}
          color={colors.warning}
          tint={colors.warningLight}
          delta={percentChange(data.payable.value, data.payable.previous)}
          upIsGood={false}
          note={t('dashboard.overdueAmount', {
            amount: compact(data.payable.overdue),
          })}
          onPress={open('purchase')}
        />
      </TileRow>
      <TileRow>
        <KpiTile
          label={t('dashboard.overview.inventory')}
          value={compact(data.inventory.value)}
          icon={Package}
          color={colors.purple}
          tint={colors.purpleLight}
          delta={percentChange(data.inventory.value, data.inventory.previous)}
          upIsGood={false}
          note={t('dashboard.vsMonthStart')}
          onPress={open('inventory')}
        />
        <KpiTile
          label={t('dashboard.overview.fixedAssets')}
          value={compact(data.fixedAssets.value)}
          icon={Building2}
          color={colors.secondary}
          tint={colors.background}
          delta={percentChange(
            data.fixedAssets.value,
            data.fixedAssets.previous,
          )}
          note={t('dashboard.vsYearStart')}
          onPress={open('assets')}
        />
      </TileRow>

      <MetricListCard
        title={t('dashboard.overview.result')}
        subtitle={t('dashboard.thisMonth')}
        icon={BadgePercent}
        rows={[
          {
            key: 'net',
            label: t('dashboard.sales.netRevenue'),
            value: compact(data.netRevenue),
          },
          {
            key: 'cogs',
            label: t('dashboard.sales.cogs'),
            value: `−${compact(data.cogs)}`,
          },
          {
            key: 'profit',
            label: t('dashboard.sales.grossProfit'),
            value: compact(grossProfit),
            total: true,
            tone: grossProfit >= 0 ? 'good' : 'bad',
          },
          {
            key: 'margin',
            label: t('dashboard.sales.grossMargin'),
            value: pct(margin),
            progress: margin,
            progressColor: SERIES_COLORS[2],
          },
          {
            key: 'depreciation',
            label: t('dashboard.overview.depreciation'),
            value: compact(data.depreciation),
          },
        ]}
      />

      <MetricListCard
        title={t('dashboard.overview.debts')}
        subtitle={t('dashboard.overview.debtsHint')}
        icon={Scale}
        rows={[
          {
            key: 'receivable',
            label: t('dashboard.overview.receivable'),
            value: compact(data.receivable.value),
          },
          {
            key: 'recOverdue',
            label: t('dashboard.overview.overdueShare'),
            value: `${compact(data.receivable.overdue)} · ${pct(
              recOverduePct,
            )}`,
            progress: recOverduePct,
            progressColor: SERIES_COLORS[1],
          },
          {
            key: 'payable',
            label: t('dashboard.overview.payable'),
            value: compact(data.payable.value),
          },
          {
            key: 'payOverdue',
            label: t('dashboard.overview.overdueShare'),
            value: `${compact(data.payable.overdue)} · ${pct(payOverduePct)}`,
            progress: payOverduePct,
            progressColor: SERIES_COLORS[1],
          },
          {
            key: 'netDebt',
            label: t('dashboard.overview.netDebt'),
            value: compact(netDebt),
            total: true,
            tone: netDebt >= 0 ? 'good' : 'bad',
          },
        ]}
      />

      <MonthlyFlowCard
        title={t('dashboard.overview.salesFlow', { year })}
        subtitle={t('dashboard.flowHint')}
        icon={ChartColumn}
        year={year}
        months={salesMonths}
        series={[
          { label: t('dashboard.sales.revenueShort'), color: SERIES_COLORS[0] },
          {
            label: t('dashboard.purchase.purchaseShort'),
            color: SERIES_COLORS[1],
          },
        ]}
      />

      <MonthlyFlowCard
        title={t('dashboard.cashBank.flowYear', { year })}
        subtitle={t('dashboard.flowHint')}
        icon={WalletCards}
        year={year}
        months={cashMonths}
        series={[
          {
            label: t('dashboard.cashBank.receiptShort'),
            color: SERIES_COLORS[0],
          },
          {
            label: t('dashboard.cashBank.paymentShort'),
            color: SERIES_COLORS[1],
          },
        ]}
        net={{
          label: t('dashboard.cashBank.net'),
          value: ([r, p]) => r - p,
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: colors.textMuted },
});
