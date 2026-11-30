import type { Request, Response } from "express";
import type { CreateTaskRequestDto } from "../../application/dto/createTaskRequestDto.js";
import type { CreateTaskUseCaseInterface } from "../../application/usecases/createTask/createTaskUseCaseInterface.js";

// POST /tasks  body: { title }
export class CreateTaskController {
  constructor(private readonly useCase: CreateTaskUseCaseInterface) {}

  async handle(req: Request, res: Response): Promise<void> {
    // body は外から何でも送れるので、DTO に変換する前に形を確かめる
    const title: unknown = req.body?.title;
    // 空チェックはユースケースにもある（ルールが 2 か所にある状態。DDD 編で直す）
    if (typeof title !== "string" || title.trim() === "") {
      res.status(400).json({ message: "title は空でない文字列で指定してください" });
      return;
    }

    try {
      const request: CreateTaskRequestDto = { title };
      const task = await this.useCase.execute(request);
      res.status(201).json(task); // 新しく作ったので 201 Created
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "サーバーエラーが発生しました" });
    }
  }
}
