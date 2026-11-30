import type { Request, Response } from "express";
import type { GetTasksUseCaseInterface } from "../../application/usecases/getTasks/getTasksUseCaseInterface.js";

// GET /tasks
export class GetTasksController {
  // 具体的なクラスではなく interface で受け取る（DI + 依存性逆転）
  constructor(private readonly useCase: GetTasksUseCaseInterface) {}

  async handle(_req: Request, res: Response): Promise<void> {
    try {
      const tasks = await this.useCase.execute();
      res.status(200).json(tasks);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "サーバーエラーが発生しました" });
    }
  }
}
