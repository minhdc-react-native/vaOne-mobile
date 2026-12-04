---
name: new-module
description: Dựng một phân hệ (tab trên side bar) của vaOne-mobile theo sơ đồ luồng nghiệp vụ của web — VD Bán hàng - phải thu, Hàng tồn kho, Tài sản - công cụ, Giá thành. Dùng khi người dùng yêu cầu "thiết kế / làm phân hệ ..." hoặc thay màn "đang xây dựng" của một tab bằng màn thật.
---

# Dựng phân hệ mới

Mẫu: `src/screens/modules/purchase/` và `src/screens/modules/sales/` — mỗi phân hệ chỉ gồm `<tên>Config.ts`, `<Tên>Screen.tsx` (1 dòng), `<Tên>Stack.tsx`, `index.ts`. Đọc chúng trước.

## 1. Đọc web
`features/<module>/<module>-config.ts`:
- `nodes` (vị trí x/y), `data.children`, `renderType`, `layoutCode`
- `categories`, `reports` (lọc từ `LIST_REPORT`)
- Nhãn: `flows.*`, `categories.general.*` trong `i18n/locales/{vi,en}/common.json`

## 2. Khai báo mã chứng từ
Mỗi mã chưa có trong `src/constants/documentTypes.ts` → làm theo skill `new-document`.

## 3. Cấu hình `<tên>Config.ts`
```ts
export const X_FLOW: FlowNode[] = [ ... ];          // từ src/components/module/flowTypes.ts
export const X_REPORTS = [...].map(...);            // titleKey: reports.titles.<mã web>
export const X_CATEGORIES = [...].map(...);         // titleKey: <tên>.categories.<id>, permission: PERMISSIONS.Categories[id]
export const X_HOME: ModuleHomeConfig = { flowTitleKey: '<tên>.flow.title', flow, reports, categories };
```
Quy tắc chuyển node web → FlowNode:
- Xếp theo **cột** trên web (x tăng dần), trong cột thì trên trước dưới sau → lưới 2 cột trên mobile.
- Node 1 mã → `{ kind: 'document', code }`.
- Node có `children` **khác mã nhau** → `{ kind: 'menu', codes: [...] }` (1 ô + submenu).
- `children` cùng mã khác layoutCode (VD PTT voucher01/voucher02) → chỉ 1 node `document`.
- Node không có `renderType: "voucher"` (xử lý, tính toán...) → `{ kind: 'tool' }` (chưa làm trên mobile).
Web có nhiều sơ đồ trong 1 trang (Tabs, VD Tài sản - công cụ) → dùng `tabs: [{ key, titleKey, flow, reports, categories }]` trong `ModuleHomeConfig` (mẫu: `modules/assets/assetsConfig.ts`).
Quyền danh mục: thêm key ABP vào `PERMISSIONS.Categories` (tra alias trong `permissionRules.ts` web).

## 4. Màn + stack
1. `<Tên>Screen.tsx`: `const X = () => <ModuleHomeScreen config={X_HOME} />` (`src/components/module/ModuleHomeScreen.tsx` — hero tháng/ĐVCS → FlowGrid → Báo cáo → Danh mục, tự lọc quyền, tự đếm chứng từ). Không sao chép giao diện.
2. `<Tên>Stack.tsx`: `createModuleStack('<Tên>Home', <Tên>Screen, 'menu.<route>')`; `index.ts` export default stack.
3. `src/navigation/types.ts`: `<Tên>StackParamList = { <Tên>Home: undefined } & SharedStackParamList`, đổi kiểu route trong `DrawerParamList` thành `NavigatorScreenParams<<Tên>StackParamList> | undefined`.
4. `src/constants/menu.ts`: `component: <Tên>Stack`, `headerShown: false`.
5. i18n: `<tên>.flow.title` + tên node menu/tool, `<tên>.categories.*` — vi + en.
6. Xóa `components/.gitkeep` và màn placeholder cũ của tab.

## 5. Kiểm tra
- `MODULE_PERMISSIONS` có đủ mã của phân hệ (để tab hiện đúng theo quyền).
- Báo cáo / danh mục chưa làm sẽ tự hiện "đang xây dựng" (không có trong `REPORT_ROUTES` / `CATEGORY_ROUTES`).
- Chạy skill `verify`; ghi tiến độ vào memory project-status nếu có.
