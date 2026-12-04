#!/usr/bin/env node
/**
 * Quản lý version tập trung — nguồn duy nhất: version.json
 *   version     -> iOS MARKETING_VERSION, Android versionName, package.json, màn hình app
 *   buildNumber -> iOS CURRENT_PROJECT_VERSION, Android versionCode (phải tăng mỗi lần đẩy lên store)
 *
 * Lệnh:
 *   yarn version:sync               ghi version.json vào iOS + package.json (sau khi sửa tay)
 *   yarn version:build              tăng buildNumber (+1)
 *   yarn version:bump patch|minor|major   tăng version + buildNumber
 *   yarn version:set 1.2.0          đặt version cụ thể + tăng buildNumber
 *   yarn version:show               xem version hiện tại
 * Android không cần sync: android/app/build.gradle đọc thẳng version.json khi build.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const files = {
  version: path.join(root, 'version.json'),
  pbxproj: path.join(root, 'ios/VaOneMobile.xcodeproj/project.pbxproj'),
  pkg: path.join(root, 'package.json'),
};

const SEMVER = /^\d+\.\d+\.\d+$/;

const fail = msg => {
  console.error(`✖ ${msg}`);
  process.exit(1);
};

const read = () => {
  const v = JSON.parse(fs.readFileSync(files.version, 'utf8'));
  if (!SEMVER.test(String(v.version))) {
    fail(`version.json: "version" phải dạng x.y.z (đang là "${v.version}")`);
  }
  if (!Number.isInteger(v.buildNumber) || v.buildNumber < 1) {
    fail(`version.json: "buildNumber" phải là số nguyên >= 1 (đang là ${v.buildNumber})`);
  }
  return v;
};

const write = v =>
  fs.writeFileSync(files.version, `${JSON.stringify(v, null, 2)}\n`);

const sync = v => {
  // iOS: thay cả cấu hình Debug + Release
  let pbx = fs.readFileSync(files.pbxproj, 'utf8');
  const before = pbx;
  pbx = pbx
    .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${v.version};`)
    .replace(
      /CURRENT_PROJECT_VERSION = [^;]+;/g,
      `CURRENT_PROJECT_VERSION = ${v.buildNumber};`,
    );
  if (!/MARKETING_VERSION = /.test(pbx)) {
    fail('Không tìm thấy MARKETING_VERSION trong project.pbxproj');
  }
  if (pbx !== before) {
    fs.writeFileSync(files.pbxproj, pbx);
  }

  const pkg = JSON.parse(fs.readFileSync(files.pkg, 'utf8'));
  if (pkg.version !== v.version) {
    pkg.version = v.version;
    fs.writeFileSync(files.pkg, `${JSON.stringify(pkg, null, 2)}\n`);
  }
  console.log(`✔ vaOne ${v.version} (build ${v.buildNumber}) — đã đồng bộ iOS + package.json`);
};

const bump = (version, part) => {
  const [major, minor, patch] = version.split('.').map(Number);
  switch (part) {
    case 'major':
      return `${major + 1}.0.0`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'patch':
      return `${major}.${minor}.${patch + 1}`;
    default:
      return fail('Dùng: yarn version:bump patch|minor|major');
  }
};

const [cmd, arg] = process.argv.slice(2);
const v = read();

switch (cmd) {
  case 'show':
    console.log(`vaOne ${v.version} (build ${v.buildNumber})`);
    break;
  case 'sync':
    sync(v);
    break;
  case 'build':
    v.buildNumber += 1;
    write(v);
    sync(v);
    break;
  case 'bump':
    v.version = bump(v.version, arg);
    v.buildNumber += 1;
    write(v);
    sync(v);
    break;
  case 'set':
    if (!SEMVER.test(String(arg))) {
      fail('Dùng: yarn version:set x.y.z (VD: 1.2.0)');
    }
    v.version = arg;
    v.buildNumber += 1;
    write(v);
    sync(v);
    break;
  default:
    fail('Lệnh: show | sync | build | bump <patch|minor|major> | set <x.y.z>');
}
