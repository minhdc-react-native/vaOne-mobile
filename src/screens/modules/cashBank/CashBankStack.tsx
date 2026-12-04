import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DrawerToggleButton } from '@react-navigation/drawer';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme';
import type { CashBankStackParamList } from '@/navigation/types';
import CashBankScreen from './CashBankScreen';
import VoucherListScreen from './VoucherListScreen';
import VoucherDetailScreen from './VoucherDetailScreen';
import CashBookReportScreen from './reports/CashBookReportScreen';
import { VOUCHER_TYPES } from './cashBankConfig';
import { withVoucherPermission } from './components/VoucherPermissionGuard';

const Stack = createNativeStackNavigator<CashBankStackParamList>();

const GuardedVoucherList = withVoucherPermission(VoucherListScreen);
const GuardedVoucherDetail = withVoucherPermission(VoucherDetailScreen);

const renderDrawerToggle = () => (
  <DrawerToggleButton tintColor={colors.textOnPrimary} />
);

/** Stack riêng của phân hệ: Tổng quan -> Danh sách chứng từ -> Chi tiết */
const CashBankStack: React.FC = () => {
  const { t } = useTranslation();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.textOnPrimary,
        headerTitleStyle: { fontWeight: '600' },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
        statusBarStyle: 'light',
      }}
    >
      <Stack.Screen
        name="CashBankHome"
        component={CashBankScreen}
        options={{
          title: t('menu.cashBank'),
          headerLeft: renderDrawerToggle,
        }}
      />
      <Stack.Screen
        name="VoucherList"
        component={GuardedVoucherList}
        options={({ route }) => ({
          title: t(VOUCHER_TYPES[route.params.code].titleKey),
        })}
      />
      <Stack.Screen
        name="VoucherDetail"
        component={GuardedVoucherDetail}
        options={({ route }) => ({
          title: t(VOUCHER_TYPES[route.params.code].titleKey),
        })}
      />
      <Stack.Screen
        name="CashBookReport"
        component={CashBookReportScreen}
        options={{ title: t('cashBank.reports.cash-book-report') }}
      />
    </Stack.Navigator>
  );
};

export default CashBankStack;
