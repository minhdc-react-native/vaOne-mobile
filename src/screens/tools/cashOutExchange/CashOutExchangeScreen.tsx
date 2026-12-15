import { useSelectedYear } from '@/store/periodStore';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  BottomSheet,
  Card,
  SearchSelectSheet,
  SectionHeader,
  SelectItem,
  TimeRangeSelect,
} from '@/components/common';
import {
  documentDetailRoute,
  hasDocumentDetail,
} from '@/constants/documentTypes';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import type { ToolScreenProps } from '@/navigation/types';
import { ApiError } from '@/services/api/client';
import {
  useCashOutExchange,
  useForeignCurrencies,
  usePartnerSettlementSettings,
} from '@/services/cashOutExchangeService';
import { accountLookup } from '@/services/lookupService';
import { colors, radius, spacing } from '@/theme';
import {
  Check,
  ChevronRight,
  Minus,
  Coins,
  TrendingDown,
  TrendingUp,
} from '@/theme/icons';
import { formatDate } from '@/utils/format';
import type { TimeRangeKey } from '@/utils/timeRange';
import { PickerField } from '../components/PickerField';
import { ToolFormLayout, useToolSubmit } from '../components/ToolFormLayout';
import {
  buildCashOutExchangeBody,
  NegativeBalanceLine,
  parseNegativeBalance,
} from './cashOutExchangeUtils';

/** Bám theo web vaOnline2026: src/features/cash-bank/cashOutExchange.tsx */

type Props = ToolScreenProps<'CashOutExchange'>;

/** Web: AccountCombobox filter { type: "list", values: "515" / "635" } */
const gainAccounts = accountLookup(['515']);
const lossAccounts = accountLookup(['635']);

/** Tính tỷ giá xuất quỹ ngoại tệ: kỳ, TK lãi / lỗ tỷ giá, loại ngoại tệ -> tác vụ nền */
const CashOutExchangeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const { fmt, money } = useNumberFormat();
  const [time, setTime] = useState<TimeRangeKey>('this_month');
  const year = useSelectedYear();
  const [gain, setGain] = useState<SelectItem | null>(null);
  const [loss, setLoss] = useState<SelectItem | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [picker, setPicker] = useState<'gain' | 'loss' | null>(null);
  const [negative, setNegative] = useState<{
    message: string;
    lines: NegativeBalanceLine[];
  } | null>(null);

  const currencies = useForeignCurrencies();
  const settings = usePartnerSettlementSettings();
  const mutation = useCashOutExchange();

  // TK lãi / lỗ mặc định từ tham số "Bù trừ đối tượng" (web: useGetPartnerSettlement)
  useEffect(() => {
    const gainCode = settings.data?.gainAccountCode;
    const lossCode = settings.data?.lossAccountCode;
    if (!gainCode && !lossCode) {
      return;
    }
    // Hiện mã ngay, tên điền sau khi tra cây tài khoản
    if (gainCode) {
      setGain(g => g ?? { id: gainCode, code: gainCode, name: '' });
    }
    if (lossCode) {
      setLoss(l => l ?? { id: lossCode, code: lossCode, name: '' });
    }
    let alive = true;
    // Tra theo chính mã mặc định (có thể không thuộc 515 / 635), 1 lần gọi cho cả hai
    accountLookup([gainCode, lossCode].filter((c): c is string => !!c))('', 0)
      .then(({ data }) => {
        if (!alive) {
          return;
        }
        // Chỉ điền tên khi người dùng chưa chọn tài khoản khác
        const withName = (cur: SelectItem | null, code?: string | null) => {
          const found = code && data.find(a => a.code === code);
          return found && cur?.code === code && !cur.name ? found : cur;
        };
        setGain(g => withName(g, gainCode));
        setLoss(l => withName(l, lossCode));
      })
      .catch(() => {}); // lỗi tra cứu: giữ nguyên hiển thị mã
    return () => {
      alive = false;
    };
  }, [settings.data]);

  const handleError = useCallback((e: Error) => {
    const neg = parseNegativeBalance(
      e instanceof ApiError ? e.data : undefined,
    );
    if (neg) {
      setNegative(neg);
      return true;
    }
    return false;
  }, []);
  const submit = useToolSubmit(
    mutation,
    'tools.cashOutExchange.title',
    'tools.cashOutExchange.failed',
    handleError,
  );

  const list = currencies.data ?? [];
  const allChecked = list.length > 0 && list.every(c => codes.includes(c.code));
  const someChecked = !allChecked && list.some(c => codes.includes(c.code));
  const toggle = (code: string) =>
    setCodes(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code],
    );

  const onSubmit = () => {
    const body = buildCashOutExchangeBody(
      time,
      codes,
      gain?.code ?? null,
      loss?.code ?? null,
      new Date(),
      year,
    );
    submit(
      body,
      t('tools.cashOutExchange.confirm', {
        from: formatDate(body.fromDate),
        to: formatDate(body.toDate),
      }),
    );
  };

  const openVoucher = (line: NegativeBalanceLine) => {
    if (!line.voucherId || !hasDocumentDetail(line.voucherCode)) {
      return;
    }
    setNegative(null);
    (navigation as unknown as NavigationProp<ParamListBase>).navigate(
      documentDetailRoute(line.voucherCode!),
      { id: line.voucherId, code: line.voucherCode },
    );
  };

  const accountLabel = (a: SelectItem | null) =>
    a
      ? a.name
        ? `${a.code} - ${a.name}`
        : a.code
      : t('tools.cashOutExchange.noAccount');

  return (
    <ToolFormLayout
      icon={Coins}
      iconColor={colors.success}
      iconTint={colors.successLight}
      intro={t('tools.cashOutExchange.intro')}
      busy={mutation.isPending}
      onSubmit={onSubmit}
      overlays={
        <>
          <SearchSelectSheet
            visible={picker === 'gain'}
            title={t('tools.cashOutExchange.gainAccount')}
            queryKey="account-515"
            fetchPage={gainAccounts}
            selected={gain ? [gain] : []}
            onDone={([a]) => {
              setGain(a ?? null);
              setPicker(null);
            }}
            onClose={() => setPicker(null)}
          />
          <SearchSelectSheet
            visible={picker === 'loss'}
            title={t('tools.cashOutExchange.lossAccount')}
            queryKey="account-635"
            fetchPage={lossAccounts}
            selected={loss ? [loss] : []}
            onDone={([a]) => {
              setLoss(a ?? null);
              setPicker(null);
            }}
            onClose={() => setPicker(null)}
          />
          <BottomSheet
            visible={!!negative}
            onClose={() => setNegative(null)}
            title={t('tools.cashOutExchange.negativeTitle')}
            maxHeight="80%"
          >
            <Text style={styles.negMessage}>{negative?.message}</Text>
            <ScrollView style={styles.negList}>
              {(negative?.lines ?? []).map((l, i) => {
                const canOpen =
                  !!l.voucherId && hasDocumentDetail(l.voucherCode);
                return (
                  <Pressable
                    key={l.id ?? `${l.voucherId}-${i}`}
                    onPress={() => openVoucher(l)}
                    disabled={!canOpen}
                    style={({ pressed }) => [
                      styles.negRow,
                      i > 0 && styles.divider,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.flex}>
                      <Text style={styles.negNo}>
                        {l.voucherNo || '—'}
                        <Text style={styles.negMeta}>
                          {'  '}
                          {formatDate(l.voucherDate)} · {l.currencyCode}
                        </Text>
                      </Text>
                      <Text style={styles.negMeta}>
                        {t('tools.cashOutExchange.balanceBefore', {
                          value: money(l.balanceBefore, l.currencyCode, {
                            keepZero: true,
                          }),
                        })}
                        {'  ·  '}
                        {t('tools.cashOutExchange.amount', {
                          value: money(l.amount, l.currencyCode, {
                            keepZero: true,
                          }),
                        })}
                      </Text>
                    </View>
                    {canOpen ? (
                      <ChevronRight size={18} color={colors.textMuted} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </BottomSheet>
        </>
      }
    >
      <TimeRangeSelect value={time} onChange={setTime} forMonth />

      <PickerField
        icon={TrendingUp}
        label={t('tools.cashOutExchange.gainAccount')}
        value={accountLabel(gain)}
        placeholder={!gain}
        onPress={() => setPicker('gain')}
      />
      <PickerField
        icon={TrendingDown}
        label={t('tools.cashOutExchange.lossAccount')}
        value={accountLabel(loss)}
        placeholder={!loss}
        onPress={() => setPicker('loss')}
      />

      <SectionHeader
        title={t('tools.cashOutExchange.currencies')}
        right={
          list.length ? (
            <Pressable
              onPress={() => setCodes(allChecked ? [] : list.map(c => c.code))}
              hitSlop={8}
              style={styles.selectAll}
              accessibilityRole="checkbox"
              accessibilityLabel={t('tools.cashOutExchange.selectAll')}
              accessibilityState={{
                checked: allChecked ? true : someChecked ? 'mixed' : false,
              }}
            >
              <Text style={styles.selectAllText}>
                {t('tools.cashOutExchange.selectAll')}
              </Text>
              <View
                style={[
                  styles.box,
                  allChecked && styles.boxOn,
                  someChecked && styles.boxOnSome,
                ]}
              >
                {allChecked ? (
                  <Check size={14} color={colors.textOnPrimary} />
                ) : someChecked ? (
                  <Minus size={14} color={colors.textOnPrimary} />
                ) : null}
              </View>
            </Pressable>
          ) : null
        }
      />
      <Card>
        {currencies.isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : list.length ? (
          list.map((c, i) => {
            const on = codes.includes(c.code);
            return (
              <Pressable
                key={c.id ?? c.code}
                onPress={() => toggle(c.code)}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && styles.divider,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
              >
                <View style={[styles.box, on && styles.boxOn]}>
                  {on ? <Check size={14} color={colors.textOnPrimary} /> : null}
                </View>
                <Text style={styles.code}>{c.code}</Text>
                <Text style={styles.name} numberOfLines={1}>
                  {c.name}
                </Text>
                {c.exchangeRate ? (
                  <Text style={styles.rate}>
                    {fmt(c.exchangeRate, 'exchange')}
                  </Text>
                ) : null}
              </Pressable>
            );
          })
        ) : (
          <Text style={styles.empty}>
            {currencies.isError
              ? (currencies.error as Error)?.message || t('common.loadError')
              : t('tools.cashOutExchange.noCurrency')}
          </Text>
        )}
      </Card>
    </ToolFormLayout>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  selectAll: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  selectAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  boxOnSome: {
    backgroundColor: colors.textSecondary,
    borderColor: colors.textSecondary,
  },
  code: { width: 48, fontSize: 15, fontWeight: '700', color: colors.text },
  name: { flex: 1, fontSize: 14, color: colors.textSecondary },
  rate: { fontSize: 13, color: colors.text, fontVariant: ['tabular-nums'] },
  loading: { marginVertical: spacing.lg },
  empty: { padding: spacing.lg, textAlign: 'center', color: colors.textMuted },
  negMessage: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    fontSize: 14,
    color: colors.warning,
  },
  negList: { flexGrow: 0 },
  negRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md - 2,
    borderRadius: radius.sm,
  },
  negNo: { fontSize: 15, fontWeight: '600', color: colors.text },
  negMeta: {
    fontSize: 12,
    fontWeight: '400',
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});

export default CashOutExchangeScreen;
