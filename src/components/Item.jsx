// components/Item.jsx
import React from "react";
import { useSortable } from "@dnd-kit/react/sortable";

const Item = ({ id, index, task, column, onClick }) => {
  // Nhận thêm props onClick
  const { ref, isDragging } = useSortable({
    id,
    index,
    type: "item",
    accept: "item",
    group: column,
    data: { ...task, type: "item" },
  });

  return (
    <div
      className={`todo-item ${isDragging ? "item-dragging" : ""}`}
      ref={ref}
      onClick={onClick} // Gắn sự kiện mở modal
    >
      <div className="item-header">
        <h4>{task.title}</h4>
        <span className={`status-badge badge-${task.status}`}>
          {task.status}
        </span>
      </div>
      <p className="item-content">{task.content}</p>
      {task.description && <p className="item-desc">{task.description}</p>}
    </div>
  );
};

export default Item;
