import type React from 'react';
import {
  CalendarCheck,
  Calculator,
  ChartColumn,
  FileText,
  HandCoins,
  House,
  Landmark,
  IconType,
  Package,
  ShoppingCart,
  Wallet,
  Wrench,
} from '@/theme/icons';
import type { DrawerParamList } from '@/navigation/types';
import HomeScreen from '@/screens/modules/home';
import CashBankScreen from '@/screens/modules/cashBank';
import PurchaseStack from '@/screens/modules/purchase';
import SalesStack from '@/screens/modules/sales';
import InvoiceScreen from '@/screens/modules/invoice';
import InventoryStack from '@/screens/modules/inventory';
import AssetsStack from '@/screens/modules/assets';
import CostingScreen from '@/screens/modules/costing';
import PeriodEndScreen from '@/screens/modules/periodEnd';
import TaxScreen from '@/screens/modules/tax';
import ReportsScreen from '@/screens/modules/reports';

export interface MenuItem {
  route: keyof DrawerParamList;
  /** key i18n trong locales/*.json */
  titleKey: string;
  icon: IconType;
  component: React.ComponentType<any>;
  /** false khi phân hệ có stack riêng tự vẽ header */
  headerShown?: boolean;
}

/** Danh sách 11 phân hệ hiển thị trên side bar (thứ tự = thứ tự menu) */
export const MENU_ITEMS: MenuItem[] = [
  { route: 'Home', titleKey: 'menu.home', icon: House, component: HomeScreen },
  {
    route: 'CashBank',
    titleKey: 'menu.cashBank',
    icon: Wallet,
    component: CashBankScreen,
    headerShown: false,
  },
  {
    route: 'Purchase',
    titleKey: 'menu.purchase',
    icon: ShoppingCart,
    component: PurchaseStack,
    headerShown: false,
  },
  {
    route: 'Sales',
    titleKey: 'menu.sales',
    icon: HandCoins,
    component: SalesStack,
    headerShown: false,
  },
  {
    route: 'Invoice',
    titleKey: 'menu.invoice',
    icon: FileText,
    component: InvoiceScreen,
  },
  {
    route: 'Inventory',
    titleKey: 'menu.inventory',
    icon: Package,
    component: InventoryStack,
    headerShown: false,
  },
  {
    route: 'Assets',
    titleKey: 'menu.assets',
    icon: Wrench,
    component: AssetsStack,
    headerShown: false,
  },
  {
    route: 'Costing',
    titleKey: 'menu.costing',
    icon: Calculator,
    component: CostingScreen,
  },
  {
    route: 'PeriodEnd',
    titleKey: 'menu.periodEnd',
    icon: CalendarCheck,
    component: PeriodEndScreen,
  },
  { route: 'Tax', titleKey: 'menu.tax', icon: Landmark, component: TaxScreen },
  {
    route: 'Reports',
    titleKey: 'menu.reports',
    icon: ChartColumn,
    component: ReportsScreen,
  },
];
