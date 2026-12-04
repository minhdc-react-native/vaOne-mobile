import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { DrawerScreenProps } from '@react-navigation/drawer';

export type CashBankStackParamList = {
  CashBankHome: undefined;
  VoucherList: { code: 'PTT' | 'PCT' | 'GBC' | 'GBN' };
  VoucherDetail: { id: string; code: 'PTT' | 'PCT' | 'GBC' | 'GBN' };
  CashBookReport: undefined;
};

export type DrawerParamList = {
  Home: undefined;
  CashBank: NavigatorScreenParams<CashBankStackParamList> | undefined;
  Purchase: undefined;
  Sales: undefined;
  Invoice: undefined;
  Inventory: undefined;
  Assets: undefined;
  Costing: undefined;
  PeriodEnd: undefined;
  Tax: undefined;
  Reports: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  SelectCompany: undefined;
  SelectOrgUnit: undefined;
  Main: NavigatorScreenParams<DrawerParamList>;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type MainDrawerScreenProps<T extends keyof DrawerParamList> =
  DrawerScreenProps<DrawerParamList, T>;

export type CashBankScreenProps<T extends keyof CashBankStackParamList> =
  NativeStackScreenProps<CashBankStackParamList, T>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
