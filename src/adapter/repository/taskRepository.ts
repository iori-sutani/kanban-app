import { Task } from "../../domain/task.js";
import type { TaskRepositoryInterface } from "../../domain/taskRepositoryInterface.js";
import type { TaskStatus } from "../../domain/taskStatus.js";
// Prisma が生成した型。domain の Task と名前がぶつかるので、DB の行として別名で読み込む
import type { PrismaClient, Task as TaskRow } from "../../../generated/prisma/client.js";

export class TaskRepository implements TaskRepositoryInterface {
  // 実際のクライアントは外（組み立て役）から渡してもらう。
  // infrastructure の prismaClient.ts を import すると依存の向きが逆になるため
  constructor(private readonly prisma: PrismaClient) {}

  async findAll(): Promise<Task[]> {
    const rows = await this.prisma.task.findMany();
    return rows.map((row) => this.toDomain(row));
  }

  async findById(id: string): Promise<Task | null> {
    const row = await this.prisma.task.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  // 同じ id がなければ追加、あれば更新（upsert = update + insert）
  async save(task: Task): Promise<void> {
    await this.prisma.task.upsert({
      where: { id: task.id },
      create: {
        id: task.id,
        title: task.title,
        status: task.status,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      },
      // createdAt は作った日時なので更新しない
      update: {
        title: task.title,
        status: task.status,
        updatedAt: task.updatedAt,
      },
    });
  }

  // DB の行を domain の Task に戻す。
  // 保存済みのタスクを戻すので、status や日時を初期化してしまう Task.create ではなく new を使う
  private toDomain(row: TaskRow): Task {
    // Prisma の TaskStatus → domain の TaskStatus。今は値が同じなのでそのまま渡せる
    const status: TaskStatus = row.status;
    return new Task(row.id, row.title, status, row.createdAt, row.updatedAt);
  }
}
