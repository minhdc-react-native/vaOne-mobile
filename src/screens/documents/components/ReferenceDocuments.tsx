/**
 * Chứng từ tham chiếu (`referenceIds`) — web: shared/components/Select/ReferenceSelect.tsx
 * (nhãn common:label.reference "Tham chiếu"; bấm số chứng từ → onEditVoucher(code, id)).
 * Dùng chung cho voucher, order, assetVoucher, asset. Không có dữ liệu → không hiện.
 */
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, SectionHeader } from '@/components/common';
import { ChevronRight, FileText, Link2 } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import { getDocumentType } from '@/constants/documentTypes';
import type { DocumentReference } from '@/types/document';
import { canOpenDocument, useOpenDocument } from './useOpenDocument';

const ReferenceRow: React.FC<{
  item: DocumentReference;
  last: boolean;
  onOpen: (code: string, id: string) => void;
}> = ({ item, last, onOpen }) => {
  const { t } = useTranslation();
  const type = getDocumentType(item.voucherCode);
  const Icon = type?.icon ?? FileText;
  const openable = canOpenDocument(item.voucherCode, item.id);
  const name = item.voucherName || (type ? t(type.titleKey) : item.voucherCode);
  return (
    <Pressable
      disabled={!openable}
      onPress={() => onOpen(item.voucherCode, item.id)}
      style={({ pressed }) => [
        styles.row,
        !last && styles.divider,
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: type?.tint ?? colors.background },
        ]}
      >
        <Icon size={18} color={type?.color ?? colors.textSecondary} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.no, openable && styles.link]} numberOfLines={1}>
          {item.voucherNo || '—'}
        </Text>
        <Text style={styles.name} numberOfLines={1}>
          {item.voucherCode ? `${item.voucherCode} · ${name}` : name}
        </Text>
      </View>
      {openable ? <ChevronRight size={18} color={colors.textMuted} /> : null}
    </Pressable>
  );
};

export const ReferenceDocuments: React.FC<{
  items?: DocumentReference[] | null;
}> = memo(({ items }) => {
  const { t } = useTranslation();
  const open = useOpenDocument();
  const list = (items ?? []).filter(r => r && (r.id || r.voucherNo));
  if (!list.length) {
    return null;
  }
  return (
    <>
      <SectionHeader
        icon={Link2}
        title={t('documents.reference.title', { count: list.length })}
      />
      <Card>
        {list.map((r, i) => (
          <ReferenceRow
            key={`${r.id}-${i}`}
            item={r}
            last={i === list.length - 1}
            onOpen={open}
          />
        ))}
      </Card>
    </>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  pressed: { backgroundColor: colors.background },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1 },
  no: { fontSize: 14, fontWeight: '700', color: colors.text },
  link: { color: colors.primaryDark },
  name: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
