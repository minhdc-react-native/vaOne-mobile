# vaOne Mobile — Quản trị dữ liệu kế toán

React Native 0.88 (CLI, TypeScript, New Architecture).

## Chạy dự án

```bash
nvm use              # Node 22.23.2 (theo .nvmrc)
yarn install
cd ios && bundle exec pod install && cd ..
yarn start           # Metro
yarn ios             # hoặc: yarn android
```

> Quản lý gói: **yarn 1.22** (không dùng npm, không commit package-lock.json).
> Node >= 22.11 (theo `engines` của RN 0.88), cố định trong `.nvmrc`.

## Luồng màn hình

`Splash (4 bước khởi động)` → `Login (VI/EN)` → `Chọn công ty` → `Chọn đơn vị cơ sở` → `Main (Drawer 11 phân hệ)`

Chuẩn đăng nhập giống web `Web/vaOnline2026` (ABP + OpenIddict):

1. Nhập **Mã số thuế / Tên truy cập (hoặc email) / Mật khẩu** (mật khẩu ≥ 5 ký tự, có chữ thường, chữ hoa, ký tự đặc biệt).
2. `GET /api/abp/multi-tenancy/tenants/by-name/{MST}` → `tenantId`.
3. `POST /connect/token` (`grant_type=password`, header `__tenant`) → access + refresh token.
4. `GET /api/account/my-profile` → thông tin user.
5. `GET /api/app/org-unit/my-list` → nhóm theo MST thành danh sách công ty. Công ty chỉ có 1 ĐVCS thì chọn luôn.
6. Chọn ĐVCS → lấy ngoại tệ hạch toán `GET /api/app/currency/by-code` → vào Main.

- Mọi request (`src/services/api/client.ts`) tự gắn `Authorization`, `__tenant`, `__orgId`, `Accept-Language`, `X-Requested-With`.
- Token được làm mới trước khi hết hạn 120s và khi gặp 401; refresh bị từ chối → đăng xuất về Login.
- Side bar: **Đổi đơn vị làm việc** (về màn Chọn công ty) và **Đăng xuất** (gọi `/api/account/logout`, xoá phiên).
- Cấu hình server/client OpenIddict: `src/config/env.ts`.

## Cấu trúc thư mục

```
src/
├── App.tsx                     # Providers: GestureHandler, SafeArea, ReactQuery, Navigation
├── assets/images/
├── components/
│   ├── common/                 # AppButton, AppTextInput, EmptyState, LanguageSwitcher, ScreenContainer
│   └── ModulePlaceholder.tsx   # Màn hình trống tạm cho phân hệ
├── config/env.ts               # URL API, timeout, mock auth
├── constants/
│   ├── menu.ts                 # ★ Khai báo 11 phân hệ (route, tên i18n, icon, màn hình)
│   └── storageKeys.ts
├── hooks/
├── i18n/                       # i18next + locales/vi.json, en.json
├── navigation/
│   ├── RootNavigator.tsx       # Splash / Login / Main
│   ├── MainDrawerNavigator.tsx # Side bar ẩn bên trái
│   ├── CustomDrawerContent.tsx # Thông tin user, menu, đổi ngôn ngữ, đăng xuất
│   ├── routes.ts, types.ts
├── screens/
│   ├── splash/SplashScreen.tsx # Mảng STEPS: thêm/bớt bước khởi động tại đây
│   ├── auth/                   # Login, SelectCompany, SelectOrgUnit (react-hook-form)
│   └── modules/                # Mỗi phân hệ 1 thư mục (Screen + components/)
│       ├── home/  cashBank/  purchase/  sales/  invoice/  inventory/
│       └── assets/  costing/  periodEnd/  tax/  reports/
├── services/                   # fetch client (token, refresh, 401), authService, orgUnitService, queryClient
├── store/                      # zustand + persist (AsyncStorage): authStore, settingsStore
├── theme/                      # colors, spacing, typography
├── types/
└── utils/
```

| Tab | Route | Thư mục |
|---|---|---|
| Trang chủ | Home | modules/home |
| Tiền mặt - tiền gửi | CashBank | modules/cashBank |
| Mua hàng - phải trả | Purchase | modules/purchase |
| Bán hàng - phải thu | Sales | modules/sales |
| Quản lý hóa đơn | Invoice | modules/invoice |
| Hàng tồn kho | Inventory | modules/inventory |
| Tài sản - công cụ | Assets | modules/assets |
| Giá thành | Costing | modules/costing |
| Công tác cuối kỳ | PeriodEnd | modules/periodEnd |
| Thuế | Tax | modules/tax |
| Báo cáo | Reports | modules/reports |

## Phân quyền (`src/permissions/`)

Giống web (`core/permissions`): quyền lấy từ `auth.grantedPolicies` của `GET /api/abp/application-configuration` (gửi kèm `__tenant`, `__orgId`), lưu trong `authStore` và tải lại khi đổi ĐVCS, khi app quay lại foreground (dữ liệu cũ hơn 5 phút).

- `rules.ts` — key quyền backend (`VaOneApi.Vouchers.{PTT}.{View|Create|Update|Delete|Post}`…), `MODULE_PERMISSIONS` (phân hệ hiện khi có **ít nhất 1** quyền trong danh sách), `hasPermission` (mảng = cần **tất cả**). Khớp chính xác key, không suy từ nhóm cha.
- `usePermissions()` — `can`, `canAny`, `canModule` trong component; `usePermissionSync()` gọi 1 lần ở `MainDrawerNavigator`.
- Side bar và danh sách màn của drawer chỉ gồm phân hệ được phép. Phân hệ chưa có quyền backend (Trang chủ, Hóa đơn, Cuối kỳ, Thuế, Báo cáo) luôn hiện — giống web.
- Thêm phân hệ/nghiệp vụ mới: khai báo quyền trong `MODULE_PERMISSIONS` và config của phân hệ (`permission`), cập nhật `__tests__/permissions.test.ts`.

## Phân hệ Tiền mặt - tiền gửi (`modules/cashBank`)

Bám `features/cash-bank/cash-bank-config.ts` của web. Stack riêng: `CashBankHome` → `VoucherList` → `VoucherDetail`.

- **Tổng quan**: ô Phiếu thu (PTT), Phiếu chi (PCT), Báo có (GBC), Báo nợ (GBN) kèm số chứng từ tháng này; Kiểm kê quỹ, Đối chiếu ngân hàng, Tính tỷ giá xuất quỹ; 8 báo cáo; 6 danh mục.
- **Danh sách**: `POST /api/app/voucher/pages` (lọc `voucherCode`, kỳ, trạng thái, tìm nhanh), cuộn tải thêm 20 dòng/lần.
- **Chi tiết**: `GET /api/app/voucher/{id}` (thông tin chung + hạch toán Nợ/Có).
- **Xóa**: `DELETE /api/app/voucher/{id}` — nút ở màn chi tiết hoặc nhấn giữ dòng trong danh sách; chỉ hiện khi có quyền `VaOneApi.Vouchers.{code}.Delete`. Server vẫn kiểm tra lại (quyền, khóa sổ) và lỗi được hiện nguyên văn.
- Ô nghiệp vụ, công cụ, danh mục ẩn theo quyền; màn danh sách/chi tiết có lớp chặn khi không có quyền xem.
- Cấu hình loại chứng từ, màu, báo cáo, danh mục: `cashBankConfig.ts`.

## Bổ sung nghiệp vụ cho một phân hệ

1. Thay `ModulePlaceholder` trong `src/screens/modules/<phân hệ>/<X>Screen.tsx` bằng UI thật.
2. Đặt component con trong `modules/<phân hệ>/components/`.
3. Gọi API qua `services/` + `@tanstack/react-query` (`useQuery`/`useMutation`).
4. Nếu phân hệ cần nhiều màn (danh sách → chi tiết), tạo native-stack riêng cho phân hệ đó và đăng ký stack vào `constants/menu.ts` thay cho màn hình đơn.

## Thư viện chính (tối giản)

| Mục đích | Thư viện | Ghi chú |
|---|---|---|
| Điều hướng | @react-navigation/native, native-stack, drawer, react-native-screens | Màn hình native, `freezeOnBlur` cho tab ẩn |
| Animation / cử chỉ | react-native-reanimated 4 + worklets, gesture-handler | Bắt buộc cho drawer; chạy trên UI thread |
| Đa ngôn ngữ | i18next, react-i18next | Ngôn ngữ máy lấy qua `Intl` (Hermes) |
| State / lưu trữ | zustand, @react-native-async-storage/async-storage | |
| API | `fetch` có sẵn (`src/services/api/client.ts`), @tanstack/react-query | Không dùng axios |
| Form | react-hook-form (validate bằng `rules`) | Không dùng zod |
| Icon | lucide-react-native + react-native-svg | **Chỉ import qua `@/theme/icons`** (ESLint chặn import cả gói) |

### Quy tắc hiệu năng
- Thêm icon: khai báo trong `src/theme/icons.ts` theo dạng `lucide-react-native/icons/<tên>`.
- Danh sách dài (chứng từ, hóa đơn...): dùng `FlatList` tối ưu hoặc `@shopify/flash-list`, không dùng `ScrollView` + `map`.
- Lấy state zustand bằng selector: `useAuthStore(s => s.user)`, không destructure cả store.
- Android release đã bật R8 (`minifyEnabled` + `shrinkResources`).


Lệnh nâng version

yarn version:show            # vaOne 1.0.0 (build 1)
yarn version:build           # chỉ tăng build: 1.0.0 (2), dùng khi đẩy lại cùng version
yarn version:bump patch      # 1.0.1 + tăng build   (sửa lỗi)
yarn version:bump minor      # 1.1.0 + tăng build   (thêm tính năng)
yarn version:bump major      # 2.0.0 + tăng build
yarn version:set 1.5.0       # đặt version cụ thể + tăng build
yarn version:sync            # dùng sau khi sửa version.json bằng tay