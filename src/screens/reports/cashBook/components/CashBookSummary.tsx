import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radius, spacing } from '@/theme';
import { useNumberFormat } from '@/hooks/useNumberFormat';

interface Props {
  opening: number;
  totalReceipt: number;
  totalPayment: number;
  closing: number;
  currencyCode: string;
  entryCount: number;
}

/** Thẻ tổng hợp: số dư cuối kỳ nổi bật + đầu kỳ / thu / chi */
export const CashBookSummary: React.FC<Props> = ({
  opening,
  totalReceipt,
  totalPayment,
  closing,
  currencyCode,
  entryCount,
}) => {
  const { t } = useTranslation();
  const { money: fmtMoney } = useNumberFormat();
  // Thẻ tổng: số 0 vẫn hiện "0" (displayZero mặc định là rỗng)
  const money = (v: number) => fmtMoney(v, currencyCode, { keepZero: true });

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{t('reports.cashBook.closing')}</Text>
      <View style={styles.closingRow}>
        <Text style={styles.closing} numberOfLines={1} adjustsFontSizeToFit>
          {money(closing)}
        </Text>
        <Text style={styles.currency}>{currencyCode}</Text>
      </View>
      <Text style={styles.count}>
        {t('reports.cashBook.entryCount', { count: entryCount })}
      </Text>

      <View style={styles.grid}>
        <Stat label={t('reports.cashBook.opening')} value={money(opening)} />
        <View style={styles.sep} />
        <Stat
          label={t('reports.cashBook.receipt')}
          value={`+${money(totalReceipt)}`}
        />
        <View style={styles.sep} />
        <Stat
          label={t('reports.cashBook.payment')}
          value={`−${money(totalPayment)}`}
        />
      </View>
    </View>
  );
};

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.stat}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  label: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  closingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  closing: {
    flexShrink: 1,
    color: colors.textOnPrimary,
    fontSize: 28,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  currency: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '600' },
  count: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },
  grid: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.3)',
  },
  sep: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: spacing.sm,
  },
  stat: { flex: 1 },
  statLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  statValue: {
    color: colors.textOnPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
});
