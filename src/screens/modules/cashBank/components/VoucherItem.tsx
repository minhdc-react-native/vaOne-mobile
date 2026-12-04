import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import type { Voucher } from '@/types/voucher';
import { formatDate, formatMoney } from '@/utils/format';
import type { VoucherTypeConfig } from '../cashBankConfig';
import { StatusBadge } from './ui';

interface Props {
  item: Voucher;
  type: VoucherTypeConfig;
  baseCurrency: string;
  /** Hiện tiêu đề ngày khi khác ngày của dòng trước */
  showDateHeader: boolean;
  onPress: (item: Voucher) => void;
  /** Nhấn giữ -> menu thao tác (Xem / Xóa) */
  onLongPress?: (item: Voucher) => void;
  /** Đang xóa dòng này -> làm mờ, khóa thao tác */
  deleting?: boolean;
}

/** 1 dòng chứng từ: số CT, đối tượng, lý do, số tiền (+ thu / − chi) */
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
    const Icon = type.icon;
    const currency = item.currencyCode || baseCurrency;
    const foreign = currency !== baseCurrency;
    const amount = item.totalAmount ?? item.amount ?? 0;
    const sign = type.direction === 'in' ? '+' : '−';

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
                {formatMoney(amount, currency)}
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
            <View style={[styles.line, styles.footer]}>
              <Text style={styles.meta} numberOfLines={1}>
                {foreign && item.totalAmountLC
                  ? `≈ ${formatMoney(item.totalAmountLC)} ${baseCurrency}`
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
  footer: { marginTop: spacing.sm },
  meta: { flex: 1, fontSize: 12, color: colors.textMuted },
});
