import express from "express";
import { prisma } from "../database/prismaClient.js";
import { TaskRepository } from "../../adapter/repository/taskRepository.js";
import { GetTasksUseCase } from "../../application/usecases/getTasks/getTasksUseCase.js";
import { CreateTaskUseCase } from "../../application/usecases/createTask/createTaskUseCase.js";
import { MoveTaskUseCase } from "../../application/usecases/moveTask/moveTaskUseCase.js";
import { RenameTaskUseCase } from "../../application/usecases/renameTask/renameTaskUseCase.js";
import { GetTasksController } from "../../adapter/controllers/getTasksController.js";
import { CreateTaskController } from "../../adapter/controllers/createTaskController.js";
import { MoveTaskController } from "../../adapter/controllers/moveTaskController.js";
import { RenameTaskController } from "../../adapter/controllers/renameTaskController.js";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

// --- 組み立て（Composition Root）---
// 全部の層の具体的なクラスを知ってよいのは、いちばん外側のここだけ。
// 組み立てはリクエストごとに変わらないので、起動時に 1 回だけ行う。

// リポジトリは状態を持たないので、4 つのユースケースで 1 つを共有する
const taskRepository = new TaskRepository(prisma);

// ユースケースの引数の型は TaskRepositoryInterface。実物（TaskRepository）を渡すのはここ
const getTasksUseCase = new GetTasksUseCase(taskRepository);
const createTaskUseCase = new CreateTaskUseCase(taskRepository);
const moveTaskUseCase = new MoveTaskUseCase(taskRepository);
const renameTaskUseCase = new RenameTaskUseCase(taskRepository);

const getTasksController = new GetTasksController(getTasksUseCase);
const createTaskController = new CreateTaskController(createTaskUseCase);
const moveTaskController = new MoveTaskController(moveTaskUseCase);
const renameTaskController = new RenameTaskController(renameTaskUseCase);

// --- ルーティング ---
// メソッドとパスを見て、担当のコントローラーに req / res を渡すだけ。変換はコントローラーの仕事。
// handle をそのまま渡すと中の this が失われるので、アロー関数で包んで呼ぶ。
app.get("/tasks", (req, res) => getTasksController.handle(req, res));
app.post("/tasks", (req, res) => createTaskController.handle(req, res));
app.patch("/tasks/:id/status", (req, res) => moveTaskController.handle(req, res));
app.patch("/tasks/:id/title", (req, res) => renameTaskController.handle(req, res));

const PORT = process.env["PORT"] ?? 3000;

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
