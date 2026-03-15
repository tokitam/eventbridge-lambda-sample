# Prompt Log

## 2026-03-15 (1回目)

EventBridgeのサンプルです。
eventbridge を定期的に実行して lambda関数を実行して天気予報の json を外部から取得し、 s3 に記録します。
EventBridge を 10分毎に起動して、lambda 関数を呼び出してください。
s3 のバケットは tokita-test-eventbridge-20260315 です。
天気予報データは以下から取ってきてください。
https://www.jma.go.jp/bosai/common/const/area.json
まずは詳細設計を docs/ 以下に作成してください。
プロンプトは PROMPT.md に日時付きで記録してください。
作業項目を記録する TODO.md を作成します。作業し終わった項目からチェックを付けていきます。
実装はまだです。

## 2026-03-15 (2回目)

cdk で構成を定義してください。実装はまだです。
