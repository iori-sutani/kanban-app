import type { Request, Response } from "express";
import type { MoveTaskRequestDto } from "../../application/dto/moveTaskRequestDto.js";
import type { MoveTaskUseCaseInterface } from "../../application/usecases/moveTask/moveTaskUseCaseInterface.js";
import { TASK_STATUSES, type TaskStatus } from "../../domain/taskStatus.js";

const isTaskStatus = (value: unknown): value is TaskStatus =>
  typeof value === "string" && (TASK_STATUSES as readonly string[]).includes(value);

// PATCH /tasks/:id/status  body: { status }
export class MoveTaskController {
  constructor(private readonly useCase: MoveTaskUseCaseInterface) {}

  async handle(req: Request<{ id: string }>, res: Response): Promise<void> {
    const status: unknown = req.body?.status;
    if (!isTaskStatus(status)) {
      res.status(400).json({ message: `status は ${TASK_STATUSES.join(" / ")} のいずれかで指定してください` });
      return;
    }

    try {
      const request: MoveTaskRequestDto = { id: req.params.id, status };
      const task = await this.useCase.execute(request);
      // 存在しない id かどうかは DB を見たユースケースしか知らない。null なら 404
      if (task === null) {
        res.status(404).json({ message: "タスクが見つかりません" });
        return;
      }
      res.status(200).json(task);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "サーバーエラーが発生しました" });
    }
  }
}
