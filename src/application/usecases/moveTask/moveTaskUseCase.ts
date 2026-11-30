import type { TaskRepositoryInterface } from "../../../domain/taskRepositoryInterface.js";
import type { MoveTaskRequestDto } from "../../dto/moveTaskRequestDto.js";
import { toTaskResponseDto, type TaskResponseDto } from "../../dto/taskResponseDto.js";
import type { MoveTaskUseCaseInterface } from "./moveTaskUseCaseInterface.js";

export class MoveTaskUseCase implements MoveTaskUseCaseInterface {
  constructor(private readonly taskRepository: TaskRepositoryInterface) {}

  async execute(request: MoveTaskRequestDto): Promise<TaskResponseDto | null> {
    const task = await this.taskRepository.findById(request.id);
    // 見つからないことはエラーではなく null で伝える（404 にするかはコントローラーが決める）
    if (!task) return null;

    task.changeStatus(request.status);
    await this.taskRepository.save(task);
    return toTaskResponseDto(task);
  }
}
