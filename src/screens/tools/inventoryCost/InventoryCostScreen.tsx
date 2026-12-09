import { useSelectedYear } from '@/store/periodStore';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  SearchSelectSheet,
  SelectItem,
  TimeRangeSelect,
} from '@/components/common';
import type { ToolScreenProps } from '@/navigation/types';
import { useInventoryCostCalculate } from '@/services/inventoryCostService';
import { lookupService } from '@/services/lookupService';
import { colors, radius, spacing } from '@/theme';
import { Calculator, Package, Warehouse, X } from '@/theme/icons';
import { formatDate } from '@/utils/format';
import type { TimeRangeKey } from '@/utils/timeRange';
import { ToolFormLayout, useToolSubmit } from '../components/ToolFormLayout';
import { PickerField } from '../components/PickerField';
import { buildInventoryCostBody } from './inventoryCostUtils';

/** Bám theo web vaOnline2026: src/features/inventory/inventory-cost.tsx */

type Props = ToolScreenProps<'InventoryCost'>;

/** Hiện tối đa bấy nhiêu mã hàng đã chọn, còn lại gộp "+n" */
const MAX_CHIPS = 12;

/** Tính giá xuất kho: chọn kỳ (tháng/quý/năm), kho, mặt hàng -> gửi tác vụ tính nền */
const InventoryCostScreen: React.FC<Props> = () => {
  const { t } = useTranslation();
  const [time, setTime] = useState<TimeRangeKey>('this_month');
  const year = useSelectedYear();
  const [warehouse, setWarehouse] = useState<SelectItem | null>(null);
  const [products, setProducts] = useState<SelectItem[]>([]);
  const [picker, setPicker] = useState<'warehouse' | 'product' | null>(null);
  const mutation = useInventoryCostCalculate();
  const busy = mutation.isPending;
  const submit = useToolSubmit(
    mutation,
    'tools.inventoryCost.title',
    'tools.inventoryCost.failed',
  );

  const onSubmit = () => {
    const body = buildInventoryCostBody(
      time,
      warehouse?.id ?? null,
      products.map(p => p.id),
      new Date(),
      year,
    );
    submit(
      body,
      t('tools.inventoryCost.confirm', {
        from: formatDate(body.fromDate),
        to: formatDate(body.toDate),
      }),
    );
  };

  const shownProducts = products.slice(0, MAX_CHIPS);

  return (
    <ToolFormLayout
      icon={Calculator}
      iconColor={colors.warning}
      iconTint={colors.warningLight}
      intro={t('tools.inventoryCost.intro')}
      busy={busy}
      onSubmit={onSubmit}
      overlays={
        <>
          <SearchSelectSheet
            visible={picker === 'warehouse'}
            title={t('tools.inventoryCost.warehouse')}
            queryKey="warehouse"
            fetchPage={lookupService.warehouses}
            selected={warehouse ? [warehouse] : []}
            onDone={([w]) => {
              setWarehouse(w ?? null);
              setPicker(null);
            }}
            onClose={() => setPicker(null)}
          />
          <SearchSelectSheet
            visible={picker === 'product'}
            title={t('tools.inventoryCost.products')}
            queryKey="product"
            fetchPage={lookupService.products}
            multiple
            selected={products}
            onDone={items => {
              setProducts(items);
              setPicker(null);
            }}
            onClose={() => setPicker(null)}
          />
        </>
      }
    >
      <TimeRangeSelect value={time} onChange={setTime} forMonth />

      <PickerField
        icon={Warehouse}
        label={t('tools.inventoryCost.warehouse')}
        value={
          warehouse
            ? `${warehouse.code} - ${warehouse.name}`
            : t('tools.inventoryCost.allWarehouses')
        }
        placeholder={!warehouse}
        onPress={() => setPicker('warehouse')}
        onClear={warehouse ? () => setWarehouse(null) : undefined}
        disabled={busy}
      />

      <PickerField
        icon={Package}
        label={t('tools.inventoryCost.products')}
        value={
          products.length
            ? t('tools.inventoryCost.productsSelected', {
                count: products.length,
              })
            : t('tools.inventoryCost.allProducts')
        }
        placeholder={!products.length}
        onPress={() => setPicker('product')}
        onClear={products.length ? () => setProducts([]) : undefined}
        disabled={busy}
      />
      {products.length ? (
        <View style={styles.chips}>
          {shownProducts.map(p => (
            <Pressable
              key={p.id}
              onPress={() =>
                setProducts(prev => prev.filter(x => x.id !== p.id))
              }
              style={styles.chip}
              disabled={busy}
              accessibilityLabel={`${p.code} ✕`}
            >
              <Text style={styles.chipText} numberOfLines={1}>
                {p.code}
              </Text>
              <X size={12} color={colors.textSecondary} />
            </Pressable>
          ))}
          {products.length > MAX_CHIPS ? (
            <Text style={styles.more}>+{products.length - MAX_CHIPS}</Text>
          ) : null}
        </View>
      ) : null}
    </ToolFormLayout>
  );
};

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '48%',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { flexShrink: 1, fontSize: 13, color: colors.text },
  more: { alignSelf: 'center', fontSize: 13, color: colors.textSecondary },
});

export default InventoryCostScreen;
