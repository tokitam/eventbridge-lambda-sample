# 詳細設計書

## システム概要

AWS EventBridge のスケジュール機能を使って Lambda 関数を定期実行し、気象庁の天気予報データを取得して S3 に保存するサンプルシステム。

---

## アーキテクチャ図

```
┌──────────────────────────┐
│  Amazon EventBridge      │
│  (スケジュールルール)      │
│  cron: 10分毎            │
└────────────┬─────────────┘
             │ Invoke
             ▼
┌──────────────────────────┐
│  AWS Lambda              │
│  (weather_fetcher)       │
│  Runtime: Python 3.12    │
└──────┬───────────────────┘
       │ HTTPS GET
       ▼
┌──────────────────────────┐
│  気象庁 API              │
│  https://www.jma.go.jp/  │
│  bosai/common/const/     │
│  area.json               │
└──────────────────────────┘
       │ JSON レスポンス
       ▼
┌──────────────────────────┐
│  Amazon S3               │
│  tokita-test-eventbridge │
│  -20260315               │
│  キー: weather/          │
│    YYYY/MM/DD/           │
│    HHmmss.json           │
└──────────────────────────┘
```

---

## AWS リソース一覧

| リソース | 名前 / 識別子 | 備考 |
|----------|--------------|------|
| S3 バケット | `tokita-test-eventbridge-20260315` | リージョン: ap-northeast-1 |
| Lambda 関数 | `weather-fetcher` | Runtime: Python 3.12 |
| IAM ロール | `weather-fetcher-role` | Lambda 実行ロール |
| EventBridge ルール | `weather-fetcher-schedule` | 10分毎スケジュール |

---

## EventBridge スケジュールルール

| 項目 | 値 |
|------|----|
| ルール名 | `weather-fetcher-schedule` |
| スケジュール式 | `rate(10 minutes)` |
| ターゲット | Lambda 関数 `weather-fetcher` |
| ターゲット入力 | なし (空のイベント) |
| 状態 | ENABLED |

---

## Lambda 関数

### 基本設定

| 項目 | 値 |
|------|----|
| 関数名 | `weather-fetcher` |
| ランタイム | Python 3.12 |
| ハンドラ | `lambda_function.lambda_handler` |
| タイムアウト | 30 秒 |
| メモリ | 128 MB |
| リージョン | ap-northeast-1 |

### 環境変数

| 変数名 | 値 | 説明 |
|--------|-----|------|
| `S3_BUCKET_NAME` | `tokita-test-eventbridge-20260315` | 保存先 S3 バケット名 |
| `WEATHER_API_URL` | `https://www.jma.go.jp/bosai/common/const/area.json` | 気象庁 API URL |

### 処理フロー

```
1. EventBridge からイベントを受信
2. 環境変数から S3 バケット名と API URL を取得
3. 気象庁 API (area.json) に HTTPS GET リクエスト
4. レスポンスの JSON を検証
5. 現在時刻 (JST) を元に S3 オブジェクトキーを生成
   例: weather/2026/03/15/143000.json
6. boto3 で S3 に JSON を保存 (Content-Type: application/json)
7. 成功レスポンスを返す
```

### エラーハンドリング

| エラー種別 | 対応 |
|-----------|------|
| API タイムアウト (10秒超過) | 例外をキャッチしてログ出力 → Lambda エラー終了 |
| HTTP エラー (4xx / 5xx) | ステータスコードをログ出力 → Lambda エラー終了 |
| S3 書き込み失敗 | 例外をキャッチしてログ出力 → Lambda エラー終了 |

Lambda エラー終了時は EventBridge 側でリトライは行わない (スケジュール実行のため次の10分で再試行)。

---

## S3 保存仕様

### バケット設定

| 項目 | 値 |
|------|----|
| バケット名 | `tokita-test-eventbridge-20260315` |
| リージョン | ap-northeast-1 |
| バケットバージョニング | 無効 |
| パブリックアクセス | すべてブロック |

### オブジェクトキー規則

```
weather/{YYYY}/{MM}/{DD}/{HHmmss}.json
```

例:
```
weather/2026/03/15/143000.json
weather/2026/03/15/144000.json
```

- タイムゾーンは JST (UTC+9)
- ファイル名は Lambda 実行時刻を使用
- Content-Type: `application/json`

---

## IAM ロール / ポリシー

### Lambda 実行ロール: `weather-fetcher-role`

#### 信頼ポリシー

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

#### アタッチするポリシー

| ポリシー | 用途 |
|---------|------|
| `AWSLambdaBasicExecutionRole` (AWS 管理) | CloudWatch Logs への書き込み |
| インラインポリシー `weather-fetcher-s3-policy` | S3 書き込み権限 |

#### インラインポリシー `weather-fetcher-s3-policy`

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject"
      ],
      "Resource": "arn:aws:s3:::tokita-test-eventbridge-20260315/weather/*"
    }
  ]
}
```

### EventBridge → Lambda 呼び出し権限

EventBridge ルールが Lambda を呼び出せるよう、Lambda のリソースベースポリシーに以下を追加する。

```json
{
  "Effect": "Allow",
  "Principal": {
    "Service": "scheduler.amazonaws.com"
  },
  "Action": "lambda:InvokeFunction",
  "Resource": "arn:aws:lambda:ap-northeast-1:{ACCOUNT_ID}:function:weather-fetcher",
  "Condition": {
    "ArnLike": {
      "AWS:SourceArn": "arn:aws:events:ap-northeast-1:{ACCOUNT_ID}:rule/weather-fetcher-schedule"
    }
  }
}
```

---

## ディレクトリ構成 (予定)

```
eventbridge-lambda-sample/
├── docs/
│   └── design.md                      # 本ファイル
├── lambda/
│   └── lambda_function.py             # Lambda 関数コード (実装予定)
├── infra/                             # AWS CDK (TypeScript)
│   ├── bin/
│   │   └── app.ts                     # CDK アプリエントリーポイント
│   ├── lib/
│   │   └── eventbridge-lambda-stack.ts # スタック定義
│   ├── cdk.json
│   ├── package.json
│   └── tsconfig.json
├── PROMPT.md
├── TODO.md
└── README.md
```

---

## データフロー詳細

```
EventBridge
  └─[rate(10 minutes)]─► Lambda (weather-fetcher)
                            ├─ GET https://www.jma.go.jp/bosai/common/const/area.json
                            │    └─ レスポンス: 地域定義 JSON (centers, offices, class10s 等)
                            └─ S3 PutObject
                                 Bucket: tokita-test-eventbridge-20260315
                                 Key:    weather/YYYY/MM/DD/HHmmss.json
                                 Body:   取得した JSON (そのまま保存)
```

---

## 気象庁 API について

- URL: `https://www.jma.go.jp/bosai/common/const/area.json`
- メソッド: GET
- 認証: 不要
- レスポンス形式: JSON
- 内容: 全国の地域定義 (centers / offices / class10s / class15s / class20s)
- レスポンスサイズ: 約 100KB 前後
