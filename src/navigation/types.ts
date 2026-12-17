import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { DrawerScreenProps } from '@react-navigation/drawer';
import type { FilterValues } from '@/screens/reports/engine/types';

/** Màn danh mục dùng chung — stack phân hệ nào cần thì gộp vào ParamList của nó */
export type CategoryStackParamList = {
  AccountList: undefined;
  AccountDetail: { id: string; code?: string };
  AccountEdit: { id: string };
  /** Danh mục dùng khung chung (chỉ xem + xóa), `category` = mã danh mục của web */
  CategoryList: { category: string };
  CategoryDetail: { category: string; id: string; title?: string };
};

/** Báo cáo dùng chung — gộp vào ParamList của stack phân hệ cần dùng */
export type ReportStackParamList = {
  /** Báo cáo chạy bằng khung chung, `id` = mã báo cáo web */
  Report: { id: string; filter?: FilterValues };
};

/** Chứng từ dùng chung (voucher + order), `code` là mã chứng từ của web */
export type DocumentStackParamList = {
  VoucherList: { code: string };
  VoucherDetail: { id: string; code: string };
  OrderList: { code: string };
  OrderDetail: { id: string; code: string };
  AssetVoucherList: { code: string };
  AssetVoucherDetail: { id: string; code: string };
  AssetList: { code: string };
  AssetDetail: { id: string; code: string };
};

/** Công cụ / nghiệp vụ xử lý dùng chung (tính giá, tính khấu hao...) */
export type ToolStackParamList = {
  InventoryCost: undefined;
  /** type 1 Tính khấu hao tài sản, 2 Tính phân bổ công cụ */
  DepreciationCalculate: { type: 1 | 2 };
  CashOutExchange: undefined;
};

/** Màn dùng chung mà mọi stack phân hệ đều gộp vào */
export type SharedStackParamList = DocumentStackParamList &
  CategoryStackParamList &
  ReportStackParamList &
  ToolStackParamList;

export type CashBankStackParamList = {
  CashBankHome: undefined;
} & SharedStackParamList;

export type PurchaseStackParamList = {
  PurchaseHome: undefined;
} & SharedStackParamList;

export type SalesStackParamList = {
  SalesHome: undefined;
} & SharedStackParamList;

export type InventoryStackParamList = {
  InventoryHome: undefined;
} & SharedStackParamList;

export type AssetsStackParamList = {
  AssetsHome: undefined;
} & SharedStackParamList;

export type InvoiceStackParamList = {
  InvoiceHome: undefined;
} & SharedStackParamList;

export type CostingStackParamList = {
  CostingHome: undefined;
} & SharedStackParamList;

export type PeriodEndStackParamList = {
  PeriodEndHome: undefined;
} & SharedStackParamList;

export type TaxStackParamList = {
  TaxHome: undefined;
} & SharedStackParamList;

export type ReportsStackParamList = {
  ReportsHome: undefined;
} & SharedStackParamList;

export type DrawerParamList = {
  Home: undefined;
  CashBank: NavigatorScreenParams<CashBankStackParamList> | undefined;
  Purchase: NavigatorScreenParams<PurchaseStackParamList> | undefined;
  Sales: NavigatorScreenParams<SalesStackParamList> | undefined;
  Invoice: NavigatorScreenParams<InvoiceStackParamList> | undefined;
  Inventory: NavigatorScreenParams<InventoryStackParamList> | undefined;
  Assets: NavigatorScreenParams<AssetsStackParamList> | undefined;
  Costing: NavigatorScreenParams<CostingStackParamList> | undefined;
  PeriodEnd: NavigatorScreenParams<PeriodEndStackParamList> | undefined;
  Tax: NavigatorScreenParams<TaxStackParamList> | undefined;
  Reports: NavigatorScreenParams<ReportsStackParamList> | undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  SelectCompany: undefined;
  Main: NavigatorScreenParams<DrawerParamList>;
  /** Cài đặt ứng dụng (khóa ứng dụng, đổi mật khẩu...) */
  Settings: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type MainDrawerScreenProps<T extends keyof DrawerParamList> =
  DrawerScreenProps<DrawerParamList, T>;

export type CategoryScreenProps<T extends keyof CategoryStackParamList> =
  NativeStackScreenProps<CategoryStackParamList, T>;

export type ReportScreenProps<T extends keyof ReportStackParamList> =
  NativeStackScreenProps<ReportStackParamList, T>;

export type ToolScreenProps<T extends keyof ToolStackParamList> =
  NativeStackScreenProps<ToolStackParamList, T>;

export type DocumentScreenProps<T extends keyof DocumentStackParamList> =
  NativeStackScreenProps<DocumentStackParamList, T>;

export type CashBankScreenProps<T extends keyof CashBankStackParamList> =
  NativeStackScreenProps<CashBankStackParamList, T>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
