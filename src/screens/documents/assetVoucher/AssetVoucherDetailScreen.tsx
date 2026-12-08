import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, Card, SectionHeader } from '@/components/common';
import { getDocumentType } from '@/constants/documentTypes';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import type { DocumentScreenProps } from '@/navigation/types';
import {
  useAssetVoucherDetail,
  useDeleteAssetVoucher,
} from '@/services/fixedAssetService';
import { colors, radius, spacing } from '@/theme';
import { Trash2 } from '@/theme/icons';
import type { FixedAssetVoucher } from '@/types/fixedAsset';
import { formatDate } from '@/utils/format';
import { useDocumentDelete } from '../components/documentActions';
import { assetVoucherLines, AssetVoucherLine } from './assetVoucherLines';
import { AssetVoucherLineRow } from './components/AssetVoucherLineRow';
import { ReferenceDocuments } from '../components/ReferenceDocuments';

type Props = DocumentScreenProps<'AssetVoucherDetail'>;

const voucherNo = (v: FixedAssetVoucher) => v.voucherNo;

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
 * Xem chứng từ tài sản / công cụ: thông tin chung + chi tiết theo nghiệp vụ
 * (điều chuyển / đánh giá lại / ghi giảm / kiểm kê). FlatList vì có thể nhiều tài sản.
 */
const AssetVoucherDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { money } = useNumberFormat();
  const { id, code } = route.params;
  const type = getDocumentType(code)!;
  const {
    data: v,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useAssetVoucherDetail(id);
  const { canDelete, confirmDelete, isDeleting } = useDocumentDelete(
    code,
    useDeleteAssetVoucher(),
    voucherNo,
  );

  const lines = useMemo(() => (v ? assetVoucherLines(v) : []), [v]);
  const renderItem: ListRenderItem<AssetVoucherLine> = useCallback(
    ({ item, index }) => (
      <AssetVoucherLineRow
        line={item}
        index={index + 1}
        first={index === 0}
        last={index === lines.length - 1}
      />
    ),
    [lines.length],
  );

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

  const Icon = type.icon;
  const f = (key: string) => t(`documents.asset.fields.${key}`);

  const header = (
    <View>
      <Card style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: type.tint }]}>
          <Icon size={24} color={type.color} />
        </View>
        <Text style={styles.heroNo}>{v.voucherNo}</Text>
        <Text style={styles.heroDate}>{formatDate(v.voucherDate)}</Text>
        {v.totalAmount ? (
          <Text style={[styles.heroAmount, { color: type.color }]}>
            {money(v.totalAmount)}
          </Text>
        ) : null}
      </Card>

      <SectionHeader title={t('documents.voucher.info')} />
      <Card style={styles.info}>
        <InfoRow
          label={f('partner')}
          value={
            v.partnerName
              ? `${v.partnerCode ? `${v.partnerCode} - ` : ''}${v.partnerName}`
              : null
          }
        />
        <InfoRow
          label={f('inventoryDate')}
          value={v.inventoryDate ? formatDate(v.inventoryDate) : null}
        />
        <InfoRow
          label={f('minutes')}
          value={
            v.minutesNo
              ? `${v.minutesNo}${
                  v.minutesDate ? ` · ${formatDate(v.minutesDate)}` : ''
                }`
              : null
          }
        />
        <InfoRow label={f('handoverPerson')} value={v.handoverPerson} />
        <InfoRow label={f('receiverPerson')} value={v.receiverPerson} />
        <InfoRow label={f('reason')} value={v.reason} />
        <InfoRow label={f('conclusion')} value={v.conclusion} />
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

      <SectionHeader
        title={t('documents.asset.lines', { count: lines.length })}
      />
    </View>
  );

  const footer = canDelete ? (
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
          <Text style={styles.deleteText}>{t('documents.delete.button')}</Text>
        </>
      )}
    </Pressable>
  ) : null;

  return (
    <FlatList
      style={styles.container}
      data={lines}
      keyExtractor={(l, i) => l.d.id ?? String(i)}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListFooterComponent={footer ?? undefined}
      ListEmptyComponent={
        <Card>
          <Text style={styles.noLines}>{t('documents.asset.noLines')}</Text>
        </Card>
      }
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
      initialNumToRender={12}
      maxToRenderPerBatch={20}
      windowSize={11}
      removeClippedSubviews={Platform.OS === 'android'}
    />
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
  heroNo: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
  },
  heroDate: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  heroAmount: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: spacing.md,
    fontVariant: ['tabular-nums'],
  },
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
  noLines: {
    padding: spacing.lg,
    textAlign: 'center',
    color: colors.textMuted,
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

export default AssetVoucherDetailScreen;
