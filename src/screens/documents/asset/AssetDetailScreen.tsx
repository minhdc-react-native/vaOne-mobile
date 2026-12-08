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
import { AppButton, Card, SectionHeader } from '@/components/common';
import { getDocumentType } from '@/constants/documentTypes';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import type { DocumentScreenProps } from '@/navigation/types';
import { useAssetDetail, useDeleteAsset } from '@/services/fixedAssetService';
import { colors, radius, spacing } from '@/theme';
import { Trash2 } from '@/theme/icons';
import type { FixedAsset } from '@/types/fixedAsset';
import { formatDate } from '@/utils/format';
import { useDocumentDelete } from '../components/documentActions';
import { ReferenceDocuments } from '../components/ReferenceDocuments';

type Props = DocumentScreenProps<'AssetDetail'>;

const assetCode = (a: FixedAsset) => a.code;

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

/**
 * Xem 1 tài sản cố định / công cụ dụng cụ trong sổ (web: fixedAssetToolsForm).
 * Công cụ (type 2) dùng nhãn "Giá trị / Phân bổ lũy kế / Ngày PB..." như web.
 */
const AssetDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { money, fmt } = useNumberFormat();
  const { id, code } = route.params;
  const type = getDocumentType(code)!;
  const {
    data: a,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useAssetDetail(id);
  const { canDelete, confirmDelete, isDeleting } = useDocumentDelete(
    code,
    useDeleteAsset(),
    assetCode,
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (isError || !a) {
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

  const tool = (a.type ?? type.assetType) === 2;
  const Icon = type.icon;
  // Nhãn theo loại: tài sản (asset) / công cụ (tool) — giống table fixedAssetTools1/2 của web
  const f = (key: string) =>
    t(`documents.asset.fields.${key}`, {
      context: tool ? 'tool' : undefined,
    });
  const m = (v?: number | null) => money(v, undefined, { keepZero: true });

  return (
    <ScrollView
      style={styles.container}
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
        <Text style={styles.heroCode}>{a.code}</Text>
        <Text style={styles.heroName}>{a.name}</Text>
        <Text style={[styles.heroAmount, { color: type.color }]}>
          {m(a.remainingValue)}
        </Text>
        <Text style={styles.heroSub}>{f('remainingValue')}</Text>
        {a.isNotDepreciated ? (
          <Text style={styles.badge}>{f('notDepreciated')}</Text>
        ) : null}
      </Card>

      <SectionHeader title={t('documents.voucher.info')} />
      <Card style={styles.info}>
        <InfoRow
          label={f('increaseVoucher')}
          value={
            a.voucherNo
              ? `${a.voucherNo}${
                  a.voucherDate ? ` · ${formatDate(a.voucherDate)}` : ''
                }`
              : null
          }
        />
        <InfoRow label={f('department')} value={a.departmentCode} />
        {tool ? (
          <InfoRow
            label={f('quantity')}
            value={
              a.quantity != null
                ? `${fmt(a.quantity, 'quantity', { keepZero: true })} ${
                    a.unitCode ?? ''
                  }`
                : null
            }
          />
        ) : null}
        {tool ? (
          <InfoRow
            label={f('price')}
            value={a.price != null ? fmt(a.price, 'price') : null}
          />
        ) : null}
        <InfoRow label={f('description')} value={a.description} />
      </Card>

      <ReferenceDocuments items={a.referenceIds} />

      <SectionHeader title={t('documents.asset.sections.value')} />
      <Card style={styles.info}>
        <InfoRow label={f('originalCost')} value={m(a.originalCost)} />
        <InfoRow label={f('depreciableValue')} value={m(a.depreciableValue)} />
        <InfoRow
          label={f('accumulatedDepreciation')}
          value={m(a.accumulatedDepreciation)}
        />
        <InfoRow label={f('remainingValue')} value={m(a.remainingValue)} />
      </Card>

      <SectionHeader title={f('depreciationSection')} />
      <Card style={styles.info}>
        <InfoRow
          label={f('depreciationStartDate')}
          value={
            a.depreciationStartDate ? formatDate(a.depreciationStartDate) : null
          }
        />
        <InfoRow
          label={f('usefulLife')}
          value={
            a.usefulLifeMonths != null
              ? t('documents.asset.months', { count: a.usefulLifeMonths })
              : null
          }
        />
        <InfoRow
          label={f('monthlyDepreciation')}
          value={m(a.monthlyDepreciation)}
        />
        <InfoRow
          label={f('originalCostAccount')}
          value={a.originalCostAccountCode}
        />
        <InfoRow
          label={f('depreciationAccount')}
          value={a.depreciationAccountCode}
        />
      </Card>

      {a.manufacturer ||
      a.serialNo ||
      a.countryOfOrigin ||
      a.manufactureYear ||
      a.supplierCode ||
      a.note ? (
        <>
          <SectionHeader title={t('documents.asset.sections.extra')} />
          <Card style={styles.info}>
            <InfoRow label={f('serialNo')} value={a.serialNo} />
            <InfoRow label={f('manufacturer')} value={a.manufacturer} />
            <InfoRow label={f('countryOfOrigin')} value={a.countryOfOrigin} />
            <InfoRow
              label={f('manufactureYear')}
              value={a.manufactureYear ? String(a.manufactureYear) : null}
            />
            <InfoRow label={f('supplier')} value={a.supplierCode} />
            <InfoRow label={f('note')} value={a.note} />
          </Card>
        </>
      ) : null}

      {canDelete ? (
        <Pressable
          onPress={() => confirmDelete(a, () => navigation.goBack())}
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
                {t('documents.asset.deleteButton', {
                  context: tool ? 'tool' : undefined,
                })}
              </Text>
            </>
          )}
        </Pressable>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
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
  heroCode: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
  },
  heroName: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  heroAmount: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: spacing.md,
    fontVariant: ['tabular-nums'],
  },
  heroSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  badge: {
    marginTop: spacing.md,
    fontSize: 11,
    fontWeight: '600',
    color: colors.warning,
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  info: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  infoLabel: { width: 128, fontSize: 13, color: colors.textSecondary },
  infoValue: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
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

export default AssetDetailScreen;
