# vaOne Mobile — hướng dẫn cho Claude

App React Native quản trị dữ liệu kế toán của VACOM. Giao tiếp với người dùng bằng **tiếng Việt**.

## Nền tảng

- React Native **0.88** CLI thuần (New Architecture, Hermes). **Không dùng Expo.**
- Node **22.23.2** (`.nvmrc`), quản lý gói **yarn 1.22**. Không dùng npm, không tạo `package-lock.json`.
- Trong shell không tương tác, nạp nvm trước khi chạy lệnh:
  `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use`
- Sau khi thêm hoặc gỡ native module: `cd ios && bundle exec pod install`.
- Podfile `post_install` ép mọi Pods dùng iOS ≥ `min_ios_version_supported` (Xcode 26+ không nhận 13.0). Giữ nguyên đoạn này.
- **Version:** nguồn duy nhất là `version.json` (`version` x.y.z + `buildNumber`). Đổi bằng `yarn version:build` / `version:bump patch|minor|major` / `version:set x.y.z`; sửa tay thì chạy `yarn version:sync`. Android đọc thẳng file khi build; iOS được script `scripts/version.js` ghi vào `project.pbxproj` (tự chạy trước `yarn ios`; build/archive bằng Xcode thì phải sync trước). JS dùng `src/config/appVersion.ts`. Không sửa trực tiếp MARKETING_VERSION / versionCode.
- App ID: `com.vacom.vaone.vn` (iOS + Android `applicationId`); `namespace` / package Kotlin vẫn `com.vaonemobile`.
- Backend: ABP / OpenIddict "VaOneApi" (`src/config/env.ts`). Nghiệp vụ, API và kiểu dữ liệu **sao từ web** `/Volumes/VACOM/Projects/Web/vaOnline2026/src` (`api/`, `features/`). Ghi nguồn web ở đầu file mobile tương ứng.

## Kiểm tra trước khi báo xong

`yarn -s verify` (script `scripts/verify.sh`: tsc, eslint, jest, Metro bundle iOS). Không tự build native.

## Skill của dự án (`.claude/skills/`)

- `verify` — chạy kiểm tra toàn bộ
- `port-from-web` — chuyển tính năng từ web vaOnline2026
- `new-document` — thêm mã chứng từ (voucher / order)
- `new-module` — dựng phân hệ theo sơ đồ luồng của web

## Quy ước code

- Import qua alias `@/` (→ `src/`).
- **Icon:** chỉ import từ `@/theme/icons`; thêm icon mới theo dạng `lucide-react-native/icons/<tên>`. ESLint chặn import cả gói (Metro không tree-shake, cả gói ~1,8 MB).
- **Định dạng số:** luôn dùng hook `useNumberFormat()` (`src/hooks/`): `money(value, currencyCode?)` cho tiền (tự chọn số lẻ hạch toán / ngoại tệ), `fmt(value, type)` cho `exchange` / `price` / `foreignPrice` / `quantity` / `ratio`. Theo tham số tenant (`GET /api/app/tenant-setting`, đồng bộ bởi `useParamSystemSync`, lưu ở `paramSystemStore`; mặc định `DEFAULT_PARAM_SYSTEM` trong `utils/numberFormat.ts`, giống web). Số 0 hiện theo `displayZero` (mặc định rỗng) — ô tổng / số dư nổi bật truyền `{ keepZero: true }`. Không tự dùng `Intl.NumberFormat` / `toLocaleString` cho số.
- **Ưu tiên tối thiểu thư viện:** dùng `fetch` (`services/api/client.ts`), `Intl` (`utils/format.ts`), `rules` của react-hook-form, `Animated` của RN. Mọi thư viện mới phải có lý do về hiệu năng hoặc dung lượng. Không thêm axios, zod, moment/dayjs, react-native-localize.
- **Bí mật (token...) không ghi ra AsyncStorage:** dùng Keychain/Keystore qua `services/secureStore.ts` (react-native-keychain). authStore dùng `secureAuthStorage` (`store/splitStorage.ts` tách trường `token` sang vault). Khóa ứng dụng: `securityStore` + `AppLockGate` (đặt ở `RootNavigator`, chặn mở/quay lại sau `lockTimeout`, che nội dung khi ra nền); cài đặt trong màn Cài đặt (`SecuritySettings`). Hộp thoại xác thực của hệ điều hành phải bọc `setAuthenticating(true/false)` để không bị tính là ra nền. Mở khóa bằng 1 trong 2 (`lockMethod`): sinh trắc học `BIOMETRY_CURRENT_SET` (không dự phòng mật mã máy) hoặc mã PIN app (`services/appPin.ts`, băm + đếm sai trong Keychain, hàm thuần `utils/pinUtils.ts`; sai 5 lần → xóa mã + đăng xuất). PIN giữ qua đăng xuất (lưu `pinOwner`): user khác đăng nhập hoặc mã đã bị xóa thì `pinSessionGuard` xóa mã, tắt khóa PIN. Chỉ khóa khi mở app đã đăng nhập sẵn / quay lại sau `lockTimeout`; vừa đăng nhập xong thì không hỏi. Không tắt khóa trước khi đăng xuất xong (lộ nội dung lúc chờ API). Cache react-query tự xóa khi đăng xuất / đổi user (`services/queryCacheReset.ts`, giống web). Đổi mật khẩu: popup `components/security/ChangePasswordDialog` (mở từ màn Cài đặt), xong thì đăng xuất như web.
- **Cài đặt ứng dụng:** route gốc `Settings` (`screens/settings/SettingsScreen.tsx`), mở bằng nút Cài đặt ở chân menu (cùng hàng nút Đăng xuất). Cấu hình mới: thêm `SectionHeader` + `Card` gồm các `SettingRow` (`components/settings/`).
- State: zustand + persist, luôn dùng selector (`useAuthStore(s => s.x)`), không destructure cả store.
- Dữ liệu server: react-query; query key bắt đầu bằng `[domain, orgUnitId, ...]`, chỉ chạy khi `enabled: !!orgId`.
- Danh sách dài: `FlatList`/`SectionList` (hoặc FlashList), không dùng `ScrollView` + `map`. Màn chi tiết có thể nhiều dòng (VD: order ~1000 dòng): cả màn là 1 `FlatList` — thông tin chung ở `ListHeaderComponent`, tổng tiền ở `ListFooterComponent`, dòng là component `memo` riêng; tìm trong dòng bằng `useDeferredValue` (mẫu: `OrderDetailScreen`).
- Chuỗi hiển thị: luôn đặt trong `src/i18n/locales/vi.json` và `en.json` (thêm đủ cả hai).
- Phân quyền: key ABP `VaOneApi.*` trong `src/permissions/rules.ts`, kiểm tra bằng `usePermissions().can`.

## Giao diện

- Màu thương hiệu `#E11C2A`, chỉ lấy từ `src/theme/colors.ts`. Chữ trên nền nhạt của màu chủ đạo dùng `primaryDark` (đủ tương phản AA). Lỗi dùng `danger` (đỏ đậm, khác màu thương hiệu).
- Thanh trạng thái: đặt `statusBarStyle` trong options của native-stack (`'light'` cho màn có header đỏ, `'dark'` cho nền sáng). Không dùng component `<StatusBar>` vì iOS đang để `UIViewControllerBasedStatusBarAppearance = true`.
- Modal chọn/lọc: dùng `BottomSheet` (`components/common`): nền mờ phủ toàn màn hình hiện dần, chỉ bảng trượt lên. Không dùng `<Modal animationType="slide">` vì nó trượt cả lớp nền mờ.
- Thao tác trên dòng danh sách (Xem / Sửa / Xóa): vuốt sang trái bằng `SwipeableRow` + `useSwipeActions` (`components/common`, dựa trên `ReanimatedSwipeable`), truyền `undefined` cho thao tác không có quyền; danh sách gắn `onScrollBeginDrag={closeOpenSwipeRow}`. Không dùng nhấn giữ + ActionSheet/Alert. Chạm vào dòng vẫn mở chi tiết.
- Hộp thoại thông báo / xác nhận: `appAlert` (`components/common/appAlert`), **không** dùng `Alert` của react-native (ESLint chặn). Cùng chữ ký `Alert.alert(title, message, buttons, { type })`; trạng thái `info | success | warning | error | confirm | danger` (không truyền → tự suy: có nút `destructive` → danger, nhiều nút → confirm); tắt nhanh `appAlert.success/error/warning/info(title, msg)`, `appAlert.confirm({...})` → `Promise<boolean>`. `onPress` chạy **sau khi** hộp thoại đóng hẳn (an toàn để `goBack` / `dispatch`). Gọi API trong hộp thoại: `onPressAsync` (nút xoay, giữ hộp thoại tới khi xong; thành công mới chạy `onPress`; lỗi thì `appAlert.error` bên trong rồi `throw`) — mẫu `useDocumentDelete`, `useToolSubmit`. Lỗi → `errorText(e, t('common.loadError'))`. Hiển thị bởi `AppAlertHost` gắn ở `App.tsx`.
- Công tắc bật/tắt: dùng `AppSwitch` (40×24, giống nhau iOS/Android), không dùng `Switch` native (iOS cố định 51×31).
- Lọc thời gian (chứng từ, báo cáo): dùng `TimeRangeSelect` + `utils/timeRange.ts` (mã kỳ giống web: `this_month`, `jan`…`dec`, `q1`…`q4`…). Danh sách chứng từ dùng `allowAll`; báo cáo thì không, và gửi mã kỳ lên server qua tham số `time`.
- `ListHeaderComponent` / `ListFooterComponent` / `ListEmptyComponent` không nhận `null` (lỗi TS2322) → dùng `undefined`.
- RN 0.88 đã bỏ `StyleSheet.absoluteFillObject`: dùng `StyleSheet.absoluteFill` (style prop) hoặc tự viết `position: 'absolute', top/right/bottom/left: 0`.
- Logo: `AppLogo` / `src/assets/images.ts` (logo chữ đỏ, chỉ đặt trên nền sáng).

## Cấu trúc phân hệ

- 11 phân hệ khai báo trong `src/constants/menu.ts`; mỗi phân hệ nằm trong `src/screens/modules/<tên>/`. Phân hệ chưa có nghiệp vụ (Hóa đơn, Giá thành, Cuối kỳ, Thuế) vẫn dùng `ModuleHomeScreen` với `flow: []` — màn tổng quan chỉ hiện báo cáo.
- Phân hệ dùng stack riêng tạo bằng `createModuleStack(homeRoute, HomeScreen, titleKey)` (`src/navigation/createModuleStack.tsx`): màn tổng quan + toàn bộ màn dùng chung (`SHARED_SCREENS`). ParamList phân hệ = `{ <Home>: undefined } & SharedStackParamList`; trong `menu.ts` đặt `headerShown: false`. Mẫu: `purchase/`, `sales/` — chỉ khai báo `ModuleHomeConfig` trong `<tên>Config.ts` (theo sơ đồ luồng của web), màn tổng quan dùng chung `ModuleHomeScreen` (`src/components/module/`). `cashBank/` còn màn viết riêng. Khối UI dùng chung (`Card`, `Chip`, `SectionHeader`, `LinkRow`, `FlowTile`) ở `src/components/common/blocks.tsx`.
- Màn tổng quan phân hệ: khai báo `<TÊN>_FLOW: FlowNode[]` theo sơ đồ luồng của web (xếp theo cột trái → phải) và render bằng `FlowGrid` (`src/components/module/`). Nút web có `children` gồm **các mã khác nhau** → `kind: 'menu'` (1 ô, chạm mở submenu `BottomSheet`); children cùng mã khác layout (VD: PTT voucher01/voucher02 ở Tiền mặt) → chỉ 1 ô `document`. Nghiệp vụ chưa làm → `kind: 'tool'`. Lọc quyền bằng `filterFlowNodes`.
- **Chứng từ dùng chung** `src/screens/documents/`: `voucher/` (API `/api/app/voucher`), `order/` (API `/api/app/order`), `assetVoucher/` (chứng từ tài sản/công cụ, API `/api/app/fixed-asset-voucher`, chi tiết theo nghiệp vụ DC/DG/GG/KK), `asset/` (sổ tài sản/công cụ — Ghi tăng GTT/GTC, API `/api/app/fixed-asset-tools` lọc `type`). Danh sách mới dùng khung `components/DocumentListView` + `useDocumentDelete` / `useDocumentMenu`, đăng ký qua `DOCUMENT_SCREENS`, chặn quyền bằng `withDocumentPermission` (VaOneApi.Vouchers.{code}.View — web dùng chung cho cả order). Mỗi mã chứng từ khai báo 1 lần trong `src/constants/documentTypes.ts` (kind voucher|order, icon, màu, hướng thu/chi) + tên ở i18n `documents.types.<MÃ>`; mở bằng `documentListRoute(code)` / `documentDetailRoute(code)`. Order: chi tiết chỉ hiện `details`, thuế chỉ ở khối tổng tiền. Số đếm ô nghiệp vụ: `useDocumentCounts`.
- **Danh mục và báo cáo là dùng chung, không đặt trong phân hệ:**
  - Danh mục chỉ xem + xóa: khai báo 1 mục trong `screens/categories/generic/categoryConfigs.ts` (`kind: 'tree'` → POST `/tree`, lọc tại máy; `'page'` → POST `/pages`, tìm server + tải thêm; trường dòng/chi tiết theo cột `<tên>Config.tsx` của web) + `categories.titles.<id>` i18n + quyền `PERMISSIONS.Categories` / `CategoryDelete`. Dùng chung route `CategoryList {category}` / `CategoryDetail`, service `services/categoryService.ts`, tiện ích cây `utils/categoryTree.ts`.
  - Danh mục cần màn riêng (VD Hệ thống tài khoản có sửa): `src/screens/categories/<tên>/`, route trong `CategoryStackParamList`, đăng ký `CATEGORY_SCREENS` (`withPermission`). Mở danh mục theo mã web bằng `openCategory(navigation, id)` (`CATEGORY_ROUTES` mã web → `{ name, params }`).
  - Báo cáo: khung chung `screens/reports/engine/` (màn `Report {id, filter}`). Mỗi báo cáo = 1 `ReportDef` trong `screens/reports/definitions/` (API `POST /api/app/report/<endpoint>` body `{type:'json', parameter}`, `filters`, `param`, `normalize`, bố cục dòng `row`, `drill`, `totals` hoặc `summarize` + `totalRow` cho thẻ tổng tự tính), đăng ký ở `definitions/index.ts`. 2 loại: `summary` (Tổng hợp — chạm dòng mở bảng chi tiết dòng + chọn báo cáo chi tiết qua `drill`) và `detail` (Chi tiết — chạm dòng mở chứng từ gốc theo `voucherCode` + `voucherOrderId`). Nhóm hiển thị ở `screens/reports/catalog.ts` (theo `REPORT_DETAILS` web). Mở báo cáo theo mã web: `reportRoute(id, filter)`. Mọi báo cáo (kể cả Sổ quỹ) đều chạy bằng khung chung, không làm màn riêng. Báo cáo ở màn tổng quan từng phân hệ khai báo 1 chỗ: `screens/reports/moduleReports.ts` (`moduleReports('<phân hệ>')`, có thể kèm `filter` mở sẵn, VD công nợ phải trả TK 331). i18n: `reports.titles.<mã web>`, nhãn số `reports.f.<key>`, bộ lọc `reports.filter.*`. Hàm thuần ở `engine/reportUtils.ts` (test `__tests__/reportUtils.test.ts`).
  - Stack phân hệ nào cần: gộp `CategoryStackParamList & ReportStackParamList` vào ParamList, render `[...CATEGORY_SCREENS, ...REPORT_SCREENS].map(s => <Stack.Screen key name component options={({route}) => s.options(t, route.params)} />)`, mở bằng `CATEGORY_ROUTES[id]` / `reportRoute(id)` (không có = "đang xây dựng").
  - Không import gì từ `screens/modules/*` trong danh mục/báo cáo. Mở chứng từ từ báo cáo: kiểm tra `routeNames.includes('VoucherDetail')` và `hasVoucherDetail(code)` (`src/constants/vouchers.ts`).
  - Logic xử lý dữ liệu tách ra file `*Utils.ts` thuần và có unit test trong `__tests__/`.
- **Công cụ / nghiệp vụ xử lý** (web: node `isForm`, VD Tính giá xuất kho): `src/screens/tools/<tên>/`, route trong `ToolStackParamList`, đăng ký `TOOL_SCREENS` (gắn quyền bằng `withPermission`), node `{ kind: 'tool', route }` trong FLOW. Dùng khung `tools/components/ToolFormLayout` + `useToolSubmit` (hỏi xác nhận → gửi → báo `tools.taskWaiting` → `goBack()`). Node cần tham số: `routeParams`. Lỗi nghiệp vụ có dữ liệu kèm (VD `CashOut:NegativeBalance`) → tham số `handleError` của `useToolSubmit`, đọc `ApiError.data.error.{code,data}`. Ô chọn dùng `tools/components/PickerField`. Mẫu: `tools/inventoryCost`, `tools/depreciation` (1 màn cho type 1/2), `tools/cashOutExchange`. Màn `cashBank` viết riêng: nút công cụ mở bằng `ToolItem.route`.
- Chọn danh mục (kho, hàng hóa...): `SearchSelectSheet` (`components/common`) — tìm trên server + tải thêm, chọn 1 / nhiều; nguồn trong `services/lookupService.ts`.
- Form sửa: react-hook-form `rules` với message là key i18n; hỏi lại khi rời màn chưa lưu bằng `usePreventRemove(isDirty && !saved, …)` + `headerBackButtonMenuEnabled: false` trên screen. **Không** dùng listener `beforeRemove` + `preventDefault` (native-stack đóng màn native trước, gây lỗi "removed natively but didn't get removed JS state"). Sau khi lưu: `setSaved(true)` rồi `goBack()` trong effect. Nút Lưu cố định ở đáy.
