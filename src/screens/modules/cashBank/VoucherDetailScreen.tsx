import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@/components/common';
import { Trash2 } from '@/theme/icons';
import { useVoucherDetail } from '@/services/voucherService';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';
import type { CashBankScreenProps } from '@/navigation/types';
import type { VoucherDetail } from '@/types/voucher';
import { formatDate, formatMoney } from '@/utils/format';
import { VOUCHER_TYPES } from './cashBankConfig';
import { useVoucherDelete } from './hooks/useVoucherDelete';
import { Card, SectionHeader, StatusBadge } from './components/ui';

type Props = CashBankScreenProps<'VoucherDetail'>;

const InfoRow: React.FC<{ label: string; value?: string | null }> = ({
  label,
  value,
}) =>
  value ? (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  ) : null;

/** Xem chứng từ (chỉ đọc): thông tin chung + hạch toán Nợ/Có */
const VoucherDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { id, code } = route.params;
  const type = VOUCHER_TYPES[code];
  const baseCurrency = useAuthStore(
    s => s.selectedOrgUnit?.currencyCode ?? 'VND',
  );
  const {
    data: v,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useVoucherDetail(id);
  const { canDelete, confirmDelete, isDeleting } = useVoucherDelete(code);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (isError || !v) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>
          {(error as Error)?.message || t('common.loadError')}
        </Text>
        <AppButton
          title={t('common.retry')}
          variant="outline"
          onPress={() => refetch()}
        />
      </View>
    );
  }

  const currency = v.currencyCode || baseCurrency;
  const foreign = currency !== baseCurrency;
  const amount = v.totalAmount ?? v.amount ?? 0;
  const Icon = type.icon;
  const details = v.details ?? [];

  const renderLine = (d: VoucherDetail, i: number) => {
    const partner = d.daPartnerName || d.caPartnerName;
    const bank = d.daBankAccountNumber || d.caBankAccountNumber;
    const cashFlow = d.daCashFlowName || d.caCashFlowName;
    return (
      <View
        key={d.id}
        style={[styles.line, i < details.length - 1 && styles.lineDivider]}
      >
        <View style={styles.accounts}>
          <Text style={styles.account}>
            <Text style={styles.accountLabel}>
              {t('cashBank.voucher.debit')}{' '}
            </Text>
            {d.daCode || '—'}
          </Text>
          <Text style={styles.account}>
            <Text style={styles.accountLabel}>
              {t('cashBank.voucher.credit')}{' '}
            </Text>
            {d.caCode || '—'}
          </Text>
          <View style={styles.flex} />
          <Text style={styles.lineAmount}>
            {formatMoney(d.amount, currency)}
          </Text>
        </View>
        {d.description ? (
          <Text style={styles.lineDesc}>{d.description}</Text>
        ) : null}
        {[partner, bank, cashFlow].filter(Boolean).length ? (
          <Text style={styles.lineMeta} numberOfLines={2}>
            {[partner, bank, cashFlow].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => {
            refetch();
          }}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: type.tint }]}>
          <Icon size={24} color={type.color} />
        </View>
        <Text style={styles.heroNo}>{v.voucherNo}</Text>
        <Text style={styles.heroDate}>{formatDate(v.voucherDate)}</Text>
        <Text style={[styles.heroAmount, { color: type.color }]}>
          {type.direction === 'in' ? '+' : '−'}
          {formatMoney(amount, currency)} {currency}
        </Text>
        {foreign ? (
          <Text style={styles.heroSub}>
            {t('cashBank.voucher.exchange', {
              rate: formatMoney(v.exchangeRate, 'USD'),
              amount: formatMoney(v.totalAmountLC ?? v.amountLC),
              base: baseCurrency,
            })}
          </Text>
        ) : null}
        <View style={styles.heroBadge}>
          <StatusBadge status={v.status} />
        </View>
      </Card>

      <SectionHeader title={t('cashBank.voucher.info')} />
      <Card style={styles.info}>
        <InfoRow
          label={t('cashBank.voucher.partner')}
          value={
            v.partnerName
              ? `${v.partnerCode ? `${v.partnerCode} - ` : ''}${v.partnerName}`
              : null
          }
        />
        <InfoRow
          label={t('cashBank.voucher.address')}
          value={v.partnerAddress}
        />
        <InfoRow
          label={t('cashBank.voucher.taxCode')}
          value={v.partnerTaxCode}
        />
        <InfoRow label={t(type.contactKey)} value={v.contactName} />
        <InfoRow label={t('cashBank.voucher.reason')} value={v.reason} />
        <InfoRow
          label={t('cashBank.voucher.bankAccount')}
          value={v.bankAccountNumber}
        />
        <InfoRow label={t('cashBank.voucher.invoiceNo')} value={v.invoiceNo} />
        <InfoRow
          label={t('cashBank.voucher.attached')}
          value={v.attachedDocCount}
        />
        <InfoRow
          label={t('cashBank.voucher.defaultAccount')}
          value={v.defaultAccountCode}
        />
        <InfoRow
          label={t('cashBank.voucher.createdBy')}
          value={
            v.userNewCode
              ? `${v.userNewCode}${
                  v.dateNew ? ` · ${formatDate(v.dateNew)}` : ''
                }`
              : null
          }
        />
      </Card>

      <SectionHeader
        title={t('cashBank.voucher.entries', { count: details.length })}
      />
      <Card>
        {details.length ? (
          details.map(renderLine)
        ) : (
          <Text style={styles.noLines}>{t('cashBank.voucher.noEntries')}</Text>
        )}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>{t('cashBank.voucher.total')}</Text>
          <Text style={[styles.totalValue, { color: type.color }]}>
            {formatMoney(amount, currency)} {currency}
          </Text>
        </View>
      </Card>
      {canDelete ? (
        <Pressable
          onPress={() => confirmDelete(v, () => navigation.goBack())}
          disabled={isDeleting}
          style={({ pressed }) => [
            styles.deleteBtn,
            (pressed || isDeleting) && styles.deletePressed,
          ]}
        >
          {isDeleting ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <>
              <Trash2 size={18} color={colors.danger} />
              <Text style={styles.deleteText}>
                {t('cashBank.delete.button')}
              </Text>
            </>
          )}
        </Pressable>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  error: { color: colors.danger, textAlign: 'center', fontSize: 14 },
  hero: { alignItems: 'center', padding: spacing.xl },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNo: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
  },
  heroDate: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  heroAmount: {
    fontSize: 26,
    fontWeight: '800',
    marginTop: spacing.md,
    fontVariant: ['tabular-nums'],
  },
  heroSub: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs },
  heroBadge: { marginTop: spacing.md },
  info: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  infoLabel: { width: 112, fontSize: 13, color: colors.textSecondary },
  infoValue: { flex: 1, fontSize: 14, color: colors.text },
  line: { padding: spacing.md },
  lineDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  accounts: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  account: { fontSize: 14, fontWeight: '600', color: colors.text },
  accountLabel: { fontWeight: '400', color: colors.textMuted },
  lineAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  lineDesc: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  lineMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  noLines: {
    padding: spacing.lg,
    textAlign: 'center',
    color: colors.textMuted,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background,
  },
  totalLabel: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  totalValue: { fontSize: 16, fontWeight: '700' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 48,
    marginTop: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  deletePressed: { backgroundColor: colors.dangerLight },
  deleteText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});

export default VoucherDetailScreen;
