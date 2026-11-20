# iOS 版をビルドして App Store に出す手順（Mac での作業）

ジャッカルの iOS 版は、Android 版と同じ Capacitor で作っています（`ios/` フォルダ）。構成は techgymjp/jet-fighter（JET STRIKE）と同じです。
コードの準備はできているので、Mac では「ビルドして App Store Connect にアップロードする」作業だけを行います。

- Bundle ID：`jp.techgym.jackal`（Android と同じ）
- アプリ名：ジャッカル（英語の端末では Jackal）
- チーム：Team ID `GNM3VTX9YG`（Xcode の設定に入れてあります）。Apple Developer には**個人で登録**しています（App Store の販売元は個人名になります）
- 対応端末：iPhone（横画面固定）。iPad では iPhone 用の画面で動きます
- 広告：AdMob（iOS 用のアプリと広告ユニット）。起動時に「トラッキングの許可」の確認画面が出ます
  - バナー：タイトル・ポーズ・結果画面 ／ 全画面：「もう一度」「タイトルへ」、ポーズからの「再開」のたび ／ リワード：失敗したプレーのやり直し

### AdMob の iOS 用の ID（設定済み）

| 何 | 場所 |
| --- | --- |
| iOS 用アプリ ID（`ca-app-pub-…~…`） | `ios/App/App/Info.plist` の `GADApplicationIdentifier`（設定済み） |
| 広告ユニット ID（バナー・インタースティシャル・リワード） | `ads.js` の `UNITS.ios.production`（3 種類とも設定済み） |

`ios:release` でビルドすると本番の広告、`ios:sync` ではテスト広告が出ます。

---

## 1. Mac の準備（最初の1回だけ）

1. **Xcode** を App Store からインストールする（数十 GB あるので時間がかかります）。インストール後に一度起動し、追加コンポーネントのインストールを済ませる
2. Xcode の「Settings…」→「Accounts」→「＋」で、Apple Developer に登録している Apple ID でサインインする（チームが個人名で表示されれば OK）
3. **Node.js**（LTS 版）を https://nodejs.org/ からインストールする
4. ターミナルでリポジトリを取得する
   ```bash
   cd ~/Desktop   # 置きたい場所（どこでもよい）
   git clone -b claude/exciting-cori-ozxeht https://github.com/techgymjp/jackal.git
   cd jackal
   npm ci
   ```
   `git` がないと言われたら、表示に従って「コマンドライン・デベロッパツール」をインストールしてから、もう一度実行します。

2回目以降は、`cd jackal` のあと `git pull` と `npm ci` で最新にします。

---

## 2. 自分の iPhone で動作確認する（テスト広告）

```bash
npm run ios:sync    # ゲームのファイルを iOS のプロジェクトにコピー（テスト広告）
npm run ios:open    # Xcode で開く
```

1. iPhone を USB ケーブルで Mac につなぎ、iPhone で「このコンピュータを信頼」を許可する
2. iPhone の「設定」→「プライバシーとセキュリティ」→「デベロッパモード」をオンにする（再起動を求められます。項目がない場合は、Xcode で一度 iPhone を選ぶと表示されます）
3. Xcode の上部で、実行先に自分の iPhone を選ぶ
4. 左の「App」→「Signing & Capabilities」で、「Automatically manage signing」がオン、Team に自分（個人名）のチームが選ばれていることを確認する
5. ▶（Run）を押すと、iPhone にアプリが入って起動する

確認すること：
- 横画面で全画面表示になる、ホーム画面のアプリ名が「ジャッカル」
- トラッキングの確認画面が出る
- 円形カーソル・タックルボタン・ダッシュで操作できる、音（歓声・笛・チアホーン）が鳴る
- タイトル・ポーズ・結果画面で**テスト広告**のバナー、「もう一度」「タイトルへ」とポーズからの「再開」で全画面のテスト広告が出る
- プレーに失敗して約 3.5 秒後に「広告を見てこのプレーをやり直す」が出て、テストのリワード広告を見ると同じプレーをやり直せる
- 結果画面からシェアができる

---

## 3. App Store 用にビルドしてアップロードする（本番広告）

```bash
git pull && npm ci
npm run ios:release   # 本番の広告 ID でコピーする（ここが ios:sync と違う）
npm run ios:open
```

1. Xcode の左で「App」→「General」→「Identity」を開き、**Build の番号を前回より大きくする**（初回は 1。アップロードのたびに 2、3…と上げる。同じ番号は二度アップロードできない）。Version はストアに表示されるバージョン（例：1.0.0）
2. 上部の実行先を「**Any iOS Device (arm64)**」にする
3. メニューの「Product」→「**Archive**」
4. 終わると Organizer が開くので、「**Distribute App**」→「**App Store Connect**」→「Upload」で進める（途中の確認は既定のまま「Next」でよい）
5. 10〜30 分ほどで、App Store Connect の「TestFlight」タブにビルドが表示される

輸出コンプライアンス（暗号化）の質問は、Info.plist で「独自の暗号化は使っていない」と設定済みなので、聞かれません。

**注意**：`ios:release` でビルドしたアプリは本番の広告が出ます。TestFlight で確認するときも、**本番の広告はタップしない**でください（AdMob のアカウント停止の対象）。Xcode から iPhone に直接入れて試すときは、`npm run ios:sync` でテスト広告に戻してから実行します。

---

## 4. TestFlight で確認する

1. App Store Connect の「TestFlight」→「内部テスト」でグループを作り、自分を追加する
2. iPhone に「TestFlight」アプリを App Store から入れ、届いた招待からジャッカルをインストールする

---

## 5. App Store Connect で審査に出す

「配信」タブ（iOS App のバージョン 1.0.0）で入力します。

| 項目 | 入力内容 |
| --- | --- |
| スクリーンショット | 「Dynamic Island 搭載 iPhone（中型ディスプレイ）」の欄に、`docs/store/ios/6.3inch/` の 2622 × 1206（横向き）を入れる。日本語版（ja-）と英語版（en-）各 4 枚（追いかける／横からタックル／ジャッカル成功と花火／結果画面）。6.9 インチ（2868 × 1320）は受け付けられない |
| ヘッダ・検索結果 | 「ヘッダと検索結果」タブに `docs/store/ios/appstore-header-3840x1646.png` と `appstore-search-3840x2560.png` |
| 名前・サブタイトル | 名前：ジャッカル（英語：Jackal）。サブタイトル（30 文字以内）の例：「タックルからボールを奪え」／「Rugby Turnover」 |
| プロモーション用テキスト・概要・キーワード | Google Play 用の文章（`docs/store/listing.md`、英語は `listing-en.txt`）を流用。キーワードの例：ラグビー,ジャッカル,タックル,ターンオーバー,スポーツ,3D（英語：rugby,jackal,tackle,turnover,sports,3d） |
| サポート URL | https://techgym.jp/ |
| プライバシーポリシー URL（App 情報） | https://techgym.jp/privacy-policy/ |
| 著作権 | 2026 TECH GYM K.K. |
| ビルド | TestFlight で確認したビルドを選ぶ |
| 年齢制限 | 質問に答える（ラグビーのタックルの表現のみ。暴力・流血の描写なし） |
| App のプライバシー | AdMob が収集するデータを申告する（下記） |
| App Review に関する情報 | ログイン不要。連絡先を入力。メモに下の「審査用のメモ」を入れる。**実機（iPhone）で操作した画面録画**を用意して添付する（下記） |

**App のプライバシー（AdMob を使うアプリの目安）**
Google の「Apple の App Store のデータ開示要件への準備」（AdMob のヘルプ）に、AdMob が収集するデータの一覧があります。必ずそちらを見て最終確認してください。目安は次のとおりです。

- 収集する：ID（デバイス ID）、使用状況データ（広告データ、製品の操作）、診断（クラッシュデータ、パフォーマンスデータ、その他の診断データ）、位置情報（おおよその場所）
- 目的：サードパーティ広告、アナリティクス
- ユーザーに関連付け：しない
- トラッキングに使用：デバイス ID と広告データは「する」

入力が終わったら「審査用に追加」→「審査へ提出」。

### 審査用の画面録画（実機の iPhone で用意する）

審査の実績が少ないアカウントでは、初回の審査で「Guideline 2.1 - Information Needed」として**実機での操作の画面録画**を求められます（JET STRIKE で実際にあった）。提出前に用意しておくと早く進みます。

1. TestFlight でジャッカルを iPhone に入れる（iOS は最新にしておく）
2. iPhone の「設定」→「コントロールセンター」に「画面収録」を追加する
3. コントロールセンターの「画面収録」を押し、**ホーム画面からアプリを起動するところから**録画する
4. 録画する内容（2〜3 分）
   - 起動、トラッキングの確認画面、タイトル画面
   - 1 プレー目（逃げる相手を追いかけて前タックル → 選手Bでこぼれ球を奪う → 花火）
   - 2 プレー目（向かってくる相手に左右のタックル）
   - ポーズ（画面上の操作がない場合は、別アプリに切り替えて戻ると自動でポーズになる）と再開
   - 失敗したときの「広告を見てこのプレーをやり直す」
5. 写真アプリに保存された動画を Mac に送る。返信に添付してエラーになるときは、Finder で右クリック →「選択したビデオファイルをエンコード」→ 720p で小さくするか、Google ドライブの共有リンクを返信文に貼る

### 審査用のメモ（App Review に関する情報の「メモ」と、審査からの質問への返信に使う）

```
1. Purpose and audience: Jackal is a free 3D rugby game for players aged 4 and up who enjoy sports games. The player tackles the ball carrier with Player A, then wins the loose ball with Player B (a "jackal" in rugby).
2. How to use: No login or account is required. Tap the title screen to start. Move with the round control on the left, tackle with the FWD / LEFT / RIGHT buttons on the right, and hold DASH to run faster. There are 20 plays in one game.
3. External services: Google AdMob (banner, interstitial and rewarded ads). App Tracking Transparency is requested at launch. The app does not collect personal data itself.
4. Regional differences: None, except that users in the EEA/UK see Google's ad consent form.
5. Regulated industries / third-party content: None. All graphics and sounds are created for this app.
6. A screen recording on a physical iPhone is attached.
```

---

## 6. 公開後にやること

- AdMob で iOS アプリを App Store のアプリに紐づける（「アプリ」→ iOS のジャッカル →「アプリの設定」）
- App Store からインストールして、起動・同意画面・トラッキングの確認・広告を確認する

---

## 7. 自動化の準備（2回目以降を GitHub Actions に任せる場合）

Android 版と同じように、push するだけで GitHub Actions（GitHub の Mac 環境）がビルドし、App Store Connect（TestFlight）にアップロードできるようにするための準備です。
**証明書の書き出しに Mac が必要**なので、家の Mac で 3 章の作業をするついでに行うと効率的です。ここで作るもの（API キーと証明書）は Apple Developer のチーム共通なので、ほかのゲームの iOS 版でも使い回せます。

### 7-1. App Store Connect の API キーを作る（ブラウザ）

1. App Store Connect の「ユーザとアクセス」→「統合」→「App Store Connect API」→「チームキー」を開く
2. 「＋」（API キーを生成）を押し、名前（例：`GitHub Actions`）とアクセス「**管理**」（Admin）を選んで生成する（GitHub Actions が署名用のプロファイルを自動で作るのに必要。初めての場合は先に「アクセスをリクエスト」を押す）
3. 表示された **キー ID** と、ページ上部の **Issuer ID** を控える
4. 「API キーをダウンロード」で `AuthKey_XXXXXXXXXX.p8` を保存する（**ダウンロードは1回しかできない**。なくしたら作り直す）

### 7-2. 配布用の証明書を書き出す（Mac）

1. Xcode の「Settings…」→「Accounts」→ チームを選び「Manage Certificates…」
2. 「＋」→「**Apple Distribution**」で証明書を作る（3 章で Archive / Upload を済ませていれば、すでにできていることもある）
3. Mac の「キーチェーンアクセス」を開き、「ログイン」→「自分の証明書」で「Apple Distribution: （チーム名）」を右クリック →「書き出す」
4. ファイル形式「個人情報交換（.p12）」で保存し、書き出し用のパスワードを決める

### 7-3. GitHub に登録する

ターミナルで、ファイルを文字列に変換してクリップボードにコピーします（1つずつ実行して、そのつど GitHub に貼り付ける）。

```bash
base64 -i 証明書.p12 | tr -d '\n' | pbcopy
base64 -i AuthKey_XXXXXXXXXX.p8 | tr -d '\n' | pbcopy
```

リポジトリの Settings → Secrets and variables → Actions に、次の 5 つを登録します。

| 名前 | 内容 |
| --- | --- |
| `IOS_DIST_CERT_P12_BASE64` | 証明書（.p12）を変換した文字列 |
| `IOS_DIST_CERT_PASSWORD` | .p12 を書き出したときのパスワード |
| `ASC_KEY_ID` | API キーのキー ID |
| `ASC_ISSUER_ID` | Issuer ID |
| `ASC_KEY_P8_BASE64` | API キー（.p8）を変換した文字列 |

登録画面は https://github.com/techgymjp/jackal/settings/secrets/actions （リポジトリの「Settings」→「Secrets and variables」→「Actions」→「New repository secret」）です。techgymjp は組織ではなく個人のアカウントなので、全リポジトリ共通の Secrets は使えません。**ほかのゲームでも、そのリポジトリに同じ 5 つを登録します**（.p12・.p8 のファイルとパスワードを保管しておけば、同じものを使い回せます）。

### 7-4. 自動アップロード（設定済み）

**Secrets は登録済みで、自動アップロードのワークフロー（`.github/workflows/ios-release.yml`）も入っています。**

- 既定ブランチに push するたびに、本番広告の設定でビルドし、App Store Connect（TestFlight）にアップロードします
- ビルド番号は「Actions の実行回数 + 100」（101、102…）。Mac から手作業でアップロードする番号（1、2、3…）と重なりません
- Version は `package.json` の version（いまは 1.0.1）。上げるときは `package.json` を変えます。公開済みの Version と同じ番号ではアップロードできないので、アップデートのたびに上げます
- 署名は、登録済みの配布用証明書（Secret の .p12）だけで行います。App Store 用のプロファイル（`jp.techgym.jackal App Store (GitHub Actions)`）は、`.github/scripts/asc-appstore-profile.mjs` が API キーで毎回作り直します。Xcode の自動署名は使いません（GitHub の Mac で実行のたびに開発用証明書が作られ、上限に達すると「maximum number of certificates」で失敗するため）
- 配布用証明書を作り直したときは、Secret の `IOS_DIST_CERT_P12_BASE64` と `IOS_DIST_CERT_PASSWORD` も登録し直します
- 手動で動かすときは、Actions の「iOS release (TestFlight)」→「Run workflow」
- 審査への提出は、これまでどおり App Store Connect で行います（TestFlight に届いたビルドを 5 章で選ぶ）
- 前提：App Store Connect に「ジャッカル」（Bundle ID `jp.techgym.jackal`）のアプリを作ってあること

これで Mac での 3 章（Archive とアップロード）は不要になります。Mac は、iPhone に直接入れて試すとき（2 章）と、Xcode の更新が必要なときに使います。

**注意**：証明書（.p12）、そのパスワード、API キー（.p8）は、アップロード鍵と同じく、チャット・AI へのアップロード・リポジトリへのコミットで**絶対に共有しない**でください。誤って共有したら、App Store Connect で API キーを取り消し、証明書も取り消して作り直します。

## つまずきやすいところ

| 症状 | 対処 |
| --- | --- |
| アップロードで「同じビルド番号がすでにある」 | General の Build の番号を上げてから Archive し直す |
| Signing でエラー（チームが選べない、証明書がない） | Xcode の Accounts で Apple ID にサインインし直し、Team に TECH GYM を選ぶ。「Automatically manage signing」をオンにする |
| 実行先に iPhone が出ない | ケーブルをつなぎ直し、iPhone で「信頼」を許可。デベロッパモードをオンにする |
| ビルドが古いゲームのまま | `npm run ios:sync`（または `ios:release`）を実行し忘れている。`git pull` してから実行し直す |
| App Store の審査で「Xcode が古い」と言われる | Xcode を最新版に更新してから Archive し直す |
