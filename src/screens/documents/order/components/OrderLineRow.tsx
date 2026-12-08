import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { colors, radius, spacing } from '@/theme';
import type { OrderDetail } from '@/types/order';
import { orderLineValues } from '../orderLineUtils';

interface Props {
  line: OrderDetail;
  /** Số thứ tự hiển thị (1-based) */
  index: number;
  currency: string;
  priceType: 'price' | 'foreignPrice';
  /** Mã thuộc LIST_VOUCHER_CODE_REVENUE: hiện giá bán / doanh thu thay giá / thành tiền */
  revenue: boolean;
  first: boolean;
  last: boolean;
}

/**
 * 1 dòng chi tiết hàng hóa của order. Tách riêng + memo để FlatList
 * không vẽ lại các dòng không đổi khi cuộn / lọc (order có thể ~1000 dòng).
 */
export const OrderLineRow = memo<Props>(
  ({ line: d, index, currency, priceType, revenue, first, last }) => {
    const { t } = useTranslation();
    const { fmt, money } = useNumberFormat();
    const { price, amount } = orderLineValues(d, revenue);

    const warehouse = [
      d.warehouseCode
        ? t('documents.order.warehouse', { code: d.warehouseCode })
        : null,
      d.toWarehouseCode
        ? t('documents.order.toWarehouse', { code: d.toWarehouseCode })
        : null,
    ]
      .filter(Boolean)
      .join(' ');
    const meta = [
      warehouse,
      d.lotCode,
      d.discountAmount
        ? t('documents.order.lineDiscount', {
            amount: money(d.discountAmount, currency),
          })
        : null,
    ].filter(Boolean);

    return (
      <View
        style={[
          styles.line,
          first && styles.first,
          last ? styles.last : styles.divider,
        ]}
      >
        <View style={styles.top}>
          <Text style={styles.index}>{index}</Text>
          <Text style={styles.productCode} numberOfLines={1}>
            {d.productCode || t('documents.order.unknownProduct')}
          </Text>
          <Text style={styles.amount}>
            {money(amount, currency, { keepZero: true })}
          </Text>
        </View>
        <View style={styles.body}>
          {d.productName ? (
            <Text style={styles.productName}>{d.productName}</Text>
          ) : null}
          <Text style={styles.qty}>
            {fmt(d.quantity, 'quantity', { keepZero: true })}
            {d.unitCode ? ` ${d.unitCode}` : ''}
            {'  ×  '}
            {fmt(price, priceType, { keepZero: true })}
          </Text>
          {meta.length ? (
            <Text style={styles.meta} numberOfLines={2}>
              {meta.join('  ·  ')}
            </Text>
          ) : null}
          {d.description && d.description !== d.productName ? (
            <Text style={styles.desc}>{d.description}</Text>
          ) : null}
        </View>
      </View>
    );
  },
);

const INDEX_WIDTH = 28;

const styles = StyleSheet.create({
  line: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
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
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  index: {
    width: INDEX_WIDTH,
    fontSize: 12,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  productCode: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  body: { marginLeft: INDEX_WIDTH + spacing.sm, gap: 2, marginTop: 2 },
  productName: { fontSize: 14, color: colors.text },
  qty: {
    fontSize: 13,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  meta: { fontSize: 12, color: colors.textMuted },
  desc: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },
});
