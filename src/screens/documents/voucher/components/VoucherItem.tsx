import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radius, spacing } from '@/theme';
import type { Voucher } from '@/types/voucher';
import { formatDate } from '@/utils/format';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { directionSign, DocumentTypeConfig } from '@/constants/documentTypes';
import { StatusBadge } from '../../components/StatusBadge';

interface Props {
  item: Voucher;
  type: DocumentTypeConfig;
  baseCurrency: string;
  /** Hiện tiêu đề ngày khi khác ngày của dòng trước */
  showDateHeader: boolean;
  onPress: (item: Voucher) => void;
  /** Nhấn giữ -> menu thao tác (Xem / Xóa) */
  onLongPress?: (item: Voucher) => void;
  /** Đang xóa dòng này -> làm mờ, khóa thao tác */
  deleting?: boolean;
}

/**
 * 1 dòng chứng từ: số CT, đối tượng, lý do, tổng tiền (+ thu / − chi)
 * và dòng tách Tiền trước thuế / Tiền thuế khi chứng từ có thuế.
 */
export const VoucherItem = memo<Props>(
  ({
    item,
    type,
    baseCurrency,
    showDateHeader,
    onPress,
    onLongPress,
    deleting,
  }) => {
    const { t } = useTranslation();
    const { money } = useNumberFormat();
    const Icon = type.icon;
    const currency = item.currencyCode || baseCurrency;
    const foreign = currency !== baseCurrency;
    const tax = item.totalTaxAmount ?? 0;
    const amount = item.totalAmount ?? (item.amount ?? 0) + tax;
    const sign = directionSign(type.direction);

    return (
      <View>
        {showDateHeader ? (
          <Text style={styles.dateHeader}>{formatDate(item.voucherDate)}</Text>
        ) : null}
        <Pressable
          onPress={() => onPress(item)}
          onLongPress={onLongPress ? () => onLongPress(item) : undefined}
          disabled={deleting}
          style={({ pressed }) => [
            styles.card,
            pressed && styles.pressed,
            deleting && styles.deleting,
          ]}
        >
          <View style={[styles.icon, { backgroundColor: type.tint }]}>
            <Icon size={18} color={type.color} />
          </View>
          <View style={styles.body}>
            <View style={styles.line}>
              <Text style={styles.no} numberOfLines={1}>
                {item.voucherNo}
              </Text>
              <Text style={[styles.amount, { color: type.color }]}>
                {sign}
                {money(amount, currency)}
                {foreign ? ` ${currency}` : ''}
              </Text>
            </View>
            {item.partnerName ? (
              <Text style={styles.partner} numberOfLines={1}>
                {item.partnerName}
              </Text>
            ) : null}
            {item.reason ? (
              <Text style={styles.reason} numberOfLines={2}>
                {item.reason}
              </Text>
            ) : null}
            {tax ? (
              <View style={styles.breakdown}>
                <Text style={styles.breakdownText} numberOfLines={1}>
                  {t('documents.voucher.amountBeforeTax')}{' '}
                  <Text style={styles.breakdownValue}>
                    {money(item.amount, currency)}
                  </Text>
                </Text>
                <Text style={styles.breakdownText} numberOfLines={1}>
                  {t('documents.voucher.taxAmount')}{' '}
                  <Text style={styles.breakdownValue}>
                    {money(tax, currency)}
                  </Text>
                </Text>
              </View>
            ) : null}
            <View style={[styles.line, styles.footer]}>
              <Text style={styles.meta} numberOfLines={1}>
                {foreign && item.totalAmountLC
                  ? `≈ ${money(item.totalAmountLC)} ${baseCurrency}`
                  : item.partnerCode ?? ''}
              </Text>
              <StatusBadge status={item.status} />
            </View>
          </View>
        </Pressable>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  dateHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.xs + 2,
    marginLeft: spacing.xs,
  },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  deleting: { opacity: 0.4 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, minWidth: 0 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  no: { flexShrink: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  amount: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  partner: { fontSize: 14, color: colors.text, marginTop: 2 },
  reason: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  breakdown: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.md,
    marginTop: spacing.xs + 2,
    paddingTop: spacing.xs + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  breakdownText: { fontSize: 12, color: colors.textMuted },
  breakdownValue: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  footer: { marginTop: spacing.sm },
  meta: { flex: 1, fontSize: 12, color: colors.textMuted },
});
