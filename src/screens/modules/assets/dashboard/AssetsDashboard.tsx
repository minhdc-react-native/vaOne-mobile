import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AlertsCard,
  DashboardScaffold,
  HeroCard,
  KpiTile,
  MetricListCard,
  MixDonutCard,
  MonthlyFlowCard,
  OTHER_COLOR,
  RankedListCard,
  SERIES_COLORS,
  TileRow,
  daysUntil,
  percentChange,
  useDashboardFormat,
  useDashboardSnapshot,
  usePercent,
} from '@/components/dashboard';
import { useSelectedYear } from '@/store/periodStore';
import { formatDate } from '@/utils/format';
import { colors } from '@/theme';
import {
  ArrowLeftRight,
  Boxes,
  Building2,
  ChartColumn,
  ChartPie,
  ClipboardList,
  Hourglass,
  Percent,
  TrendingDown,
  Wrench,
} from '@/theme/icons';
import {
  AssetsDashboardData,
  SAMPLE_ASSETS_SOURCE,
} from './assetsDashboardData';

/**
 * Dashboard phân hệ Tài sản - công cụ (tab "Tổng quan").
 * Đang dùng dữ liệu mẫu — xem `assetsDashboardData.ts`.
 *
 *  ┌ Giá trị còn lại TSCĐ ─ còn lại / hao mòn lũy kế (nguyên giá)
 *  ├ Khấu hao TSCĐ tháng | Phân bổ CCDC tháng
 *  ├ Tỷ lệ đã khấu hao | CCDC chờ phân bổ
 *  ├ Khấu hao – phân bổ 12 tháng
 *  ├ Nguyên giá theo nhóm tài sản
 *  ├ Số lượng theo tình trạng
 *  ├ Biến động tăng / giảm trong năm
 *  ├ Sắp hết khấu hao
 *  └ Cần chú ý
 */

const DEPRECIATION_COLOR = SERIES_COLORS[0];
const ALLOCATION_COLOR = SERIES_COLORS[3];

export const useAssetsDashboard = (year: number) => ({
  ...useDashboardSnapshot('assets-dashboard', year, SAMPLE_ASSETS_SOURCE),
  isSample: true as const,
});

export const AssetsDashboard: React.FC = () => {
  const year = useSelectedYear();
  const query = useAssetsDashboard(year);
  return (
    <DashboardScaffold query={query}>
      {(data, y) => <AssetsDashboardBody data={data} year={y} />}
    </DashboardScaffold>
  );
};

const AssetsDashboardBody: React.FC<{
  data: AssetsDashboardData;
  year: number;
}> = ({ data, year }) => {
  const { t } = useTranslation();
  const { compact } = useDashboardFormat();
  const pct = usePercent();
  const net = data.originalCost - data.accumulatedDepreciation;
  const usedPct = data.originalCost
    ? (data.accumulatedDepreciation / data.originalCost) * 100
    : 0;
  const s = data.status;
  const mv = data.movements;

  const months = useMemo(
    () =>
      data.monthly.map(m => ({
        month: m.month,
        values: [m.depreciation, m.allocation],
      })),
    [data.monthly],
  );
  const endingSoon = useMemo(() => {
    const today = new Date();
    return data.endingSoon.map(x => {
      const days = daysUntil(x.endDate, today);
      return {
        key: x.code,
        title: x.name,
        sub: t('dashboard.assets.endsOn', {
          code: x.code,
          date: formatDate(x.endDate),
        }),
        value: compact(x.remaining),
        valueSub: t('dashboard.dueIn', { count: Math.max(days, 0) }),
        valueSubTone: days <= 30 ? ('warning' as const) : ('muted' as const),
        icon: Hourglass,
      };
    });
  }, [compact, data.endingSoon, t]);
  const alerts = useMemo(
    () => data.alerts.map(a => ({ ...a, prefix: 'dashboard.assets' })),
    [data.alerts],
  );
  const share = (n: number, total: number) => (total ? (n / total) * 100 : 0);

  return (
    <View>
      <HeroCard
        title={t('dashboard.assets.netValue')}
        icon={Building2}
        value={net}
        note={t('dashboard.assets.originalCostNote', {
          amount: compact(data.originalCost),
        })}
        delta={{
          value: percentChange(net, data.openingNetValue),
          suffix: t('dashboard.vsYearStart'),
        }}
        segments={[
          {
            key: 'net',
            label: t('dashboard.assets.remaining'),
            value: net,
            color: SERIES_COLORS[0],
          },
          {
            key: 'depreciated',
            label: t('dashboard.assets.accumulated'),
            value: data.accumulatedDepreciation,
            color: OTHER_COLOR,
          },
        ]}
      />

      <TileRow>
        <KpiTile
          label={t('dashboard.assets.depreciationMonth')}
          value={compact(data.depreciation)}
          icon={TrendingDown}
          color={colors.info}
          tint={colors.infoLight}
          delta={percentChange(data.depreciation, data.prevDepreciation)}
          upIsGood={false}
        />
        <KpiTile
          label={t('dashboard.assets.allocationMonth')}
          value={compact(data.allocation)}
          icon={Wrench}
          color={colors.warning}
          tint={colors.warningLight}
          delta={percentChange(data.allocation, data.prevAllocation)}
          upIsGood={false}
        />
      </TileRow>
      <TileRow>
        <KpiTile
          label={t('dashboard.assets.usedRatio')}
          value={pct(usedPct)}
          icon={Percent}
          color={colors.purple}
          tint={colors.purpleLight}
          note={t('dashboard.assets.usedRatioNote')}
        />
        <KpiTile
          label={t('dashboard.assets.toolsRemaining')}
          value={compact(data.toolsRemaining)}
          icon={Boxes}
          color={colors.success}
          tint={colors.successLight}
          note={t('dashboard.assets.toolsRemainingNote')}
        />
      </TileRow>

      <MonthlyFlowCard
        title={t('dashboard.assets.flowYear', { year })}
        subtitle={t('dashboard.flowHint')}
        icon={ChartColumn}
        year={year}
        months={months}
        series={[
          {
            label: t('dashboard.assets.depreciationShort'),
            color: DEPRECIATION_COLOR,
          },
          {
            label: t('dashboard.assets.allocationShort'),
            color: ALLOCATION_COLOR,
          },
        ]}
        net={{
          label: t('dashboard.assets.totalCost'),
          value: ([d, a]) => d + a,
          neutral: true,
        }}
      />

      <MixDonutCard
        title={t('dashboard.assets.byGroup')}
        subtitle={t('dashboard.mixHint')}
        icon={ChartPie}
        items={data.byGroup}
        totalLabel={t('dashboard.assets.originalCost')}
      />

      <MetricListCard
        title={t('dashboard.assets.status')}
        subtitle={t('dashboard.assets.statusHint', {
          assets: s.assetCount,
          tools: s.toolCount,
        })}
        icon={ClipboardList}
        rows={[
          {
            key: 'depreciating',
            label: t('dashboard.assets.depreciating'),
            value: String(s.depreciating),
            progress: share(s.depreciating, s.assetCount),
            progressColor: SERIES_COLORS[0],
          },
          {
            key: 'fully',
            label: t('dashboard.assets.fullyDepreciatedInUse'),
            value: String(s.fullyDepreciatedInUse),
            progress: share(s.fullyDepreciatedInUse, s.assetCount),
            progressColor: SERIES_COLORS[1],
          },
          {
            key: 'disposal',
            label: t('dashboard.assets.pendingDisposal'),
            value: String(s.pendingDisposal),
            progress: share(s.pendingDisposal, s.assetCount),
            progressColor: OTHER_COLOR,
          },
          {
            key: 'toolsAllocating',
            label: t('dashboard.assets.toolsAllocating'),
            value: String(s.toolsAllocating),
            progress: share(s.toolsAllocating, s.toolCount),
            progressColor: SERIES_COLORS[3],
          },
          {
            key: 'toolsDone',
            label: t('dashboard.assets.toolsDone'),
            value: String(s.toolsDone),
            progress: share(s.toolsDone, s.toolCount),
            progressColor: OTHER_COLOR,
          },
        ]}
      />

      <MetricListCard
        title={t('dashboard.assets.movements', { year })}
        icon={ArrowLeftRight}
        rows={[
          {
            key: 'increase',
            label: t('dashboard.assets.increase', { count: mv.increaseCount }),
            value: `+${compact(mv.increaseValue)}`,
            tone: 'good',
          },
          {
            key: 'decrease',
            label: t('dashboard.assets.decrease', { count: mv.decreaseCount }),
            value: `−${compact(mv.decreaseValue)}`,
            tone: 'bad',
          },
          {
            key: 'netChange',
            label: t('dashboard.assets.netChange'),
            value: compact(mv.increaseValue - mv.decreaseValue),
            total: true,
          },
        ]}
      />

      <RankedListCard
        title={t('dashboard.assets.endingSoon')}
        subtitle={t('dashboard.assets.endingSoonHint')}
        icon={Hourglass}
        items={endingSoon}
        empty={t('dashboard.noUpcoming')}
      />

      <AlertsCard alerts={alerts} />
    </View>
  );
};
