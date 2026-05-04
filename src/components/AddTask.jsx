import React, { useState } from "react";

const AddTask = ({ onAdd }) => {
  const [task, setTask] = useState({ title: "", content: "", description: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!task.title.trim()) return;

    onAdd({
      id: `task-${Date.now()}`,
      ...task,
      status: "todo",
    });
    setTask({ title: "", content: "", description: "" }); // Reset form
  };

  return (
    <form className="add-task-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Tiêu đề task..."
        value={task.title}
        onChange={(e) => setTask({ ...task, title: e.target.value })}
        required
      />
      <input
        type="text"
        placeholder="Nội dung chính..."
        value={task.content}
        onChange={(e) => setTask({ ...task, content: e.target.value })}
      />
      <input
        type="text"
        placeholder="Mô tả thêm (VD: deadline)..."
        value={task.description}
        onChange={(e) => setTask({ ...task, description: e.target.value })}
      />
      <button type="submit">+ Thêm Task</button>
    </form>
  );
};

export default AddTask;
