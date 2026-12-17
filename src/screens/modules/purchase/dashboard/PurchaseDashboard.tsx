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
  Banknote,
  CalendarClock,
  ChartColumn,
  ChartPie,
  ClipboardList,
  Hourglass,
  PackagePlus,
  Receipt,
  ShoppingCart,
  Truck,
  WalletCards,
} from '@/theme/icons';
import {
  PurchaseDashboardData,
  SAMPLE_PURCHASE_SOURCE,
} from './purchaseDashboardData';

/**
 * Dashboard phân hệ Mua hàng - phải trả (tab "Tổng quan").
 * Đang dùng dữ liệu mẫu — xem `purchaseDashboardData.ts`.
 *
 *  ┌ Tổng nợ phải trả ─ trong hạn / quá hạn
 *  ├ Mua hàng tháng | Đã trả NCC tháng
 *  ├ Thuế GTGT đầu vào | Đã trả trước NCC
 *  ├ Mua hàng – thanh toán 12 tháng
 *  ├ Tuổi nợ phải trả
 *  ├ Sắp đến hạn trả (30 ngày)
 *  ├ Nhà cung cấp dư nợ lớn nhất
 *  ├ Đơn mua hàng đang thực hiện
 *  ├ Cơ cấu mua theo nhóm hàng
 *  └ Cần chú ý
 */

const PURCHASE_COLOR = SERIES_COLORS[0];
const PAID_COLOR = SERIES_COLORS[1];

export const usePurchaseDashboard = (year: number) => ({
  ...useDashboardSnapshot('purchase-dashboard', year, SAMPLE_PURCHASE_SOURCE),
  isSample: true as const,
});

export const PurchaseDashboard: React.FC = () => {
  const year = useSelectedYear();
  const query = usePurchaseDashboard(year);
  return (
    <DashboardScaffold query={query}>
      {(data, y) => <PurchaseDashboardBody data={data} year={y} />}
    </DashboardScaffold>
  );
};

const PurchaseDashboardBody: React.FC<{
  data: PurchaseDashboardData;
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
      data.monthly.map(m => ({ month: m.month, values: [m.purchase, m.paid] })),
    [data.monthly],
  );
  const suppliers = useMemo(
    () =>
      data.topSuppliers.map(s => ({
        key: s.code,
        title: s.name,
        sub: s.code,
        value: compact(s.balance),
        valueSub: s.overdue
          ? t('dashboard.overdueAmount', { amount: compact(s.overdue) })
          : t('dashboard.notOverdue'),
        valueSubTone: s.overdue ? ('danger' as const) : ('muted' as const),
        amount: s.balance,
      })),
    [compact, data.topSuppliers, t],
  );
  const o = data.orders;
  const alerts = useMemo(
    () => data.alerts.map(a => ({ ...a, prefix: 'dashboard.purchase' })),
    [data.alerts],
  );

  return (
    <View>
      <HeroCard
        title={t('dashboard.purchase.payable')}
        icon={WalletCards}
        value={data.payable}
        delta={{
          value: percentChange(data.payable, data.openingPayable),
          suffix: t('dashboard.vsMonthStart'),
          upIsGood: false,
        }}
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
          label={t('dashboard.purchase.purchaseMonth')}
          value={compact(data.purchase)}
          icon={ShoppingCart}
          color={colors.info}
          tint={colors.infoLight}
          delta={percentChange(data.purchase, data.prevPurchase)}
          upIsGood={false}
          note={t('dashboard.invoices', { count: data.purchaseCount })}
        />
        <KpiTile
          label={t('dashboard.purchase.paidMonth')}
          value={compact(data.paid)}
          icon={Banknote}
          color={colors.warning}
          tint={colors.warningLight}
          delta={percentChange(data.paid, data.prevPaid)}
          note={t('dashboard.vouchers', { count: data.paidCount })}
        />
      </TileRow>
      <TileRow>
        <KpiTile
          label={t('dashboard.purchase.inputVat')}
          value={compact(data.inputVat)}
          icon={Receipt}
          color={colors.purple}
          tint={colors.purpleLight}
          note={t('dashboard.thisMonth')}
        />
        <KpiTile
          label={t('dashboard.purchase.advance')}
          value={compact(data.advance)}
          icon={Truck}
          color={colors.success}
          tint={colors.successLight}
          note={t('dashboard.purchase.advanceNote')}
        />
      </TileRow>

      <MonthlyFlowCard
        title={t('dashboard.purchase.flowYear', { year })}
        subtitle={t('dashboard.flowHint')}
        icon={ChartColumn}
        year={year}
        months={months}
        series={[
          {
            label: t('dashboard.purchase.purchaseShort'),
            color: PURCHASE_COLOR,
          },
          { label: t('dashboard.purchase.paidShort'), color: PAID_COLOR },
        ]}
        net={{
          label: t('dashboard.purchase.net'),
          value: ([p, paid]) => p - paid,
          neutral: true,
        }}
      />

      <BucketCard
        title={t('dashboard.purchase.aging')}
        subtitle={t('dashboard.agingHint')}
        icon={Hourglass}
        items={agingItems}
        colors={AGING_COLORS}
        summary={t('dashboard.overdueSummary', {
          amount: compact(overdue),
          percent: pct(data.payable ? (overdue / data.payable) * 100 : 0),
        })}
      />

      <RankedListCard
        title={t('dashboard.purchase.upcoming')}
        subtitle={t('dashboard.upcomingHint')}
        icon={CalendarClock}
        items={dueItems}
        empty={t('dashboard.noUpcoming')}
      />

      <RankedListCard
        title={t('dashboard.purchase.topSuppliers')}
        subtitle={t('dashboard.purchase.topSuppliersHint')}
        icon={PackagePlus}
        items={suppliers}
        numbered
      />

      <MetricListCard
        title={t('dashboard.purchase.orders')}
        subtitle={t('dashboard.ordersOpen', { count: o.openCount })}
        icon={ClipboardList}
        rows={[
          {
            key: 'ordered',
            label: t('dashboard.purchase.ordered'),
            value: compact(o.orderedValue),
          },
          {
            key: 'received',
            label: t('dashboard.purchase.received'),
            value: `${compact(o.receivedValue)} · ${pct(
              o.orderedValue ? (o.receivedValue / o.orderedValue) * 100 : 0,
            )}`,
            progress: o.orderedValue
              ? (o.receivedValue / o.orderedValue) * 100
              : 0,
            progressColor: SERIES_COLORS[0],
          },
          {
            key: 'invoiced',
            label: t('dashboard.purchase.invoiced'),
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
            label: t('dashboard.purchase.toReceive'),
            value: compact(o.orderedValue - o.receivedValue),
            total: true,
          },
        ]}
      />

      <MixDonutCard
        title={t('dashboard.purchase.byGroup', { year })}
        subtitle={t('dashboard.mixHint')}
        icon={ChartPie}
        items={data.byGroup}
        totalLabel={t('dashboard.purchase.purchaseShort')}
      />

      <AlertsCard alerts={alerts} />
    </View>
  );
};
