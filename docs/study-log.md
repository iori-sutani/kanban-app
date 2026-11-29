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
