# TODO

## 設計
- [x] 詳細設計書作成 (`docs/design.md`)
- [x] PROMPT.md 作成
- [x] TODO.md 作成

## インフラ構築 (AWS CDK)
- [x] CDK プロジェクト作成 (`infra/`)
- [x] S3 バケット定義 (`tokita-test-eventbridge-20260315`)
- [x] Lambda 実行用 IAM ロール定義
- [x] Lambda 関数定義 (コードはプレースホルダー)
- [x] EventBridge スケジュールルール定義 (10分毎)
- [x] EventBridge → Lambda のターゲット設定
- [x] `npm install` (依存パッケージのインストール)
- [x] `cdk bootstrap` (初回のみ)
- [x] `cdk deploy` (AWS へのデプロイ)

## Lambda 実装
- [x] Lambda 関数コード作成 (Python)
- [x] 気象庁 API (`https://www.jma.go.jp/bosai/common/const/area.json`) からデータ取得
- [x] 取得データを S3 にタイムスタンプ付きで保存

## テスト・確認
- [ ] Lambda 単体テスト (ローカル or コンソールから手動実行)
- [ ] EventBridge からの自動起動確認
- [ ] S3 へのファイル保存確認

## ドキュメント
- [x] README.md 作成
