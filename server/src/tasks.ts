import { authenticate, requireAdmin } from './auth.js';
import { Router, type RequestHandler } from 'express';
import { db } from './db.js';
import { parseCreate, parseId, parsePatch } from './validation.js';
import type { Task } from './generated/prisma/client.js';

type ById<T> = RequestHandler<{ id: string }, T, unknown>;
export const tasksRouter = Router();

const listTasks: RequestHandler<object, Task[], unknown> = async (_req, res) => {
  res.json(await db.task.findMany({ orderBy: { id: 'asc' } }));
};

const findTask: ById<Task> = async (req, res) => {
  const id = parseId(req.params.id);
  res.json(await db.task.findUniqueOrThrow({ where: { id } }));
};

const createTask: RequestHandler<object, Task, unknown> = async (req, res) => {
  const data = parseCreate(req.body);
  const task = await db.task.create({ data });
  res
    .status(201)
    .location('/api/tasks/' + task.id)
    .json(task);
};

const updateTask: ById<Task> = async (req, res) => {
  const id = parseId(req.params.id);
  const data = parsePatch(req.body);
  res.json(await db.task.update({ where: { id }, data }));
};

const deleteTask: ById<void> = async (req, res) => {
  const id = parseId(req.params.id);
  await db.task.delete({ where: { id } });
  res.status(204).end();
};

tasksRouter.get('/', authenticate, listTasks);
tasksRouter.get('/:id', authenticate, findTask);
tasksRouter.post('/', authenticate, requireAdmin, createTask);
tasksRouter.patch('/:id', authenticate, requireAdmin, updateTask);
tasksRouter.delete('/:id', authenticate, requireAdmin, deleteTask);
