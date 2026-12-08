/**
 * Chứng từ liên kết của voucher (`allocations`) — web: features/voucher/tabs/paymentDetail.tsx
 * (tab "paymentVoucher" = "Chứng từ liên kết", cột features/order/config/paymentOrder.tsx).
 * Bấm dòng → chứng từ công nợ (voucherCode/voucherId); bấm "Đối trừ" → chứng từ thanh toán.
 */
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, SectionHeader } from '@/components/common';
import { ChevronRight, Handshake } from '@/theme/icons';
import { colors, spacing } from '@/theme';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { formatDate } from '@/utils/format';
import type { AllocationDetail } from '@/types/voucher';
import {
  canOpenDocument,
  useOpenDocument,
} from '../../components/useOpenDocument';
import { allocationTotals } from '../allocationUtils';

type Open = (code?: string | null, id?: string | null) => void;

const AllocationRow: React.FC<{
  row: AllocationDetail;
  currency: string;
  last: boolean;
  onOpen: Open;
}> = memo(({ row: r, currency, last, onOpen }) => {
  const { t } = useTranslation();
  const { money, fmt } = useNumberFormat();
  const cur = r.currencyCode || currency;
  const openable = canOpenDocument(r.voucherCode, r.voucherId);
  const paymentOpenable = canOpenDocument(
    r.paymentVoucherCode,
    r.paymentVoucherId,
  );
  const meta = [
    r.invoiceNo ? `${t('documents.voucher.invoice')} ${r.invoiceNo}` : null,
    r.dueDate
      ? t('documents.allocation.dueDate', { date: formatDate(r.dueDate) })
      : null,
    r.accountCode
      ? t('documents.allocation.account', { code: r.accountCode })
      : null,
  ].filter(Boolean);

  return (
    <Pressable
      disabled={!openable}
      onPress={() => onOpen(r.voucherCode, r.voucherId)}
      style={({ pressed }) => [
        styles.line,
        !last && styles.divider,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text style={[styles.no, openable && styles.link]} numberOfLines={1}>
            {r.voucherNo || '—'}
          </Text>
          <Text style={styles.sub} numberOfLines={1}>
            {[r.voucherCode, r.voucherDate ? formatDate(r.voucherDate) : null]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        <View style={styles.right}>
          <Text style={styles.amount}>{money(r.paymentAmount, cur)}</Text>
          <Text style={styles.sub}>{t('documents.allocation.payment')}</Text>
        </View>
        {openable ? <ChevronRight size={18} color={colors.textMuted} /> : null}
      </View>

      {r.partnerName ? (
        <Text style={styles.meta} numberOfLines={2}>
          {r.partnerCode ? `${r.partnerCode} - ` : ''}
          {r.partnerName}
        </Text>
      ) : null}
      {meta.length ? (
        <Text style={styles.meta} numberOfLines={1}>
          {meta.join(' · ')}
        </Text>
      ) : null}
      <Text style={styles.meta}>
        {t('documents.allocation.amount')}{' '}
        <Text style={styles.metaValue}>{money(r.amount, cur)}</Text>
        {'  ·  '}
        {t('documents.allocation.remaining')}{' '}
        <Text style={styles.metaValue}>
          {money(r.remainingAmount, cur, { keepZero: true })}
        </Text>
      </Text>
      {r.discountAmount ? (
        <Text style={styles.meta}>
          {t('documents.allocation.discount')}{' '}
          <Text style={styles.metaValue}>{money(r.discountAmount, cur)}</Text>
          {r.discountPercent ? ` (${fmt(r.discountPercent, 'ratio')}%)` : ''}
          {r.discountAccountCode
            ? ` · ${t('documents.allocation.account', {
                code: r.discountAccountCode,
              })}`
            : ''}
        </Text>
      ) : null}
      {r.exchangeRateDifference ? (
        <Text style={styles.meta}>
          {t('documents.allocation.exchangeDiff')}{' '}
          <Text style={styles.metaValue}>
            {money(r.exchangeRateDifference)}
          </Text>
        </Text>
      ) : null}
      {r.description ? <Text style={styles.desc}>{r.description}</Text> : null}
      {r.paymentVoucherNo ? (
        <Pressable
          disabled={!paymentOpenable}
          hitSlop={6}
          onPress={() => onOpen(r.paymentVoucherCode, r.paymentVoucherId)}
          style={styles.offset}
        >
          <Text style={styles.meta}>
            {t('documents.allocation.offsetting')}{' '}
            <Text style={[styles.metaValue, paymentOpenable && styles.link]}>
              {r.paymentVoucherNo}
            </Text>
            {r.paymentVoucherDate
              ? ` · ${formatDate(r.paymentVoucherDate)}`
              : ''}
          </Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
});

/** Khối "Chứng từ liên kết" — không có dòng → không hiện */
export const AllocationList: React.FC<{
  rows?: AllocationDetail[] | null;
  currency: string;
}> = ({ rows, currency }) => {
  const { t } = useTranslation();
  const { money } = useNumberFormat();
  const open = useOpenDocument();
  const list = rows ?? [];
  if (!list.length) {
    return null;
  }
  const totals = allocationTotals(list);
  return (
    <>
      <SectionHeader
        icon={Handshake}
        title={t('documents.allocation.title', { count: list.length })}
      />
      <Card>
        {list.map((r, i) => (
          <AllocationRow
            key={r.id ?? i}
            row={r}
            currency={currency}
            last={i === list.length - 1}
            onOpen={open}
          />
        ))}
        <View style={styles.totals}>
          {totals.discount ? (
            <View style={[styles.totalRow, styles.subTotal]}>
              <Text style={styles.subLabel}>
                {t('documents.allocation.discount')}
              </Text>
              <Text style={styles.subValue}>
                {money(totals.discount, currency)}
              </Text>
            </View>
          ) : null}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              {t('documents.allocation.totalPayment')}
            </Text>
            <Text style={styles.totalValue}>
              {money(totals.payment, currency, { keepZero: true })} {currency}
            </Text>
          </View>
        </View>
      </Card>
    </>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  line: { padding: spacing.md },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.background },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  right: { alignItems: 'flex-end' },
  no: { fontSize: 14, fontWeight: '700', color: colors.text },
  link: { color: colors.primaryDark },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  metaValue: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  desc: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  offset: { alignSelf: 'flex-start' },
  totals: { backgroundColor: colors.background, padding: spacing.md },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subTotal: { marginBottom: spacing.xs + 2 },
  subLabel: { fontSize: 13, color: colors.textSecondary },
  subValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  totalLabel: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  totalValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
});
