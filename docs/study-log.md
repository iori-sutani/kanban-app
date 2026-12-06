# 学習ログ

## 2026-11-24 domain 層（Task と TaskStatus）を作った
- 作ったもの: `src/domain/taskStatus.ts`（`TaskStatus` = `"todo" | "in_progress" | "done"` と `TASK_STATUSES`）、`src/domain/task.ts`（`Task` エンティティ。`static create`、getter、`changeStatus`、`rename`）
- 自分の最初の説明: 未着手・進行中・完了の 3 つの状態を `category` として持たせたい。プロパティは id / title / category / createdAt / updatedAt
- 指摘されて直したこと / 学んだこと:
  - 進み具合は category（分類）ではなく status。英語は todo / in_progress / done が定番
  - TypeScript では enum より、`as const` の配列から union 型を作る書き方がおすすめ
  - id と createdAt は変わらないので `readonly`。値の変更はメソッド経由にする
  - `static` はクラス（設計図）に付くメソッドで、インスタンス（実物）がなくても呼べる。`Task.create` は新規作成用のファクトリーメソッド（status は todo、日時は今）で、保存済みのタスクを戻すときは `new Task(...)` を使う
  - タイトル必須のチェックを entity に入れるのは DDD 寄り（リッチなドメインモデル）。連載で前後を比較できるよう、クリーンアーキテクチャ編では entity から外してユースケースに置く
  - `nodenext` + `verbatimModuleSyntax` では、型だけの import は `import type`、相対 import の拡張子は `.js`
  - description は一旦なしにした
- 残った疑問: なし

## 2026-11-27 application 層（ユースケースと DTO）を作った
- 作ったもの: 4 つのユースケース（追加 / 移動 / 名前変更 / 一覧取得）の `XxxUseCaseInterface` と実装 `XxxUseCase`、Request DTO 3 つと `TaskResponseDto`（詰め替え関数 `toTaskResponseDto`）、`src/domain/taskRepositoryInterface.ts`（`findAll` / `findById` / `save`）
- 自分の最初の説明: 必要なのは追加・移動・名前変更の 3 つ。API を先に作るので取得は要らない。その後、findById も入れて 5 つと考えた
- 指摘されて直したこと / 学んだこと:
  - 一覧取得は画面ではなく API 側に必要（画面は `GET /tasks` を呼ぶ）。curl での動作確認にも要る
  - findById はユースケースではなくリポジトリのメソッド。「1 件だけ取得する API」を公開するときに初めてユースケースになる
  - 削除は後回しにした
  - ユースケースの interface はクリーンアーキテクチャの Input Port、実装は Interactor にあたる
  - 名前は interface に `Interface` を付け、実装には何も付けない。DTO は `XxxRequestDto` / `TaskResponseDto`
  - ユースケースの入出力は DTO にして、domain の `Task` を外に漏らさない
  - リポジトリの interface は domain に置き、ユースケースはそれをコンストラクタで受け取る
  - タイトル必須のチェックはユースケースに書いた（DDD 編で entity に移す前の状態）
  - 本来ユースケースは結果を Output Port（Presenter）に渡すが、今回は return で返す簡略形にした。Presenter は後回し
- 残った疑問: エラーがすべてただの `Error` なので、コントローラーで 400 と 404 を区別できない（専用のエラークラスは後回し）

## 2026-11-30 Prisma の Task モデルを作った
- 作ったもの: `prisma/schema.prisma` に `enum TaskStatus` と `model Task`（id / title / status / createdAt / updatedAt）。マイグレーション `add_task` で SQLite にテーブルを作成
- 自分の最初の説明: スキーマは DB に保存するテーブルの定義で、domain の Task（アプリの中での Task の定義）とは別物。カラムは domain と同じ、status は enum でデフォルト todo、id はアプリが uuid で渡す、使ってよいのはリポジトリ
- 指摘されて直したこと / 学んだこと:
  - デフォルト値（status の todo、createdAt の now()）は付けない。「新しいタスクは todo から始まる」は domain（`Task.create`）のルールで、DB にも書くとルールが 2 か所に分かれる
  - Prisma の `TaskStatus` と domain の `TaskStatus` は別の型。domain が Prisma を import すると依存の向きが逆になるので、変換は adapter 層で行う
  - 「repository 層」という層はない。リポジトリの実装は adapter 層に置く（infrastructure は DB や Express そのもの、adapter は内側と外側をつなぐ変換係）
  - SQLite には enum 型がないので、生成された SQL では status は TEXT になる。値のチェックは Prisma 側が行う
- 残った疑問: adapter のリポジトリが infrastructure の Prisma クライアントを import すると依存の向きが逆になる。どうやって受け取るか（次回）

## 2026-11-30 Prisma のリポジトリ実装を作った
- 作ったもの: `src/adapter/repository/taskRepository.ts`（`TaskRepository implements TaskRepositoryInterface`）。`findAll` / `findById` / `save`（upsert）と、DB の行を domain の Task に戻す `toDomain`
- 自分の最初の説明: domain の interface を実装して DB とやり取りする。adapter/repository に置く。PrismaClient はコンストラクタで受け取る。DB から戻すときは `Task.create` を使う
- 指摘されて直したこと / 学んだこと:
  - PrismaClient をコンストラクタで受け取れば、adapter が infrastructure の `prismaClient.ts` を import しなくて済み、依存の向きが保たれる（前回の疑問の答え）。実物を作って渡すのは組み立て役
  - DB から戻すときに `Task.create` を使うと、完了したタスクも todo に戻り、日時も今にリセットされてしまう。保存済みのものを戻すのは `new Task(...)`、新しく作るのが `Task.create`
  - `save` は Prisma の `upsert` で追加と更新を 1 回で行う。更新では `createdAt` を書き換えない
  - Prisma が生成する型も `Task` という名前なので、domain の `Task` とぶつかる。`TaskRow` という別名で読み込んだ
  - DI（外で new したものをコンストラクタでもらう）と依存性逆転（もらう型を内側の interface にする）は別物。`CreateTaskUseCase` は両方、`TaskRepository` は DI だけ
- 残った疑問: なし

## 2026-11-30 コントローラーを作った
- 作ったもの: `src/adapter/controllers/` にユースケースごとのコントローラー 4 つ（`GetTasksController` / `CreateTaskController` / `MoveTaskController` / `RenameTaskController`）。エンドポイントは `GET /tasks`、`POST /tasks`、`PATCH /tasks/:id/status`、`PATCH /tasks/:id/title`。あわせて Move / Rename のユースケースを、見つからないとき `null` を返す形に変更
- 自分の最初の説明: 処理を分岐させるもの。エラーハンドリングをして、正常なら 200 を返す。adapter/controllers にユースケースごとに分けて置く。コンストラクタで Express を受け取り、値は URL のパスから取り出す。クライアントのせいなら 400、サーバーのせいなら 500 台
- 指摘されて直したこと / 学んだこと:
  - 振り分けはルーティングの仕事。コントローラーの本質は変換係（HTTP リクエスト → RequestDto → ユースケース → ResponseDto → HTTP レスポンス）。リポジトリ（Prisma の行 ↔ Task）と同じく変換係なので adapter にある
  - コンストラクタで受け取るのは Express ではなくユースケース（interface の型で）。`Request` / `Response` はリクエストごとに変わるので `handle` の引数で受け取る
  - id は URL のパス、変える内容は body。作成成功は 201
  - body は外から何でも送れて、TypeScript の型は実行時には守ってくれない。形のチェック（400）はコントローラーの仕事
  - 「id が存在しない」は body を見ても分からず、DB を見たユースケースしか知らない。ユースケースは `null` を返し、404 にするかはコントローラーが決める（null そのものが意味を持つので、新しい DTO は要らない）
  - 空タイトルのチェックはコントローラーにも書いた。ルールが 2 か所にある状態で、DDD 編で直すネタ
- 残った疑問: なし

## 2026-12-06 ルーティングと依存の組み立てを作った
- 作ったもの: `src/infrastructure/web/app.ts` に組み立て（`prisma → TaskRepository → 4 つの UseCase → 4 つの Controller` を `new`）とルーティング（`GET /tasks` / `POST /tasks` / `PATCH /tasks/:id/status` / `PATCH /tasks/:id/title`）
- 自分の最初の説明: コンストラクタ注入に渡す実体を作る必要がある。ルーティングは API の振り分け。app.ts に全部書く。infrastructure は外部そのものなので Prisma クライアントなどを import してよい。リクエストを受け、内側を使ってレスポンスを組み立てて返す。エラーは app で扱う。組み立ては起動時に 1 回、リポジトリは 4 つのユースケースで共有
- 指摘されて直したこと / 学んだこと:
  - 組み立て役はクリーンアーキテクチャでいう Main（Composition Root）。全部の層の具体的なクラスを知っている唯一の場所で、だから他のファイルは interface だけ知っていればよい
  - import するのは Prisma クライアントだけでなく、adapter・application の具体クラス全部
  - 「起動時（組み立て）」と「リクエスト時（振り分け）」を分けて考える。リクエストを DTO に変えてレスポンスを作るのはコントローラーの仕事で、app は `handle(req, res)` に渡すだけ
  - エラーはすでにコントローラーの try/catch で 500 にしている。壊れた JSON など、コントローラーに届く前のエラー用のハンドラーは今回は入れなかった
  - リポジトリは状態を持たないので共有してよい
  - `handle` をそのまま渡すと `this` が失われるので、アロー関数で包んで呼ぶ
- 残った疑問: なし
