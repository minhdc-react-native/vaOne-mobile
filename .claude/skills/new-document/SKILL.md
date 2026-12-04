---
name: new-document
description: Thêm một mã chứng từ (voucher hoặc order) vào vaOne-mobile để xem danh sách / chi tiết / xóa được, VD PBH, PXK, HDB. Dùng khi người dùng yêu cầu hiển thị một loại chứng từ chưa có, hoặc khi dựng phân hệ mới cần các mã chứng từ của nó.
---

# Thêm mã chứng từ

Màn danh sách / chi tiết đã dùng chung (`src/screens/documents/voucher|order`), nên thêm mã chủ yếu là **khai báo**.

## 1. Xác định loại bên web
Trong `features/<module>/<module>-config.ts` của web, node có `layoutCode`:
- `voucher01` / `voucher02` → `kind: 'voucher'` (API `/api/app/voucher`)
- `order01` hoặc không có layoutCode nhưng là chứng từ hàng hóa → `kind: 'order'` (API `/api/app/order`)
- Mã thuộc `VOUCHER_ASSET_TOOLS` của web (DCT, DGT, GGT, KKT, DCC...) → `kind: 'assetVoucher'` + `assetType` 1/2
- Node `renderType: "category"` có `progs.voucherCode` GTT/GTC (sổ tài sản) → `kind: 'asset'` + `assetType`
- Cách web chọn màn: `app/pages/RenderVoucher.tsx` (voucherType.type 1 = voucher, 2 = order)
Nếu không chắc, xem `features/order/config/voucherCode/` hoặc `features/voucher/config/voucherCode/` của web.

## 2. Khai báo
1. `src/constants/documentTypes.ts` → thêm `MÃ: def('MÃ', kind, Icon, colors.x, colors.xLight, {...})`.
   - Voucher thu/chi tiền: thêm `direction: 'in' | 'out'` và `contactKey` (`documents.voucher.payer` / `receiver`).
   - Màu: theo nhóm nghiệp vụ (xem các mã cùng phân hệ để đồng bộ).
2. Icon: nếu chưa có trong `src/theme/icons.ts`, kiểm tra file tồn tại
   `ls node_modules/lucide-react-native/dist/esm/icons/<tên>.mjs` rồi thêm dòng export.
3. Tên: `documents.types.<MÃ>` trong `src/i18n/locales/vi.json` + `en.json` — lấy từ `flows.*` trong `common.json` của web.
4. Quyền: dùng chung `VaOneApi.Vouchers.<MÃ>.View/Delete` (`documentViewPermission`). Mã **không** có trong `VOUCHER_PERMISSION_CODES` của web (`core/permissions/permissionRules.ts`) thì web luôn cho xem → thêm vào `NO_BACKEND_PERMISSION` trong `documentTypes.ts` (hiện: CLT, PTS, PCC). Nếu mã thuộc phân hệ, kiểm tra đã có trong `MODULE_PERMISSIONS` (`src/permissions/rules.ts`).

## 3. Đưa lên giao diện
Thêm vào `<TÊN>_FLOW` của phân hệ (xem skill `new-module`): node `document`, hoặc thêm vào `codes` của node `menu`.

## 4. Kiểm tra
- Order: màn chi tiết chỉ hiện `details`, thuế chỉ ở khối tổng tiền; danh sách có dòng tách Tiền hàng / Chiết khấu / Tiền thuế.
- Nếu trường riêng của mã chưa có trong `src/types/order.ts` / `voucher.ts` mà cần hiển thị → thêm trường (lấy tên từ `api/types/order.types.ts` web).
- Chạy skill `verify`.
