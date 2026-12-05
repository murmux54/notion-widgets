# Notion HOME Today widget

Notion HOME の Daily、Today’s ToDo、Habit Trackerを、Notionデスクトップアプリでも表示できるようにするウィジェットです。

- 表示: GitHub Pages の `today.html` と `habit.html`
- データ処理: Google Apps Script のWeb API
- 保存先: 既存のNotion Daily / Tasksと、Habit Tracker用のHabits / Habit Logデータソース
- 秘密情報: GASのスクリプト プロパティだけに保存

公開HTMLにNotionトークンやアクセスキーは含めません。GASは「ウェブアプリにアクセスできるユーザー: 全員」で公開しますが、すべてのデータ取得・更新は32文字以上の `WIDGET_KEY` がないと実行できません。GETリクエストはヘルスチェックだけを返し、Notionデータを返しません。

## ファイル

- `/today.html`: Notionに埋め込む公開UI
- `/habit.html`: 週間チェック、月間カレンダー、年間ヒートマップ、継続記録を表示する公開UI
- `/notion-home-widget/Code.gs`: 認証付きGAS API
- `/notion-home-widget/Index.html`: 旧GAS内UI（新構成では未使用）
- `/notion-home-widget/appsscript.json`: GAS設定

## 初回設定

### 1. GASのスクリプト プロパティ

Apps Scriptの「プロジェクトの設定」→「スクリプト プロパティ」に次の2項目を設定します。

- `NOTION_TOKEN`: 既存のNotion内部インテグレーショントークン
- `WIDGET_KEY`: 推測されにくい32文字以上のランダムな文字列（既存値をそのまま利用できます）
- `HABITS_DATA_SOURCE_ID`: HabitsのデータソースID
- `HABIT_LOG_DATA_SOURCE_ID`: Habit LogのデータソースID

Habit用の2つのDBを既存Notionインテグレーションの接続先に追加してください。既存のスクリプト プロパティは保持し、データソースIDは `collection://` を外したUUIDとして設定します。

`WIDGET_KEY` はGitHub、HTML、URL、コミット、ログに書かないでください。

### 2. GASコードとデプロイ

1. Apps Scriptの `Code.gs` をこのフォルダの内容で置き換えます。
2. 「デプロイ」→「デプロイを管理」→既存デプロイの編集を開きます。
3. 新しいバージョンを選び、実行ユーザーを「自分」、アクセスできるユーザーを「全員」にします。
4. デプロイ後もURLが `https://script.google.com/macros/s/.../exec` であることを確認します。

匿名ユーザーはGAS URLへ到達できますが、`WIDGET_KEY` が一致しない限りDaily/Tasksの読み書きはできません。

### 3. GitHub Pages

公開URL:

`https://murmux54.github.io/notion-widgets/today.html`

Habit Tracker:

`https://murmux54.github.io/notion-widgets/habit.html`

初回表示時に `WIDGET_KEY` を入力します。「この端末に保存する」をオンにすると、キーはそのブラウザのローカルストレージだけに保存されます。共有端末ではオフにしてください。

### 4. 動作確認とNotion HOMEへの追加

1. 匿名GETがヘルスチェックだけを返すこと、キーなしではPOSTが拒否されることを確認します。
2. PCとスマートフォンでHabit Trackerを開き、アクセスキーを入力します。実際に達成した習慣で、同日・同習慣の再チェックが同じ行を使うこと、チェックを解除しても行が残ることを確認します。
3. 既存のToday、Daily、ToDo、カレンダーを確認します。更新操作は実データを更新するため、書き込み試験はテスト環境で行うか、実際に必要な更新時に確認してください。
4. 確認後、HOMEに `habit.html` を追加します。既存の埋め込みはそのまま使えます。GASの問題があれば「デプロイを管理」から従来のバージョンに戻せます。

## DB対応

- Daily data source: `292b6d9e-ed1d-80ab-9d8d-000b936c2fce`
- Tasks data source: `37cb6d9e-ed1d-801a-8afe-000b9027f387`
- Habits と Habit Log のデータソースIDはGASのスクリプト プロパティで指定します。

DailyとTasksで更新できるのは当日分だけです。Dailyは許可した6項目だけ、Tasksはタスク名・日付・状況・優先度だけを扱います。完了APIは、当日の未完了タスクとしてTasksデータソースから確認できたページだけを更新します。

週間チェックには有効な習慣を表示し、休止中の習慣も詳細画面で確認できます。日付はAsia/Tokyoに統一します。チェックは開始日以降の対象日に限り、同日・同習慣の書き込みをGASのロックで直列化します。解除後も行は残ります。Notionからログを直接複製するとこの制御を通らないため、達成の入力にはウィジェットを使ってください。

毎日・曜日指定は対象日、週回数は月曜から日曜までの目標で集計します。詳細の達成率と連続記録には現在の設定を使います。休止期間を別途集計から除く機能はありません。達成ログが画面の取得上限を超えた場合は最近の分を表示し、詳細にその旨を記載します。

## セキュリティ上の注意

- `NOTION_TOKEN` と `WIDGET_KEY` を公開HTMLやGitHubへ置かない。
- GASの実行ログへリクエスト本文やトークンを出力しない。
- `WIDGET_KEY` を共有した疑いがある場合は、スクリプト プロパティの値だけを交換する。
- NotionインテグレーションはDaily、Tasks、Habits、Habit Log DBだけに接続する。
- 共有端末では「この端末に保存する」をオフにし、利用後に「キー変更」を押して保存キーを消す。
