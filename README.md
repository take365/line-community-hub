# LINE Community Hub

LINE公式アカウントを入口にした、コミュニティサイトのデモです。

LINEからLIFFアプリを開き、コミュニティ内のお知らせ・イベント・メンバー・投稿・問い合わせを確認できます。デモでは、投稿などの状態をCloudflare Workers上のD1に保存するため、複数の端末から同じ内容を確認できます。

## 公開デモ

- サイト: https://line-community-hub.chita256.chatgpt.site/demo/
- LINE公式アカウント: `@593mljhs`（デモ用）

## 構成

```text
LINE公式アカウント
        │ リッチメニュー / キーワード返信
        ▼
LIFFアプリ ── LINE Login ──▶ Community Hub
                                  │
                                  ├─ Cloudflare Worker API
                                  └─ Cloudflare D1（共有デモデータ）
```

- LINE Official Account Manager: リッチメニュー、簡単な自動返信、配信
- LINE Developers: LINE Login、LIFF、Messaging API、Webhook
- Sites: Cloudflare Workers相当の公開基盤
- D1: 投稿・イベントなどの共有保存

## ローカルで確認する

```powershell
npm install
npm run dev
```

ビルドとテスト:

```powershell
npm run build
npm test
```

LINEの実際の認証やWebhookを使う場合は、`.env.example`を参考にローカル環境変数を用意してください。秘密値はGitに登録しないでください。

## LINE設定の手順

実際に行った設定は [docs/LINE設定手順.md](docs/LINE設定手順.md) にまとめています。

概要は次の順番です。

1. Providerを作成する
2. 同じProviderにLINE Loginチャネルを作成する
3. LINE LoginチャネルにLIFFアプリを追加する
4. LINE公式アカウントを作成し、Messaging APIを有効にする
5. Messaging APIチャネルを同じProviderにそろえる
6. Webhook URLを設定し、検証する
7. LINE Loginチャネルを公開する
8. Official Account Managerでリッチメニューとキーワード返信を設定する

## デモの注意点

このリポジトリは提案・検証用です。現在のD1保存は小規模デモ向けに状態全体をJSONで保存しています。そのため、複数人が同時に編集した場合は最後に保存した内容が優先されます。

本番運用では、次の対応が必要です。

- LINEログイン済みユーザーだけが利用できる認証・認可
- 運営者だけがイベント編集や問い合わせ回答を行える権限管理
- 投稿、イベント、メンバー、応募を個別テーブルで管理
- 入力検証、監査ログ、バックアップ、個人情報の保持方針
- LINE Messaging APIの受信イベントに応じた処理

## 秘密情報について

このリポジトリには、LINEチャネルシークレットやアクセストークンなどの秘密情報を含めません。

- `.env`、`.env.*`はGit対象外です
- 公開してよいLIFF IDや公式アカウントIDと、秘密のチャネルシークレットを混同しないでください
- 秘密情報を誤って公開した場合は、すぐにLINE Developers側で再発行してください

## 関連資料

- [LINE設定手順](docs/LINE設定手順.md)
- [システム仕様書](LINE公式アカウント連携コミュニティシステム仕様書.md)
- [デモ開発についての提言資料](提言資料_デモ開発について.md)
