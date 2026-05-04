import React from "react";
import { useDroppable } from "@dnd-kit/react";

const Column = ({ children, id, title }) => {
  const { ref, isOver } = useDroppable({
    id,
    data: { column: id, type: "column" },
  });

  const columnClass = `todo-column column-${id} ${isOver ? `is-over-${id}` : ""}`;

  return (
    <div className={columnClass} ref={ref}>
      <div className="column-header">
        <h3 className="column-title">{title.toUpperCase()}</h3>
        <span className="task-count">{children.length}</span>
      </div>
      <div className="column-content">{children}</div>
    </div>
  );
};

export default Column;
