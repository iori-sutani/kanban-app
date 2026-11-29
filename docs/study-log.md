# 学習ログ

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
