import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SwipeAction, SwipeableRow } from '@/components/common';
import type { DocumentTypeConfig } from '@/constants/documentTypes';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { colors, radius, spacing } from '@/theme';
import type { Order } from '@/types/order';
import { StatusBadge } from '../../components/StatusBadge';

const NO_ACTIONS: SwipeAction<Order>[] = [];

interface Props {
  item: Order;
  type: DocumentTypeConfig;
  baseCurrency: string;
  onPress: (item: Order) => void;
  /** Nút hiện ra khi vuốt dòng sang trái (Xem / Xóa...) */
  actions?: SwipeAction<Order>[];
  /** Đang xóa dòng này -> làm mờ, khóa thao tác */
  deleting?: boolean;
}

/**
 * 1 dòng order: số CT, đối tượng, diễn giải, tổng tiền, trạng thái
 * và dòng tách Tiền hàng / Chiết khấu / Tiền thuế khi order có thuế hoặc chiết khấu.
 */
export const OrderItem = memo<Props>(
  ({ item, type, baseCurrency, onPress, actions = NO_ACTIONS, deleting }) => {
    const { t } = useTranslation();
    const { money } = useNumberFormat();
    const goods = item.totalGoodsAmount ?? 0;
    const discount = item.totalDiscountAmount ?? 0;
    const tax = item.totalTaxAmount ?? 0;
    const Icon = type.icon;
    const currency = item.currencyCode || baseCurrency;
    const foreign = currency !== baseCurrency;

    return (
      <SwipeableRow
        item={item}
        actions={actions}
        enabled={!deleting}
        style={styles.swipe}
      >
        <Pressable
          onPress={() => onPress(item)}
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
                {item.orderNo}
              </Text>
              <Text style={styles.amount}>
                {money(item.totalAmount, currency, { keepZero: true })}
                {foreign ? ` ${currency}` : ''}
              </Text>
            </View>
            {item.partnerName ? (
              <Text style={styles.partner} numberOfLines={1}>
                {item.partnerName}
              </Text>
            ) : null}
            {item.description ? (
              <Text style={styles.description} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
            {tax || discount ? (
              <View style={styles.breakdown}>
                <Text style={styles.breakdownText} numberOfLines={1}>
                  {t('documents.order.goodsAmount')}{' '}
                  <Text style={styles.breakdownValue}>
                    {money(goods, currency, { keepZero: true })}
                  </Text>
                </Text>
                {discount ? (
                  <Text style={styles.breakdownText} numberOfLines={1}>
                    {t('documents.order.discount')}{' '}
                    <Text style={styles.breakdownValue}>
                      −{money(discount, currency)}
                    </Text>
                  </Text>
                ) : null}
                {tax ? (
                  <Text style={styles.breakdownText} numberOfLines={1}>
                    {t('documents.voucher.taxAmount')}{' '}
                    <Text style={styles.breakdownValue}>
                      {money(tax, currency)}
                    </Text>
                  </Text>
                ) : null}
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
      </SwipeableRow>
    );
  },
);

const styles = StyleSheet.create({
  swipe: { marginBottom: spacing.sm, borderRadius: radius.lg },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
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
  amount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  partner: { fontSize: 14, color: colors.text, marginTop: 2 },
  description: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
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
