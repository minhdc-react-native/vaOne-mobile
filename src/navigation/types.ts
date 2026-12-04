import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { DrawerScreenProps } from '@react-navigation/drawer';
import type { VoucherDetailCode } from '@/constants/vouchers';

/** Màn danh mục dùng chung — stack phân hệ nào cần thì gộp vào ParamList của nó */
export type CategoryStackParamList = {
  AccountList: undefined;
  AccountDetail: { id: string; code?: string };
  AccountEdit: { id: string };
};

/** Báo cáo dùng chung — gộp vào ParamList của stack phân hệ cần dùng */
export type ReportStackParamList = {
  CashBookReport: undefined;
};

export type CashBankStackParamList = {
  CashBankHome: undefined;
  VoucherList: { code: VoucherDetailCode };
  VoucherDetail: { id: string; code: VoucherDetailCode };
} & CategoryStackParamList &
  ReportStackParamList;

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

export type CategoryScreenProps<T extends keyof CategoryStackParamList> =
  NativeStackScreenProps<CategoryStackParamList, T>;

export type ReportScreenProps<T extends keyof ReportStackParamList> =
  NativeStackScreenProps<ReportStackParamList, T>;

export type CashBankScreenProps<T extends keyof CashBankStackParamList> =
  NativeStackScreenProps<CashBankStackParamList, T>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
