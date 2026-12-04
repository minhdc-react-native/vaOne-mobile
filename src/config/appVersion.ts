import versionInfo from '../../version.json';

/**
 * Version của app — nguồn duy nhất là version.json ở thư mục gốc
 * (cùng file iOS / Android dùng khi build). Đổi bằng `yarn version:*`.
 */
export const APP_VERSION = versionInfo.version;
export const APP_BUILD_NUMBER = versionInfo.buildNumber;
/** VD: "1.0.0 (1)" */
export const APP_VERSION_LABEL = `${APP_VERSION} (${APP_BUILD_NUMBER})`;
