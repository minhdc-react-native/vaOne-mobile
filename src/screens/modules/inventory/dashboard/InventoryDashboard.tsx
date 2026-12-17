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
  MonthlyFlowCard,
  RankedListCard,
  SERIES_COLORS,
  TileRow,
  percentChange,
  useDashboardFormat,
  useDashboardSnapshot,
  usePercent,
} from '@/components/dashboard';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { useSelectedYear } from '@/store/periodStore';
import { colors } from '@/theme';
import {
  ChartColumn,
  Gauge,
  Hourglass,
  Package,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  Repeat,
  Warehouse,
} from '@/theme/icons';
import {
  InventoryDashboardData,
  SAMPLE_INVENTORY_SOURCE,
  STOCK_AGE_KEYS,
} from './inventoryDashboardData';

/**
 * Dashboard phân hệ Hàng tồn kho (tab "Tổng quan").
 * Đang dùng dữ liệu mẫu — xem `inventoryDashboardData.ts`.
 *
 *  ┌ Giá trị hàng tồn kho ─ theo TK 152 / 153 / 155 / 156
 *  ├ Nhập kho tháng | Xuất kho tháng
 *  ├ Vòng quay hàng tồn | Số ngày tồn bình quân
 *  ├ Nhập – xuất 12 tháng
 *  ├ Tồn kho theo kho
 *  ├ Mặt hàng tồn giá trị lớn nhất
 *  ├ Tuổi tồn kho
 *  └ Cần chú ý
 */

const RECEIPT_COLOR = SERIES_COLORS[0];
const ISSUE_COLOR = SERIES_COLORS[1];

export const useInventoryDashboard = (year: number) => ({
  ...useDashboardSnapshot('inventory-dashboard', year, SAMPLE_INVENTORY_SOURCE),
  isSample: true as const,
});

export const InventoryDashboard: React.FC = () => {
  const year = useSelectedYear();
  const query = useInventoryDashboard(year);
  return (
    <DashboardScaffold query={query}>
      {(data, y) => <InventoryDashboardBody data={data} year={y} />}
    </DashboardScaffold>
  );
};

const InventoryDashboardBody: React.FC<{
  data: InventoryDashboardData;
  year: number;
}> = ({ data, year }) => {
  const { t } = useTranslation();
  const { compact } = useDashboardFormat();
  const { fmt } = useNumberFormat();
  const pct = usePercent();

  const months = useMemo(
    () =>
      data.monthly.map(m => ({ month: m.month, values: [m.receipt, m.issue] })),
    [data.monthly],
  );
  const warehouses = useMemo(
    () =>
      [...data.byWarehouse]
        .sort((a, b) => b.value - a.value)
        .map(w => ({
          key: w.code,
          title: w.name,
          sub: t('dashboard.inventory.warehouseSub', {
            code: w.code,
            count: w.itemCount,
          }),
          value: compact(w.value),
          valueSub: pct(
            data.stockValue ? (w.value / data.stockValue) * 100 : 0,
          ),
          amount: w.value,
          icon: Warehouse,
        })),
    [compact, data.byWarehouse, data.stockValue, pct, t],
  );
  const items = useMemo(
    () =>
      data.topItems.map(x => ({
        key: x.code,
        title: x.name,
        sub: `${x.code} · ${fmt(x.quantity, 'quantity')} ${x.unit}`,
        value: compact(x.value),
        amount: x.value,
      })),
    [compact, data.topItems, fmt],
  );
  const ageItems = useMemo(
    () =>
      STOCK_AGE_KEYS.map(k => ({
        key: k,
        label: t(`dashboard.inventory.age.${k}`),
        value: data.stockAge[k],
      })),
    [data.stockAge, t],
  );
  const ageTotal = ageItems.reduce((s, x) => s + x.value, 0);
  const slow = data.stockAge.d181_365 + data.stockAge.over365;
  const alerts = useMemo(
    () => data.alerts.map(a => ({ ...a, prefix: 'dashboard.inventory' })),
    [data.alerts],
  );

  return (
    <View>
      <HeroCard
        title={t('dashboard.inventory.stockValue')}
        icon={Package}
        value={data.stockValue}
        delta={{
          value: percentChange(data.stockValue, data.openingStockValue),
          suffix: t('dashboard.vsMonthStart'),
          upIsGood: false,
        }}
        segments={data.byAccount.map((a, i) => ({
          key: a.account,
          label: t(`dashboard.inventory.account.${a.account}`),
          value: a.value,
          color: SERIES_COLORS[i],
        }))}
      />

      <TileRow>
        <KpiTile
          label={t('dashboard.inventory.receiptMonth')}
          value={compact(data.receipt)}
          icon={PackagePlus}
          color={colors.info}
          tint={colors.infoLight}
          delta={percentChange(data.receipt, data.prevReceipt)}
          note={t('dashboard.inventory.slips', { count: data.receiptCount })}
        />
        <KpiTile
          label={t('dashboard.inventory.issueMonth')}
          value={compact(data.issue)}
          icon={PackageMinus}
          color={colors.warning}
          tint={colors.warningLight}
          delta={percentChange(data.issue, data.prevIssue)}
          note={t('dashboard.inventory.slips', { count: data.issueCount })}
        />
      </TileRow>
      <TileRow>
        <KpiTile
          label={t('dashboard.inventory.turnover')}
          value={t('dashboard.inventory.turnoverValue', {
            value: fmt(data.turnover, 'ratio'),
          })}
          icon={Repeat}
          color={colors.success}
          tint={colors.successLight}
          note={t('dashboard.inventory.turnoverNote')}
        />
        <KpiTile
          label={t('dashboard.inventory.stockDays')}
          value={t('dashboard.inventory.daysValue', { count: data.stockDays })}
          icon={Gauge}
          color={colors.purple}
          tint={colors.purpleLight}
          note={t('dashboard.inventory.stockDaysNote')}
        />
      </TileRow>

      <MonthlyFlowCard
        title={t('dashboard.inventory.flowYear', { year })}
        subtitle={t('dashboard.flowHint')}
        icon={ChartColumn}
        year={year}
        months={months}
        series={[
          {
            label: t('dashboard.inventory.receiptShort'),
            color: RECEIPT_COLOR,
          },
          { label: t('dashboard.inventory.issueShort'), color: ISSUE_COLOR },
        ]}
        net={{
          label: t('dashboard.inventory.net'),
          value: ([r, i]) => r - i,
        }}
      />

      <RankedListCard
        title={t('dashboard.inventory.byWarehouse')}
        subtitle={t('dashboard.inventory.byWarehouseHint', {
          count: warehouses.length,
        })}
        icon={Warehouse}
        items={warehouses}
      />

      <RankedListCard
        title={t('dashboard.inventory.topItems')}
        subtitle={t('dashboard.inventory.topItemsHint')}
        icon={PackageCheck}
        items={items}
        barColor={SERIES_COLORS[2]}
        numbered
      />

      <BucketCard
        title={t('dashboard.inventory.stockAge')}
        subtitle={t('dashboard.inventory.stockAgeHint')}
        icon={Hourglass}
        items={ageItems}
        colors={AGING_COLORS}
        summary={t('dashboard.inventory.slowSummary', {
          amount: compact(slow),
          percent: pct(ageTotal ? (slow / ageTotal) * 100 : 0),
        })}
      />

      <AlertsCard alerts={alerts} />
    </View>
  );
};
