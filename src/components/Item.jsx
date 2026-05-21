import React from "react";
import { useSortable } from "@dnd-kit/react/sortable";
import { Calendar, Tag, CheckSquare, AlertTriangle } from "lucide-react";

const Item = ({ id, index, task, column, onClick }) => {
  const { ref, isDragging } = useSortable({
    id,
    index,
    type: "item",
    accept: "item",
    group: column,
    data: { ...task, type: "item" },
  });

  const getChecklistProgress = (mdText) => {
    if (!mdText) return null;
    const lines = mdText.split("\n");
    let total = 0;
    let completed = 0;
    lines.forEach(line => {
      const match = line.match(/^\s*-\s*\[([ xX])\]/);
      if (match) {
        total++;
        if (match[1].toLowerCase() === 'x') {
          completed++;
        }
      }
    });
    if (total === 0) return null;
    return { completed, total };
  };

  const progress = getChecklistProgress(task.steps);
  const priority = task.priority || "medium";

  const formatDate = (isoString) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}`;
  };

  return (
    <div
      className={`todo-item prio-${priority} ${isDragging ? "item-dragging" : ""}`}
      ref={ref}
      onClick={onClick}
    >
      <div className="item-header">
        <h4>{task.title}</h4>
        <span className={`priority-badge-dot badge-${priority}`} title={`Độ ưu tiên: ${priority.toUpperCase()}`}></span>
      </div>
      
      {task.content && <p className="item-content">{task.content}</p>}
      
      <div className="item-footer">
        <div className="footer-left">
          {task.category && (
            <span className="item-category-badge">
              <Tag size={10} />
              <span>{task.category}</span>
            </span>
          )}
          
          {progress && (
            <span className={`item-progress-badge ${progress.completed === progress.total ? "all-done" : ""}`}>
              <CheckSquare size={10} />
              <span>{progress.completed}/{progress.total}</span>
            </span>
          )}
        </div>
        
        <div className="footer-right">
          {task.created_at && (
            <span className="item-date">
              <Calendar size={10} />
              <span>{formatDate(task.created_at)}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default Item;
