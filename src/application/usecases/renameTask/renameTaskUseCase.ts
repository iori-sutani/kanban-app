import type { TaskRepositoryInterface } from "../../../domain/taskRepositoryInterface.js";
import type { RenameTaskRequestDto } from "../../dto/renameTaskRequestDto.js";
import { toTaskResponseDto, type TaskResponseDto } from "../../dto/taskResponseDto.js";
import type { RenameTaskUseCaseInterface } from "./renameTaskUseCaseInterface.js";

export class RenameTaskUseCase implements RenameTaskUseCaseInterface {
  constructor(private readonly taskRepository: TaskRepositoryInterface) {}

  async execute(request: RenameTaskRequestDto): Promise<TaskResponseDto | null> {
    if (request.title.trim() === "") throw new Error("タイトルは必須です");

    const task = await this.taskRepository.findById(request.id);
    // 見つからないことはエラーではなく null で伝える（404 にするかはコントローラーが決める）
    if (!task) return null;

    task.rename(request.title);
    await this.taskRepository.save(task);
    return toTaskResponseDto(task);
  }
}
