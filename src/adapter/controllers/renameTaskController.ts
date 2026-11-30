import type { Request, Response } from "express";
import type { RenameTaskRequestDto } from "../../application/dto/renameTaskRequestDto.js";
import type { RenameTaskUseCaseInterface } from "../../application/usecases/renameTask/renameTaskUseCaseInterface.js";

// PATCH /tasks/:id/title  body: { title }
export class RenameTaskController {
  constructor(private readonly useCase: RenameTaskUseCaseInterface) {}

  async handle(req: Request<{ id: string }>, res: Response): Promise<void> {
    const title: unknown = req.body?.title;
    // 空チェックはユースケースにもある（ルールが 2 か所にある状態。DDD 編で直す）
    if (typeof title !== "string" || title.trim() === "") {
      res.status(400).json({ message: "title は空でない文字列で指定してください" });
      return;
    }

    try {
      const request: RenameTaskRequestDto = { id: req.params.id, title };
      const task = await this.useCase.execute(request);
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
