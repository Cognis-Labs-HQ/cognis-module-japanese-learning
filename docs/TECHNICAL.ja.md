# 技術情報

日本語パックは、Study の公開プロバイダーを通じて教材、辞書補完、筆順パターン、録音を提供します。

## インターフェース

`bootstrapModule(ctx)` は `transformationModel: "generated"`、`ingestContentPack`、`registerLookupProvider`、`deleteContentPack` を持つ `study:library:provider` と、`study:audio:provider` を必要とします。内容とメディアの検索を登録して `data/library/` を取り込み、`study:language:ja` を公開します。言語の記述子にはパックと初期デッキが含まれ、画面遷移、権限確認、学習画面は Cognis が所有します。

管理者用の `GET`、`PUT`、`DELETE /api/v1/modules/study-language-ja/config` は、モジュールの読み取り・保存・削除フローを実行します。PUT の `voiceId` は文字列で、空なら上書き設定を解除し、値があれば英数字・アンダースコア・ハイフンの1〜128文字とします。リクエスト本文は2048バイトまでです。無効状態用の API 入口は宣言していません。

起動時に `system:contracts` を通じて付属の `study-language-ja:gamePack` オブジェクト (契約バージョン 1) を公開し、オプションのゲーム一覧と全体検索で利用します。`data/games.json` の `source.layer` で文字や単語を選択し、`source.starterDeck` で既存の初期デッキに従い、`source.script: "Han"` で漢字を含む表示対象の語彙を選択します。`data/library-games.json` のセレクターは記載済みの英語の意味、文章の読み、順序付き単語・助詞参照による構成要素の正確な復元にも対応します。公開デッキは付属コンテンツのみを使用し、語順モードはライブラリー練習専用です。 ゲームのタイトルと範囲の表示形式には、モジュールの 4 言語の XML リソース内の `module.study.language.ja.games` 名前空間のキーを使用します。モジュールは各タイトルを既存のロケール別マップとして解決し、英語の文言を必須とし、翻訳がない場合は英語にフォールバックします。エンティティの復号と文字列の挿入はそれぞれ一度だけ行います。 ゲームはオプションのモジュール依存関係として宣言します。未インストールまたは無効でも、日本語の受講登録、ライブラリーの取り込み、発音、辞書、描画、チュートリアルは変わりません。言語モジュールがデータプロバイダーを所有し、ゲームは利用可能な場合に検出してルーム操作、案内、参加枠の管理を担当します。

ホストの Library プロバイダーが `readPracticeContent` を提供する場合、アカウント別の `study-language-ja:gameSource` オブジェクト (契約バージョン 1) も公開します。非同期の `read(actor)` は要求ごとに `readPracticeContent(actor, "japanese-core")` を呼び出して `{ games }` を返します。ホストがアクターの認証、全体・個人・閲覧可能なクラスのレコードの認可、活用の正規解決を行います。モジュール自身はアクセス制御や独自の活用規則を実装しません。非表示の定義レコードは認可済み参照を通して記載済みの英語の意味を提供できますが、問題自体にはなりません。活用された参照は解決済みの集合およびパスと正確に一致し、穴埋めの構成は元の文章を再現する必要があります。矛盾する問題、利用できない意味、解決できない構成要素は除外します。

`library-*` デッキは認可済みレコードを組み合わせ、全体以外のコンテンツを優先します。`library-my-*` は認可された定義や構成要素を参照しながら個人・クラスカードの問題に絞ります。プロバイダーはローカライズ済みのデッキ情報、対応モード、および適切なすべての一意な問題・答えだけを返し、ソースセレクター、アカウント ID、クラス ID、保存場所は返しません。ペアが 2 組未満のデッキは除外します。動的な練習で答えが重複する場合は代表を 1 組にし、穴埋めの例は取得ごとに選び直します。語順モードは 2～24 個の単語相当の区間と UTF-16 で最大 200 単位の答えを要し、文字タイルは 2～32 単位かつ 2 書記素以上を要します。ゲーム側が一人プレイの表示、進行状況管理、開始時のアクセス制御を担当します。公開の複数人ルームや報酬には使用しません。動的なライブラリー練習に対応しないクライアントでは付属デッキを利用できます。モジュールの無効化時にはライフサイクル管理下の登録とともに両方の機能を解除します。 プロバイダーの読み取りはライフサイクル管理下の `study-language-ja:readLibraryGames` フローの `readContent` と `buildGames` ステージを通ります。モジュールの無効化後は保持されたハンドルや処理中の読み取りを拒否します。個人ライブラリーの件数が多くてもクラスカードが除外されないよう、非公開の対象コンテンツを保存場所ごとに交互に選び、全体のコンテンツより優先します。

名詞や形容詞を復元し、括弧で示した語を文中で読み、その辞書形を答え、かなと登録済みの英語の意味から文の表記を組み立てます。閲覧可能な学習カードから出題内容を更新します。活用語の表記・発音はホストが解決した結果を使い、不完全または矛盾する参照は除外します。 動詞の応用練習には丁寧な過去形、受身形、使役形、肯定・否定の条件形、選ばれた活用形から辞書形を答える問題が含まれます。

## 設定

任意の `voiceId` は生成音声の声を選び、同梱録音の出典を変更しません。設定は `db:executor` を通じてモジュール所有の `module_study_language_ja_config` テーブルに保存します。無効化や再起動後も保持し、アンインストールで消去します。スキーマ、内容マニフェスト、初期デッキ、参照資料の目録は `data/` 以下にあり、利用可能な内容は手順書に固定した件数ではなく目録で確認します。

## 動作

### 内容と関係

`data/library/schema.json` は `characters`, `alt-characters`, `definitions`, `words`, `particles`, `sentences` を宣言します。レコードには安定したパック内 ID と4言語の意味があります。順序付き参照は実在するレコードを指し、構成順を維持します。UUID の解決、スキーマ検証、ACL、取り込み、書き込み、生成画面は Study が所有します。言語コード、固定のモジュール UUID、ガイド完了 ID は翻訳キーではありません。

生成形には適用可能な基本カードのフラグが必要で、ホストの変形モデルで解決します。基本の識別子と変形経路に基づく表示であり、独立したカードとして同梱しません。不明または適用不能な変形は基本形に置き換えず、拒否します。

### 録音と筆順

`data/audio/recordings.json` は目録形式2を宣言します。`data/audio/indexes/` の用途別索引が `data/audio/inventories/` のチェックサム付き分割データを参照し、読み込み時にハッシュと件数を検証します。`data/audio/unavailable.json` は同梱音声がない項目を記録します。記載された読みと変形経路で対応を調べ、変形音声がなければ基本形の録音で代用しません。文の合成には構成要素の音声を再利用します。任意の `elevenlabs-tts:synthesis` は設定済みの場合だけ使い、Study の権限確認は呼び出し側が行います。

筆順パターンは画順と文字ごとのグループを維持します。同梱メディアはホストの認可されたパック資産として配信します。無効化では検索・音声プロバイダーと静的な提供内容を解放し、起動失敗では途中の登録を取り消します。アンインストールは学習内容を保持しますが、`deleteContent` が真なら Library の `deleteContentPack` で削除します。

### 辞書と参照資料

Jisho はモジュールが検証した要求で日本語の単語と漢字を補完します。要求の期限は15秒で、拒否した応答本文はキャンセルします。KANJIDIC2 の分割資料には EDRDG の出典と、許諾された読み・意味を保持します。仮名に基づく読み全体と順序付き語彙構成を正とし、出典にない値を作りません。検索キャッシュと結果の公開は Cognis が管理します。

### ガイドのライフサイクル

言語ガイドには明示的な学習登録が必要で、`study:libraryTutorials` を通じて登録します。対象と編集画面の寿命はホストが所有します。検出だけでは移動せず、明示的な開始で教材を開けます。ホストはアカウントと固定のガイド ID に対して完了を保存します。戻る、再開始、プロバイダー削除ではカードを送信せず、担当する画面を解放します。

### 読みの関係

漢字は完全な読みのレコードを経由して単独のかなへつながり、直接のかな参照は持ちません。逆方向の使用関係は `あ` → `あめ` → `雨` のように、まず直接の読み、その後に漢字を表示します。読みのIDを維持し、同じ音を含むすべての漢字をその一文字の直接の使用先として扱わないためです。

## セキュリティ

パックが特権を持つ場合も Library の権限確認は有効です。検索とメディアは宣言された範囲内で解決します。辞書の出典とライセンスを結果に保持し、読みや意味が不明なら作り出しません。ログには安全なイベント情報だけを記録し、資格情報、完全な応答、私的な学習内容を含めません。

## リファレンス

以下の実装とデータが実行時の契約を定義します。共通の描画と永続化の境界はホストの手順書を参照してください。

- [bootstrap.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/bootstrap.js)
- [api/routes/config/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/api/routes/config/index.js)
- [api/dictionary/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/api/dictionary/index.js)
- [data/library/schema.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/library/schema.json)
- [data/audio/recordings.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/audio/recordings.json)
- [data/reference/manifest.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/reference/manifest.json)

- [ホストのモジュール・文書標準](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.ja.md)
