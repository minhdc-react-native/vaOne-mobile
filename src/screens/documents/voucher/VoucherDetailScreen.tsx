import React, { useEffect } from 'react';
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
import type { DocumentScreenProps } from '@/navigation/types';
import type { TaxDetail, VoucherDetail } from '@/types/voucher';
import { formatDate } from '@/utils/format';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import {
  directionSign,
  getDocumentType,
  linkedOrderParams,
} from '@/constants/documentTypes';
import { useVoucherDelete } from './hooks/useVoucherDelete';
import { Card, SectionHeader } from '@/components/common';
import { StatusBadge } from '../components/StatusBadge';
import { ReferenceDocuments } from '../components/ReferenceDocuments';
import { AllocationList } from './components/AllocationList';

type Props = DocumentScreenProps<'VoucherDetail'>;

/** Chứng từ hóa đơn (nhận / xuất hóa đơn): không hiện phần hạch toán chi tiết */
const HIDE_ENTRIES_CODES = new Set(['VPI', 'VSI']);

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
  const { fmt, money } = useNumberFormat();
  const { id, code } = route.params;
  const type = getDocumentType(code)!;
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
  const order = linkedOrderParams(v?.orderInfo);
  const orderId = order?.id;
  const orderCode = order?.code;

  // Mở voucher sinh từ order (VD từ báo cáo) → thay bằng màn order gốc
  useEffect(() => {
    if (orderId && orderCode) {
      navigation.replace('OrderDetail', { id: orderId, code: orderCode });
    }
  }, [navigation, orderId, orderCode]);

  if (isLoading || order) {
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
  const tax = v.totalTaxAmount ?? 0;
  const amount = v.totalAmount ?? (v.amount ?? 0) + tax;
  const taxDetails = v.taxDetails ?? [];

  /** 1 dòng thuế: mã thuế + thuế suất, tiền thuế, tiền trước thuế, TK, hóa đơn, đối tượng */
  const renderTaxLine = (d: TaxDetail, i: number) => {
    const invoice = [
      d.invoiceSymbol,
      d.invoiceNo
        ? t('documents.voucher.invoiceNumber', { no: d.invoiceNo })
        : null,
      d.invoiceDate ? formatDate(d.invoiceDate) : null,
    ].filter(Boolean);
    const partner = d.taxPartnerName || d.partnerName;
    return (
      <View
        key={d.id ?? i}
        style={[styles.line, i < taxDetails.length - 1 && styles.lineDivider]}
      >
        <View style={styles.accounts}>
          <Text style={styles.account} numberOfLines={1}>
            {d.taxCategoryCode || '—'}
          </Text>
          {d.taxPercentage !== undefined && d.taxPercentage !== null ? (
            <Text style={styles.taxRate}>
              {t('documents.voucher.taxRate', { rate: d.taxPercentage })}
            </Text>
          ) : null}
          <View style={styles.flex} />
          <Text style={styles.lineAmount}>{money(d.taxAmount, currency)}</Text>
        </View>
        <Text style={styles.lineMeta}>
          {t('documents.voucher.amountBeforeTax')}{' '}
          <Text style={styles.lineMetaValue}>
            {money(d.amountWithoutTax, currency)}
          </Text>
          {d.daCode || d.caCode
            ? `  ·  ${t('documents.voucher.debit')} ${d.daCode || '—'} / ${t(
                'documents.voucher.credit',
              )} ${d.caCode || '—'}`
            : ''}
        </Text>
        {d.itemName || d.description ? (
          <Text style={styles.lineDesc}>{d.itemName || d.description}</Text>
        ) : null}
        {invoice.length ? (
          <Text style={styles.lineMeta} numberOfLines={1}>
            {t('documents.voucher.invoice')}: {invoice.join(' · ')}
          </Text>
        ) : null}
        {partner ? (
          <Text style={styles.lineMeta} numberOfLines={2}>
            {partner}
            {d.taxCode
              ? ` · ${t('documents.voucher.taxCode')} ${d.taxCode}`
              : ''}
          </Text>
        ) : null}
      </View>
    );
  };
  const Icon = type.icon;
  const details = v.details ?? [];
  // Không có dòng hạch toán (VD chứng từ chỉ có liên kết thanh toán) → ẩn cả khối
  const showEntries =
    details.length > 0 && !HIDE_ENTRIES_CODES.has(v.voucherCode ?? code);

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
              {t('documents.voucher.debit')}{' '}
            </Text>
            {d.daCode || '—'}
          </Text>
          <Text style={styles.account}>
            <Text style={styles.accountLabel}>
              {t('documents.voucher.credit')}{' '}
            </Text>
            {d.caCode || '—'}
          </Text>
          <View style={styles.flex} />
          {d.amount ? (
            <Text style={styles.lineAmount}>{money(d.amount, currency)}</Text>
          ) : (
            <Text style={styles.meta} numberOfLines={1}>
              {`≈ ${money(d.amountLC)} ${baseCurrency}`}
            </Text>
          )}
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
          {directionSign(type.direction)}
          {money(amount, currency, { keepZero: true })} {currency}
        </Text>
        {tax ? (
          <Text style={styles.heroSub}>
            {t('documents.voucher.amountBeforeTax')} {money(v.amount, currency)}
            {'  ·  '}
            {t('documents.voucher.taxAmount')} {money(tax, currency)}
          </Text>
        ) : null}
        {foreign ? (
          <Text style={styles.heroSub}>
            {t('documents.voucher.exchange', {
              rate: fmt(v.exchangeRate, 'exchange'),
              amount: money(v.totalAmountLC ?? v.amountLC),
              base: baseCurrency,
            })}
          </Text>
        ) : null}
        <View style={styles.heroBadge}>
          <StatusBadge status={v.status} />
        </View>
      </Card>

      <SectionHeader title={t('documents.voucher.info')} />
      <Card style={styles.info}>
        <InfoRow
          label={t('documents.voucher.partner')}
          value={
            v.partnerName
              ? `${v.partnerCode ? `${v.partnerCode} - ` : ''}${v.partnerName}`
              : null
          }
        />
        <InfoRow
          label={t('documents.voucher.address')}
          value={v.partnerAddress}
        />
        <InfoRow
          label={t('documents.voucher.taxCode')}
          value={v.partnerTaxCode}
        />
        <InfoRow
          label={t(type.contactKey ?? 'documents.voucher.contact')}
          value={v.contactName}
        />
        <InfoRow label={t('documents.voucher.reason')} value={v.reason} />
        <InfoRow
          label={t('documents.voucher.bankAccount')}
          value={v.bankAccountNumber}
        />
        <InfoRow label={t('documents.voucher.invoiceNo')} value={v.invoiceNo} />
        <InfoRow
          label={t('documents.voucher.attached')}
          value={v.attachedDocCount}
        />
        <InfoRow
          label={t('documents.voucher.defaultAccount')}
          value={v.defaultAccountCode}
        />
        <InfoRow
          label={t('documents.voucher.createdBy')}
          value={
            v.userNewCode
              ? `${v.userNewCode}${
                  v.dateNew ? ` · ${formatDate(v.dateNew)}` : ''
                }`
              : null
          }
        />
      </Card>

      <ReferenceDocuments items={v.referenceIds} />

      {showEntries ? (
        <>
          <SectionHeader
            title={t('documents.voucher.entries', { count: details.length })}
          />
          <Card>
            {details.map(renderLine)}
            <View style={styles.totals}>
              {tax ? (
                <>
                  <View style={styles.subTotalRow}>
                    <Text style={styles.subTotalLabel}>
                      {t('documents.voucher.amountBeforeTax')}
                    </Text>
                    <Text style={styles.subTotalValue}>
                      {money(v.amount, currency)}
                    </Text>
                  </View>
                  <View style={styles.subTotalRow}>
                    <Text style={styles.subTotalLabel}>
                      {t('documents.voucher.taxAmount')}
                    </Text>
                    <Text style={styles.subTotalValue}>
                      {money(tax, currency)}
                    </Text>
                  </View>
                </>
              ) : null}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  {t('documents.voucher.total')}
                </Text>
                <Text style={[styles.totalValue, { color: type.color }]}>
                  {money(amount, currency, { keepZero: true })} {currency}
                </Text>
              </View>
            </View>
          </Card>
        </>
      ) : null}

      {taxDetails.length ? (
        <>
          <SectionHeader
            title={t('documents.voucher.taxes', { count: taxDetails.length })}
          />
          <Card>
            {taxDetails.map(renderTaxLine)}
            <View style={[styles.totals, styles.totalRow]}>
              <Text style={styles.totalLabel}>
                {t('documents.voucher.taxAmount')}
              </Text>
              <Text style={styles.totalValue}>
                {money(tax, currency, { keepZero: true })} {currency}
              </Text>
            </View>
          </Card>
        </>
      ) : null}

      <AllocationList rows={v.allocations} currency={currency} />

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
                {t('documents.delete.button')}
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
  totals: { backgroundColor: colors.background, padding: spacing.md },
  subTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
  },
  subTotalLabel: { fontSize: 13, color: colors.textSecondary },
  subTotalValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taxRate: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.info,
    backgroundColor: colors.infoLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  lineMetaValue: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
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
  meta: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
});

export default VoucherDetailScreen;
