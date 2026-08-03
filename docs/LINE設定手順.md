# LINE公式アカウント連携の設定手順

この資料は、今回のデモで実際に確認した設定の流れを、秘密情報を伏せて整理したものです。

## 1. Providerを作成

LINE Developers Consoleで、運営主体ごとにProviderを作成します。

今回のデモでは、コミュニティ用に1つのProviderを作成しました。将来自分用のKINBANなどを作る場合は、別Providerに分ける運用もできます。

## 2. LINE Loginチャネルを作成

同じProvider内にLINE Loginチャネルを作成します。

設定の考え方:

- チャネル名: コミュニティ名 + LINE Login
- アプリ種別: ウェブアプリ
- 公開URL: 公開したサイトのURL
- WebアプリでLINE Loginを利用: 有効
- LIFF以外のネイティブアプリ設定: デモでは不要
- 2要素認証の必須化: デモ検証では必須にしなくてもよい

チャネルを公開する前は、開発者ロールを持つアカウントだけが利用できる場合があります。

## 3. LIFFアプリを追加

LINE LoginチャネルのLIFF画面から、LIFFアプリを追加します。

今回のデモで指定した内容:

- サイズ: `Full`
- エンドポイントURL: `https://line-community-hub.chita256.chatgpt.site/demo/`
- Scope: `openid`、`profile`
- `chat_message.write`: 今回は不要
- Scan QR: 今回は不要
- モジュールモード: 今回は不要

作成後に表示されるLIFF IDやLIFF URLは、秘密鍵ではありません。ただし、この資料では個別のIDを固定記載せず、環境ごとに設定する前提にしています。

## 4. LINE公式アカウントとMessaging API

LINE Official Account Managerで公式アカウントを用意し、設定画面のMessaging APIから有効化します。

その後、LINE Developers ConsoleにMessaging APIチャネルが作成されていることを確認します。LINE LoginチャネルとMessaging APIチャネルは、同じProviderにそろえます。

## 5. Webhook

Messaging APIチャネルのWebhook URLに、サイト側のURLを設定します。

```text
https://<公開サイトのホスト>/api/line/webhook
```

今回のデモでは、サイト側で次を行っています。

- `X-Line-Signature`をチャネルシークレットで検証
- 不正な署名を拒否
- 正常なWebhookには成功応答を返す

Official Account Manager側で「Webhookの利用」をオンにし、LINE Developers Consoleの「検証」を実行します。成功すれば、Webhook URLへの接続と基本的な応答を確認できます。

## 6. Official Account Manager側の設定

### リッチメニュー

デモでは3分割のメニューを用意しました。

- サイト: LIFFアプリを開く
- お知らせ: キーワード返信の案内を表示
- LINE案内: LINE連携の説明ページを開く

画像は次のサイズを用意しています。

- `2500 x 843`
- `1200 x 405`
- `800 x 270`

### キーワード返信

キーワード例:

```text
お知らせ
```

返信例:

```text
コミュニティサイトへは、左下のメニューからご覧いただけます。
```

## 7. 秘密情報の扱い

次の値はGitや公開資料に書きません。

- LINE Loginのチャネルシークレット
- Messaging APIのチャネルシークレット
- Messaging APIのチャネルアクセストークン
- 本番環境の環境変数

漏えいした場合は、LINE Developers Consoleで再発行し、古い値を無効化します。

## 8. 本番化するときの追加項目

- LINEログイン結果とD1ユーザーを紐付ける
- 一般ユーザーと運営者の権限を分ける
- WebhookイベントをD1に記録する
- 投稿・イベントなどを個別テーブル化する
- 公式アカウントの利用目的、個人情報、削除方針を明記する
