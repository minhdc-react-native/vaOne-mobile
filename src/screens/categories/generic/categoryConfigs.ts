import { PERMISSIONS } from '@/permissions/rules';
import type { CategoryConfig, CategoryField } from '@/types/category';
import type { FilterCondition } from '@/types/voucher';

/**
 * Cấu hình các danh mục dùng khung chung (chỉ xem + xóa), bám theo web:
 *   vaOnline2026/src/features/categories/<tên>/<tên>Config.tsx  (cột hiển thị)
 *   vaOnline2026/src/api/services/categories/<tên>.service.ts  (API tree | pages)
 *
 * Thêm danh mục: khai báo 1 mục ở đây + tên `categories.titles.<id>` trong i18n
 * + quyền ở `PERMISSIONS.Categories` / `PERMISSIONS.CategoryDelete`.
 * Nhãn trường mặc định `categories.fields.<key>`.
 */

const perm = (id: string) => ({
  view: PERMISSIONS.Categories[id],
  delete: PERMISSIONS.CategoryDelete[id],
});

/** web: partnerPage getFilterConditionByPartnerType (1 = khách hàng, 2 = nhà cung cấp) */
const partnerType = (
  columnName: 'isCustomer' | 'isSupplier',
): FilterCondition => ({
  id: 'isPartnerTypeId',
  columnName,
  columnType: 'bool',
  operator: '=',
  value: true,
  hidden: true,
});

const PARTNER_FIELDS: CategoryField[] = [
  { key: 'identityNo', label: 'categories.fields.taxCode' },
  { key: 'address' },
  { key: 'phone' },
  { key: 'email' },
  { key: 'contactName' },
  { key: 'legalRep' },
];

const CONFIGS: CategoryConfig[] = [
  // ---- Tiền mặt - tiền gửi
  {
    id: 'bank',
    kind: 'page',
    endpoint: 'bank',
    images: 'logoUrl',
    imageFit: 'contain',
    permission: perm('bank'),
    row: {},
    fields: [
      { key: 'code', label: 'categories.fields.bankShortName' },
      { key: 'name', label: 'categories.fields.bankFullName' },
      { key: 'swiftCode' },
      { key: 'binCode' },
    ],
  },
  {
    id: 'bankAccount',
    kind: 'page',
    endpoint: 'bank-account',
    permission: perm('bankAccount'),
    sortBy: 'accountNumber',
    row: {
      title: 'accountNumber',
      subtitle: 'accountHolder',
      tags: [
        { key: 'bankCode' },
        {
          key: 'isDefault',
          label: 'categories.fields.isDefaultAccount',
          format: 'bool',
        },
      ],
    },
    fields: [
      { key: 'bankCode' },
      { key: 'bankName' },
      { key: 'description' },
      {
        key: 'isDefault',
        label: 'categories.fields.isDefaultAccount',
        format: 'bool',
      },
    ],
  },
  {
    id: 'currency',
    kind: 'page',
    endpoint: 'currency',
    permission: perm('currency'),
    row: {
      tags: [
        { key: 'exchangeRate', format: 'exchange', showLabel: true },
        { key: 'isBase', format: 'bool' },
      ],
    },
    fields: [
      { key: 'method', format: { enum: 'categories.enums.currencyMethod' } },
      { key: 'exchangeRate', format: 'exchange' },
      { key: 'isBase', format: 'bool' },
    ],
  },
  {
    id: 'cashFlowItem',
    kind: 'tree',
    endpoint: 'cash-flow-item',
    permission: perm('cashFlowItem'),
    row: {
      tags: [
        {
          key: 'isDefault',
          label: 'categories.fields.isSystem',
          format: 'bool',
        },
      ],
    },
    fields: [
      { key: 'description' },
      { key: 'isRecurring', format: 'bool' },
      { key: 'isDefault', label: 'categories.fields.isSystem', format: 'bool' },
    ],
  },
  {
    id: 'defaultAccount',
    kind: 'page',
    endpoint: 'default-account',
    permission: perm('defaultAccount'),
    row: { tags: [{ key: 'voucherTypeCode', showLabel: true }] },
    fields: [{ key: 'voucherTypeCode' }],
  },
  // ---- Mua hàng / Bán hàng: đối tượng (web dùng chung API partner, lọc theo loại)
  {
    id: 'partner1',
    kind: 'page',
    endpoint: 'partner',
    permission: perm('partner1'),
    filters: [partnerType('isCustomer')],
    row: {
      tags: [
        {
          key: 'identityNo',
          label: 'categories.fields.taxCode',
          showLabel: true,
        },
      ],
    },
    fields: PARTNER_FIELDS,
  },
  {
    id: 'partner2',
    kind: 'page',
    endpoint: 'partner',
    permission: perm('partner2'),
    filters: [partnerType('isSupplier')],
    row: {
      tags: [
        {
          key: 'identityNo',
          label: 'categories.fields.taxCode',
          showLabel: true,
        },
      ],
    },
    fields: PARTNER_FIELDS,
  },
  // ---- Hàng hóa, kho
  {
    id: 'product',
    kind: 'page',
    endpoint: 'product',
    images: 'imageFiles',
    permission: perm('product'),
    row: {
      tags: [
        { key: 'type', format: { enum: 'categories.enums.productType' } },
        { key: 'unitCode', showLabel: true },
      ],
    },
    fields: [
      {
        key: 'type',
        label: 'categories.fields.productType',
        format: { enum: 'categories.enums.productType' },
      },
      { key: 'productGroupCode' },
      { key: 'unitCode' },
      { key: 'purchasePrice', format: 'price' },
      { key: 'salePrice', format: 'price' },
      { key: 'minStock', format: 'quantity' },
      { key: 'maxStock', format: 'quantity' },
      { key: 'isLotTracking', format: 'bool' },
      { key: 'isOrigin', format: 'bool' },
      { key: 'invAccountCode' },
      { key: 'cogsAccountCode' },
      { key: 'revenueAccountCode' },
      { key: 'discountAccountCode' },
      { key: 'rebateAccountCode' },
      { key: 'returnAccountCode' },
      { key: 'importTaxPercent', format: 'ratio' },
      { key: 'exportTaxPercent', format: 'ratio' },
      { key: 'mfgCode' },
    ],
  },
  {
    id: 'productGroup',
    kind: 'tree',
    endpoint: 'product-group',
    permission: perm('productGroup'),
    row: {},
    fields: [],
  },
  {
    id: 'unitOfMeasure',
    kind: 'page',
    endpoint: 'unit-of-measure',
    permission: perm('unitOfMeasure'),
    // Web: đơn vị tính chỉ có mã + ghi chú
    row: { subtitle: 'note' },
    fields: [
      { key: 'code', label: 'categories.fields.unitCode' },
      { key: 'note' },
    ],
    hiddenTextAction: true
  },
  {
    id: 'warehouse',
    kind: 'page',
    endpoint: 'warehouse',
    permission: perm('warehouse'),
    row: {
      tags: [
        {
          key: 'defaultAccountCode',
          label: 'categories.fields.warehouseAccount',
          showLabel: true,
        },
      ],
    },
    fields: [
      {
        key: 'defaultAccountCode',
        label: 'categories.fields.warehouseAccount',
      },
      { key: 'address' },
    ],
  },
  {
    id: 'lotBatch',
    kind: 'page',
    endpoint: 'lot-batch',
    permission: perm('lotBatch'),
    row: {
      tags: [
        { key: 'productCode' },
        { key: 'expiryDate', format: 'date', showLabel: true },
      ],
    },
    fields: [
      { key: 'productCode' },
      { key: 'productName' },
      { key: 'manufactureDate', format: 'date' },
      { key: 'expiryDate', format: 'date' },
      { key: 'note' },
    ],
  },
  {
    id: 'origin',
    kind: 'page',
    endpoint: 'origin',
    permission: perm('origin'),
    row: {},
    fields: [{ key: 'note' }],
  },
  {
    id: 'expense',
    kind: 'tree',
    endpoint: 'expense',
    permission: perm('expense'),
    row: {},
    fields: [],
  },
  // ---- Tài sản - công cụ
  {
    id: 'department',
    kind: 'tree',
    endpoint: 'department',
    permission: perm('department'),
    row: {},
    fields: [{ key: 'note' }],
  },
  {
    id: 'fixedAssetGroup',
    kind: 'tree',
    endpoint: 'fixed-asset-group',
    permission: perm('fixedAssetGroup'),
    row: {
      tags: [
        { key: 'type', format: { enum: 'categories.enums.assetGroupType' } },
        {
          key: 'isDefault',
          label: 'categories.fields.isSystem',
          format: 'bool',
        },
      ],
    },
    fields: [
      {
        key: 'type',
        label: 'categories.fields.classification',
        format: { enum: 'categories.enums.assetGroupType' },
      },
      { key: 'originalCostAccountCode' },
      { key: 'depreciationAccountCode' },
      { key: 'description' },
      { key: 'isDefault', label: 'categories.fields.isSystem', format: 'bool' },
    ],
  },
];

export const CATEGORY_CONFIGS: Record<string, CategoryConfig> =
  Object.fromEntries(CONFIGS.map(c => [c.id, c]));

export const getCategoryConfig = (id: string): CategoryConfig | undefined =>
  CATEGORY_CONFIGS[id];

/** Trường dùng làm dòng chính / dòng phụ */
export const titleKeyOf = (c: CategoryConfig) => c.row.title ?? 'code';
export const subtitleKeyOf = (c: CategoryConfig) => c.row.subtitle ?? 'name';

/** Thông tin hệ thống chung mọi danh mục (web: getBaseColumnConfig) */
export const AUDIT_FIELDS: CategoryField[] = [
  { key: 'userNewCode' },
  { key: 'dateNew', format: 'date' },
  { key: 'userEditCode' },
  { key: 'dateEdit', format: 'date' },
];
