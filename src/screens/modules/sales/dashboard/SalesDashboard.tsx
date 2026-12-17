import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AGING_COLORS,
  AlertsCard,
  BucketCard,
  DashboardScaffold,
  HeroCard,
  KpiTile,
  MetricListCard,
  MixDonutCard,
  MonthlyFlowCard,
  RankedListCard,
  SERIES_COLORS,
  TileRow,
  agingOverdue,
  percentChange,
  useAgingItems,
  useDashboardFormat,
  useDashboardSnapshot,
  useDueItems,
  usePercent,
} from '@/components/dashboard';
import { useSelectedYear } from '@/store/periodStore';
import { colors } from '@/theme';
import {
  BadgePercent,
  CalendarClock,
  ChartColumn,
  ChartPie,
  ClipboardList,
  HandCoins,
  Hourglass,
  ReceiptText,
  Users,
  WalletCards,
} from '@/theme/icons';
import { SAMPLE_SALES_SOURCE, SalesDashboardData } from './salesDashboardData';

/**
 * Dashboard phân hệ Bán hàng - phải thu (tab "Tổng quan").
 * Đang dùng dữ liệu mẫu — xem `salesDashboardData.ts`.
 *
 *  ┌ Tổng nợ phải thu ─ trong hạn / quá hạn
 *  ├ Doanh thu tháng | Đã thu tiền tháng
 *  ├ Kết quả bán hàng tháng (doanh thu thuần, giá vốn, lãi gộp)
 *  ├ Doanh thu – thu tiền 12 tháng
 *  ├ Tuổi nợ phải thu
 *  ├ Sắp đến hạn thu (30 ngày)
 *  ├ Khách hàng doanh thu lớn nhất
 *  ├ Đơn bán hàng chưa hoàn thành
 *  ├ Doanh thu theo nhóm hàng
 *  └ Cần chú ý
 */

const REVENUE_COLOR = SERIES_COLORS[0];
const COLLECTED_COLOR = SERIES_COLORS[2];

export const useSalesDashboard = (year: number) => ({
  ...useDashboardSnapshot('sales-dashboard', year, SAMPLE_SALES_SOURCE),
  isSample: true as const,
});

export const SalesDashboard: React.FC = () => {
  const year = useSelectedYear();
  const query = useSalesDashboard(year);
  return (
    <DashboardScaffold query={query}>
      {(data, y) => <SalesDashboardBody data={data} year={y} />}
    </DashboardScaffold>
  );
};

const SalesDashboardBody: React.FC<{
  data: SalesDashboardData;
  year: number;
}> = ({ data, year }) => {
  const { t } = useTranslation();
  const { compact } = useDashboardFormat();
  const pct = usePercent();
  const overdue = agingOverdue(data.aging);
  const agingItems = useAgingItems(data.aging);
  const dueItems = useDueItems(data.upcoming);

  const months = useMemo(
    () =>
      data.monthly.map(m => ({
        month: m.month,
        values: [m.revenue, m.collected],
      })),
    [data.monthly],
  );
  const customers = useMemo(
    () =>
      data.topCustomers.map(c => ({
        key: c.code,
        title: c.name,
        sub: t('dashboard.sales.owing', {
          code: c.code,
          amount: compact(c.balance),
        }),
        value: compact(c.turnover),
        valueSub: c.overdue
          ? t('dashboard.overdueAmount', { amount: compact(c.overdue) })
          : t('dashboard.notOverdue'),
        valueSubTone: c.overdue ? ('danger' as const) : ('muted' as const),
        amount: c.turnover,
      })),
    [compact, data.topCustomers, t],
  );
  const r = data.result;
  const netRevenue = r.grossRevenue - r.deductions;
  const grossProfit = netRevenue - r.cogs;
  const o = data.orders;
  const alerts = useMemo(
    () => data.alerts.map(a => ({ ...a, prefix: 'dashboard.sales' })),
    [data.alerts],
  );

  return (
    <View>
      <HeroCard
        title={t('dashboard.sales.receivable')}
        icon={WalletCards}
        value={data.receivable}
        delta={{
          value: percentChange(data.receivable, data.openingReceivable),
          suffix: t('dashboard.vsMonthStart'),
          upIsGood: false,
        }}
        note={t('dashboard.sales.advanceNote', {
          amount: compact(data.customerAdvance),
        })}
        segments={[
          {
            key: 'notDue',
            label: t('dashboard.aging.notDue'),
            value: data.aging.notDue,
            color: SERIES_COLORS[0],
          },
          {
            key: 'overdue',
            label: t('dashboard.overdue'),
            value: overdue,
            color: SERIES_COLORS[1],
          },
        ]}
      />

      <TileRow>
        <KpiTile
          label={t('dashboard.sales.revenueMonth')}
          value={compact(data.revenue)}
          icon={ReceiptText}
          color={colors.info}
          tint={colors.infoLight}
          delta={percentChange(data.revenue, data.prevRevenue)}
          note={t('dashboard.invoices', { count: data.invoiceCount })}
        />
        <KpiTile
          label={t('dashboard.sales.collectedMonth')}
          value={compact(data.collected)}
          icon={HandCoins}
          color={colors.success}
          tint={colors.successLight}
          delta={percentChange(data.collected, data.prevCollected)}
          note={t('dashboard.vouchers', { count: data.collectedCount })}
        />
      </TileRow>

      <MetricListCard
        title={t('dashboard.sales.result')}
        subtitle={t('dashboard.thisMonth')}
        icon={BadgePercent}
        rows={[
          {
            key: 'gross',
            label: t('dashboard.sales.grossRevenue'),
            value: compact(r.grossRevenue),
          },
          {
            key: 'deductions',
            label: t('dashboard.sales.deductions'),
            value: `−${compact(r.deductions)}`,
          },
          {
            key: 'net',
            label: t('dashboard.sales.netRevenue'),
            value: compact(netRevenue),
            total: true,
          },
          {
            key: 'cogs',
            label: t('dashboard.sales.cogs'),
            value: `−${compact(r.cogs)}`,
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
            value: pct(netRevenue ? (grossProfit / netRevenue) * 100 : 0),
            progress: netRevenue ? (grossProfit / netRevenue) * 100 : 0,
            progressColor: SERIES_COLORS[2],
          },
        ]}
      />

      <MonthlyFlowCard
        title={t('dashboard.sales.flowYear', { year })}
        subtitle={t('dashboard.flowHint')}
        icon={ChartColumn}
        year={year}
        months={months}
        series={[
          { label: t('dashboard.sales.revenueShort'), color: REVENUE_COLOR },
          {
            label: t('dashboard.sales.collectedShort'),
            color: COLLECTED_COLOR,
          },
        ]}
        net={{
          label: t('dashboard.sales.net'),
          value: ([rev, col]) => rev - col,
          neutral: true,
        }}
      />

      <BucketCard
        title={t('dashboard.sales.aging')}
        subtitle={t('dashboard.agingHint')}
        icon={Hourglass}
        items={agingItems}
        colors={AGING_COLORS}
        summary={t('dashboard.overdueSummary', {
          amount: compact(overdue),
          percent: pct(data.receivable ? (overdue / data.receivable) * 100 : 0),
        })}
      />

      <RankedListCard
        title={t('dashboard.sales.upcoming')}
        subtitle={t('dashboard.upcomingHint')}
        icon={CalendarClock}
        items={dueItems}
        empty={t('dashboard.noUpcoming')}
      />

      <RankedListCard
        title={t('dashboard.sales.topCustomers', { year })}
        subtitle={t('dashboard.sales.topCustomersHint')}
        icon={Users}
        items={customers}
        barColor={REVENUE_COLOR}
        numbered
      />

      <MetricListCard
        title={t('dashboard.sales.orders')}
        subtitle={t('dashboard.ordersOpen', { count: o.openCount })}
        icon={ClipboardList}
        rows={[
          {
            key: 'ordered',
            label: t('dashboard.sales.ordered'),
            value: compact(o.orderedValue),
          },
          {
            key: 'delivered',
            label: t('dashboard.sales.delivered'),
            value: `${compact(o.deliveredValue)} · ${pct(
              o.orderedValue ? (o.deliveredValue / o.orderedValue) * 100 : 0,
            )}`,
            progress: o.orderedValue
              ? (o.deliveredValue / o.orderedValue) * 100
              : 0,
            progressColor: SERIES_COLORS[0],
          },
          {
            key: 'invoiced',
            label: t('dashboard.sales.invoiced'),
            value: `${compact(o.invoicedValue)} · ${pct(
              o.orderedValue ? (o.invoicedValue / o.orderedValue) * 100 : 0,
            )}`,
            progress: o.orderedValue
              ? (o.invoicedValue / o.orderedValue) * 100
              : 0,
            progressColor: SERIES_COLORS[2],
          },
          {
            key: 'remaining',
            label: t('dashboard.sales.toDeliver'),
            value: compact(o.orderedValue - o.deliveredValue),
            total: true,
          },
        ]}
      />

      <MixDonutCard
        title={t('dashboard.sales.byGroup', { year })}
        subtitle={t('dashboard.mixHint')}
        icon={ChartPie}
        items={data.byGroup}
        totalLabel={t('dashboard.sales.revenueShort')}
      />

      <AlertsCard alerts={alerts} />
    </View>
  );
};
