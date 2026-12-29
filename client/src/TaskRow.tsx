import { Pencil, Trash2, CircleDashed, CircleCheck, CircleDot } from 'lucide-react';
import { type Task, statuses, priorities } from './models';

type TaskRowProps = {
  task: Task;
  canEdit: boolean;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
};
export function TaskRow({ task, canEdit, onEdit, onDelete }: TaskRowProps) {
  const StatusIcon = { todo: CircleDashed, doing: CircleDot, done: CircleCheck }[
    task.status
  ];
  return (
    <div className="row">
      <span className="number">#{task.id}</span>
      <strong>{task.title}</strong>
      <span className={'status ' + task.status}>
        <StatusIcon />
        {statuses[task.status]}
      </span>
      <span className={'priority ' + task.priority}>
        <i aria-hidden="true">
          <b />
          <b />
          <b />
        </i>
        {priorities[task.priority]}
      </span>
      {canEdit && (
        <div className="tools">
          <button
            className="icon"
            title="Редактировать"
            aria-label={'Редактировать задачу ' + task.id}
            onClick={() => onEdit(task.id)}
          >
            <Pencil />
          </button>
          <button
            className="icon remove"
            title="Удалить"
            aria-label={'Удалить задачу ' + task.id}
            onClick={() => onDelete(task.id)}
          >
            <Trash2 />
          </button>
        </div>
      )}
    </div>
  );
}
