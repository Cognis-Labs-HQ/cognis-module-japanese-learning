# エラーログのハードコードを検査

**機能ブランチ:** fix-diagnostic-event-review

## プルリクエストで新しいエラーログを検査

自動検査で、文章を直接記述した新しいエラーおよび致命的エラーのログを検出します。診断には安定したイベント ID と構造化されたメタデータを使用します。

## 診断ログ検査を更新

ログメッセージとロガーの別名を、それぞれのスコープ内で解決します。Git やチェックアウトの履歴が利用できない場合は、CI が比較の省略を通知し、ビルドを続行します。

## コミット

- [7781ef1](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/7781ef184251f4187bef5e1647956d0279c5c99f)
- [27b083f](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/27b083ffecfb24cd7b0b42277118b03bd17f4cbb)
