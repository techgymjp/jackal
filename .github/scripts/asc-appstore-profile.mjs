// GitHub Actions(macOS)用: 登録済みの配布用証明書で署名するための App Store 用プロファイルを
// App Store Connect API で作り、Xcode プロジェクトを手動署名に切り替える。
// (自動署名 -allowProvisioningUpdates は、まっさらな Mac で実行のたびに開発用証明書を作り、
//  上限に達すると「maximum number of certificates」で失敗するため使わない)
//
// 使い方: node .github/scripts/asc-appstore-profile.mjs <証明書の PEM ファイル>
// 環境変数: ASC_KEY_ID / ASC_ISSUER_ID / ASC_KEY_PATH(.p8)/ GITHUB_ENV
// 結果: PROFILE_NAME / SIGN_SHA1 を GITHUB_ENV に書き、ios/App/App.xcodeproj/project.pbxproj を書き換える
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH, GITHUB_ENV } = process.env;
const certFile = process.argv[2];
const PBXPROJ = 'ios/App/App.xcodeproj/project.pbxproj';
const BUNDLE_ID = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8')).appId;
const PROFILE_NAME = `${BUNDLE_ID} App Store (GitHub Actions)`;

function fail(msg) {
  console.log(`::error::${msg}`);
  process.exit(1);
}

// App Store Connect API の認証トークン(ES256 の JWT)
function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const data = `${b64({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' })}.${b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 1200, aud: 'appstoreconnect-v1' })}`;
  const sig = crypto.sign('sha256', Buffer.from(data), { key: fs.readFileSync(ASC_KEY_PATH), dsaEncoding: 'ieee-p1363' });
  return `${data}.${sig.toString('base64url')}`;
}
const auth = token();

async function api(method, url, body) {
  const res = await fetch(`https://api.appstoreconnect.apple.com${url}`, {
    method,
    headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) fail(`App Store Connect API ${method} ${url} が失敗しました (${res.status}): ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}

// 1. キーチェーンに入れた配布用証明書(PEM)を読む
const pems = fs.readFileSync(certFile, 'utf8').match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g) || [];
const local = pems.map((pem) => new crypto.X509Certificate(pem));
if (!local.length) fail('配布用証明書(Secret IOS_DIST_CERT_P12_BASE64)から証明書を読み取れません');

// 2. App Store Connect に登録されている同じ証明書を探す
const certs = await api('GET', '/v1/certificates?limit=200');
let cert = null, mine = null;
for (const c of certs.data) {
  const der = c.attributes.certificateContent && Buffer.from(c.attributes.certificateContent, 'base64');
  const hit = der && local.find((x) => x.raw.equals(der));
  if (hit) { cert = c; mine = hit; break; }
}
if (!cert) fail('Secret の配布用証明書が App Store Connect(Certificates)に見つかりません。失効していないか確認してください');
console.log(`証明書: ${cert.attributes.name || cert.attributes.displayName} (${cert.attributes.certificateType}, 期限 ${cert.attributes.expirationDate})`);

// 3. Bundle ID
const ids = await api('GET', `/v1/bundleIds?filter[identifier]=${encodeURIComponent(BUNDLE_ID)}&limit=200`);
const bundle = ids.data.find((b) => b.attributes.identifier === BUNDLE_ID);
if (!bundle) fail(`Bundle ID ${BUNDLE_ID} が App Store Connect(Identifiers)に見つかりません`);

// 4. 前回のプロファイルを消して、新しく作る(名前は毎回同じ)
const old = await api('GET', `/v1/profiles?filter[name]=${encodeURIComponent(PROFILE_NAME)}&limit=200`);
for (const p of old.data) await api('DELETE', `/v1/profiles/${p.id}`);
const created = await api('POST', '/v1/profiles', {
  data: {
    type: 'profiles',
    attributes: { name: PROFILE_NAME, profileType: 'IOS_APP_STORE' },
    relationships: {
      bundleId: { data: { type: 'bundleIds', id: bundle.id } },
      certificates: { data: [{ type: 'certificates', id: cert.id }] },
    },
  },
});
const { profileContent, uuid } = created.data.attributes;
const content = Buffer.from(profileContent, 'base64');
for (const dir of [
  path.join(os.homedir(), 'Library/MobileDevice/Provisioning Profiles'),
  path.join(os.homedir(), 'Library/Developer/Xcode/UserData/Provisioning Profiles'),
]) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${uuid}.mobileprovision`), content);
}
console.log(`プロファイル: ${PROFILE_NAME} (${uuid})`);

// 5. アプリのターゲットだけを手動署名に切り替える(Swift Package などの他のターゲットには触れない)
const sha1 = mine.fingerprint.replace(/:/g, '');
let n = 0;
const pbx = fs.readFileSync(PBXPROJ, 'utf8').replace(/buildSettings = \{[^{}]*?\};/g, (block) => {
  if (!block.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${BUNDLE_ID};`)) return block;
  n++;
  return block.replace('CODE_SIGN_STYLE = Automatic;',
    `CODE_SIGN_STYLE = Manual;\n\t\t\t\t"CODE_SIGN_IDENTITY[sdk=iphoneos*]" = "${sha1}";\n\t\t\t\tPROVISIONING_PROFILE_SPECIFIER = "${PROFILE_NAME}";`);
});
if (!n) fail(`${PBXPROJ} にアプリのターゲット(${BUNDLE_ID})が見つかりません`);
fs.writeFileSync(PBXPROJ, pbx);

fs.appendFileSync(GITHUB_ENV, `PROFILE_NAME=${PROFILE_NAME}\nSIGN_SHA1=${sha1}\nBUNDLE_ID=${BUNDLE_ID}\n`);
