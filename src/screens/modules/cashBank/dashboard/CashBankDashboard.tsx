import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AlertsCard,
  AreaLineChart,
  DashboardCard,
  DashboardScaffold,
  HeroCard,
  KpiTile,
  MixDonutCard,
  MonthlyFlowCard,
  RankedListCard,
  SERIES_COLORS,
  TileRow,
  percentChange,
  useDashboardFormat,
} from '@/components/dashboard';
import { useSelectedYear } from '@/store/periodStore';
import { colors, spacing } from '@/theme';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  ChartColumn,
  ChartPie,
  ChartSpline,
  Landmark,
  WalletCards,
} from '@/theme/icons';
import { CashBankDashboardData } from './cashBankDashboardData';
import { useCashBankDashboard } from './useCashBankDashboard';

/**
 * Dashboard phân hệ Tiền mặt - tiền gửi (tab "Tổng quan").
 * Đang dùng dữ liệu mẫu — xem `cashBankDashboardData.ts`.
 *
 *  ┌ Tổng số dư tiền ─ tỷ trọng tiền gửi / tiền mặt
 *  ├ Thu tháng | Chi tháng (so với tháng trước)
 *  ├ Thu – chi 12 tháng của năm đang chọn (cột nhóm, cuộn ngang, chạm chọn tháng)
 *  ├ Diễn biến số dư 30 ngày (đường, kéo để dò)
 *  ├ Số dư theo tài khoản (quỹ + ngân hàng, kèm nguyên tệ)
 *  ├ Cơ cấu chi tháng này (vành khăn theo mục chi)
 *  └ Cần chú ý (cảnh báo)
 */

/** Thu = slot 1 (xanh), Chi = slot 2 (cam); Tiền gửi / Tiền mặt dùng slot 1 / 3 */
const RECEIPT_COLOR = SERIES_COLORS[0];
const PAYMENT_COLOR = SERIES_COLORS[1];
const BANK_COLOR = SERIES_COLORS[0];
const CASH_COLOR = SERIES_COLORS[2];

/** yyyy-MM-dd -> dd/MM (hoặc dd/MM/yyyy) */
const dayLabel = (isoDate: string, withYear = false) => {
  const [y, m, d] = isoDate.split('-');
  return withYear ? `${d}/${m}/${y}` : `${d}/${m}`;
};

export const CashBankDashboard: React.FC = () => {
  const year = useSelectedYear();
  const query = useCashBankDashboard(year);
  return (
    <DashboardScaffold query={query}>
      {(data, y) => <CashBankDashboardBody data={data} year={y} />}
    </DashboardScaffold>
  );
};

const CashBankDashboardBody: React.FC<{
  data: CashBankDashboardData;
  year: number;
}> = ({ data, year }) => {
  const { t } = useTranslation();
  const { compact, axis, full, money, baseCurrency } = useDashboardFormat();
  const total = data.cashBalance + data.bankBalance;

  const months = useMemo(
    () =>
      data.monthly.map(m => ({
        month: m.month,
        values: [m.receipt, m.payment],
      })),
    [data.monthly],
  );

  // --- Số dư 30 ngày
  const [dayIndex, setDayIndex] = useState<number | null>(null);
  const balances = useMemo(() => data.daily.map(d => d.balance), [data.daily]);
  const lastDay = data.daily.length - 1;
  const shownDay = data.daily[dayIndex ?? lastDay];
  const xLabels = useMemo(
    () =>
      [0, Math.round(lastDay / 2), lastDay].map(i => ({
        index: i,
        label: dayLabel(data.daily[i].date),
      })),
    [data.daily, lastDay],
  );

  // --- Số dư theo tài khoản
  const accounts = useMemo(
    () =>
      [...data.accounts]
        .sort((a, b) => b.balanceLocal - a.balanceLocal)
        .map((a, i) => {
          const foreign =
            a.currencyCode.toUpperCase() !== baseCurrency.toUpperCase();
          return {
            key: `${a.accountCode}-${a.bankAccountNumber ?? i}`,
            title: a.name,
            sub: `${a.accountCode}${
              a.bankAccountNumber ? ` · ${a.bankAccountNumber}` : ''
            }`,
            value: foreign
              ? `${money(a.balance, a.currencyCode, { keepZero: true })} ${
                  a.currencyCode
                }`
              : compact(a.balanceLocal),
            valueSub: foreign ? `≈ ${compact(a.balanceLocal)}` : undefined,
            amount: a.balanceLocal,
            barColor: a.kind === 'cash' ? CASH_COLOR : BANK_COLOR,
            icon: a.kind === 'cash' ? Banknote : Landmark,
          };
        }),
    [baseCurrency, compact, data.accounts, money],
  );

  const alerts = useMemo(
    () => data.alerts.map(a => ({ ...a, prefix: 'dashboard.cashBank' })),
    [data.alerts],
  );

  return (
    <View>
      <HeroCard
        title={t('dashboard.cashBank.totalBalance')}
        icon={WalletCards}
        value={total}
        delta={{
          value: percentChange(total, data.openingBalance),
          suffix: t('dashboard.vsMonthStart'),
        }}
        segments={[
          {
            key: 'bank',
            label: t('dashboard.cashBank.bank'),
            value: data.bankBalance,
            color: BANK_COLOR,
            icon: Landmark,
          },
          {
            key: 'cash',
            label: t('dashboard.cashBank.cash'),
            value: data.cashBalance,
            color: CASH_COLOR,
            icon: Banknote,
          },
        ]}
      />

      <TileRow>
        <KpiTile
          label={t('dashboard.cashBank.receipt')}
          value={compact(data.receipt)}
          icon={ArrowDownLeft}
          color={colors.info}
          tint={colors.infoLight}
          delta={percentChange(data.receipt, data.prevReceipt)}
          note={t('dashboard.vouchers', { count: data.receiptCount })}
        />
        <KpiTile
          label={t('dashboard.cashBank.payment')}
          value={compact(data.payment)}
          icon={ArrowUpRight}
          color={colors.warning}
          tint={colors.warningLight}
          delta={percentChange(data.payment, data.prevPayment)}
          upIsGood={false}
          note={t('dashboard.vouchers', { count: data.paymentCount })}
        />
      </TileRow>

      <MonthlyFlowCard
        title={t('dashboard.cashBank.flowYear', { year })}
        subtitle={t('dashboard.cashBank.flowYearHint')}
        icon={ChartColumn}
        year={year}
        months={months}
        series={[
          { label: t('dashboard.cashBank.receiptShort'), color: RECEIPT_COLOR },
          { label: t('dashboard.cashBank.paymentShort'), color: PAYMENT_COLOR },
        ]}
        net={{
          label: t('dashboard.cashBank.net'),
          value: ([r, p]) => r - p,
        }}
      />

      <DashboardCard
        title={t('dashboard.cashBank.balance30d')}
        subtitle={t('dashboard.cashBank.balance30dHint')}
        icon={ChartSpline}
      >
        <View style={styles.scrubRow}>
          <Text style={styles.scrubValue}>{full(shownDay.balance)}</Text>
          <Text style={styles.scrubDate}>
            {dayIndex == null
              ? t('dashboard.today')
              : dayLabel(shownDay.date, true)}
          </Text>
        </View>
        <AreaLineChart
          values={balances}
          color={BANK_COLOR}
          formatAxis={axis}
          xLabels={xLabels}
          activeIndex={dayIndex}
          onActiveChange={setDayIndex}
        />
      </DashboardCard>

      <RankedListCard
        title={t('dashboard.cashBank.byAccount')}
        subtitle={t('dashboard.cashBank.accountCount', {
          count: accounts.length,
        })}
        icon={Landmark}
        items={accounts}
        barColor={BANK_COLOR}
      />

      <MixDonutCard
        title={t('dashboard.cashBank.paymentMix')}
        subtitle={t('dashboard.cashBank.paymentMixHint')}
        icon={ChartPie}
        items={data.paymentsByItem}
        totalLabel={t('dashboard.cashBank.paymentShort')}
      />

      <AlertsCard alerts={alerts} />
    </View>
  );
};

const styles = StyleSheet.create({
  scrubRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  scrubValue: { fontSize: 18, fontWeight: '700', color: colors.text },
  scrubDate: { fontSize: 12, color: colors.textMuted },
});
