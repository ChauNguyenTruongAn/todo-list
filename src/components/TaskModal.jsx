// components/TaskModal.jsx
import React, { useState, useEffect } from "react";

const TaskModal = ({ task, isOpen, onClose, onSave, onDelete }) => {
  // Tạo state cục bộ để quản lý dữ liệu đang chỉnh sửa
  const [editTask, setEditTask] = useState(task);

  // Cập nhật lại dữ liệu mỗi khi task được chọn thay đổi
  useEffect(() => {
    setEditTask(task);
  }, [task]);

  if (!isOpen || !task) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEditTask((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(editTask);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Chi tiết Task</h2>
          <button className="btn-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Tiêu đề:</label>
            <input
              type="text"
              name="title"
              value={editTask?.title || ""}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Trạng thái:</label>
            <select
              name="status"
              value={editTask?.status || "todo"}
              onChange={handleChange}
            >
              <option value="todo">TODO</option>
              <option value="doing">DOING</option>
              <option value="done">DONE</option>
            </select>
          </div>

          <div className="form-group">
            <label>Nội dung chi tiết:</label>
            <textarea
              name="content"
              value={editTask?.content || ""}
              onChange={handleChange}
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Mô tả thêm (Deadline, note...):</label>
            <input
              type="text"
              name="description"
              value={editTask?.description || ""}
              onChange={handleChange}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-delete"
              onClick={() => onDelete(task.id, task.status)}
            >
              Xóa Task
            </button>
            <div className="action-right">
              <button type="button" className="btn-cancel" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="btn-save">
                Lưu thay đổi
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
