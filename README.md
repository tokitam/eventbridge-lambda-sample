# EventBridge Lambda Sample

EventBridge を使って 10 分毎に Lambda 関数を起動し、気象庁の天気予報データを S3 に保存するサンプルです。

## アーキテクチャ

```
EventBridge (10分毎)
    └─► Lambda (weather-fetcher)
            └─► 気象庁 API (area.json)
            └─► S3 (tokita-test-eventbridge-20260315)
```

## AWS リソース

| リソース | 名前 |
|---|---|
| S3 バケット | `tokita-test-eventbridge-20260315` |
| Lambda 関数 | `weather-fetcher` |
| EventBridge ルール | `weather-fetcher-schedule` |
| リージョン | `ap-northeast-1` |

## データ取得元

- 気象庁 API: `https://www.jma.go.jp/bosai/common/const/area.json`

## S3 保存パス

```
weather/YYYY/MM/DD/HHmmss.json
```

## ディレクトリ構成

```
.
├── docs/               # 詳細設計書
├── infra/              # AWS CDK (TypeScript)
│   ├── bin/
│   ├── lib/
│   └── cdk.json
├── lambda/             # Lambda 関数 (Python)
│   └── lambda_function.py
├── PROMPT.md           # プロンプトログ
└── TODO.md             # 作業項目
```

## デプロイ手順

### 前提条件

- Node.js / npm
- Python 3.12
- AWS CLI (認証済み)
- AWS CDK (`npm install -g aws-cdk`)

### 手順

```bash
# 依存パッケージのインストール
cd infra
npm install

# 初回のみ: CDK Bootstrap
cdk bootstrap

# デプロイ
cdk deploy
```

## 動作確認

Lambda を手動実行:

```bash
aws lambda invoke \
  --function-name weather-fetcher \
  --region ap-northeast-1 \
  out.json && cat out.json
```

S3 に保存されたファイルを確認:

```bash
aws s3 ls s3://tokita-test-eventbridge-20260315/weather/ --recursive --region ap-northeast-1
```

## 削除

```bash
cd infra
cdk destroy
```

> S3 バケットは `RemovalPolicy.RETAIN` のため、手動削除が必要です。
