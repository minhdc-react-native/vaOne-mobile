import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ArrowDownLeft, ArrowUpRight, ChevronRight } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import type { CashBookEntry } from '../cashBookUtils';

interface Props {
  item: CashBookEntry;
  currencyCode: string;
  baseCurrency: string;
  first: boolean;
  last: boolean;
  onPress?: (item: CashBookEntry) => void;
}

/** 1 dòng phát sinh trong sổ quỹ */
export const CashBookEntryRow = memo<Props>(
  ({ item, currencyCode, baseCurrency, first, last, onPress }) => {
    const { t } = useTranslation();
    const { money } = useNumberFormat();
    const isIn = item.direction === 'in';
    const Icon = isIn ? ArrowDownLeft : ArrowUpRight;
    const tone = isIn ? colors.success : colors.primary;
    const tappable = !!item.voucher && !!onPress;

    return (
      <Pressable
        disabled={!tappable}
        onPress={() => onPress?.(item)}
        style={({ pressed }) => [
          styles.row,
          first && styles.first,
          last && styles.last,
          !last && styles.divider,
          pressed && styles.pressed,
        ]}
      >
        <View
          style={[
            styles.icon,
            {
              backgroundColor: isIn ? colors.successLight : colors.primaryLight,
            },
          ]}
        >
          <Icon size={18} color={tone} />
        </View>

        <View style={styles.body}>
          <View style={styles.line}>
            <Text style={styles.voucherNo} numberOfLines={1}>
              {item.voucherNo || '—'}
            </Text>
            <Text style={[styles.amount, { color: tone }]} numberOfLines={1}>
              {isIn ? '+' : '−'}
              {money(item.amount, baseCurrency)}
            </Text>
          </View>
          {item.description ? (
            <Text style={styles.desc} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
          <View style={styles.line}>
            <Text style={styles.partner} numberOfLines={1}>
              {item.partnerName ?? ''}
            </Text>
            <Text style={styles.balance} numberOfLines={1}>
              {t('reports.cashBook.balanceShort')}{' '}
              {money(item.balance, baseCurrency, { keepZero: true })}
            </Text>
          </View>
          {item.foreignAmount !== undefined ? (
            <Text style={styles.foreign} numberOfLines={1}>
              {isIn ? '+' : '−'}
              {money(item.foreignAmount, currencyCode)} {currencyCode} ·{' '}
              {t('reports.cashBook.balanceShort')}{' '}
              {money(item.foreignBalance, currencyCode, { keepZero: true })}
            </Text>
          ) : null}
        </View>

        {tappable ? (
          <ChevronRight size={16} color={colors.textMuted} />
        ) : (
          <View style={styles.chevronSpace} />
        )}
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  first: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  voucherNo: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  desc: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  partner: { flex: 1, fontSize: 12, color: colors.textMuted },
  balance: {
    fontSize: 12,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  foreign: { fontSize: 12, color: colors.info, fontVariant: ['tabular-nums'] },
  chevronSpace: { width: 16 },
});
