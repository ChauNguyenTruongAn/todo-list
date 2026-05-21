import React, { useState, useEffect, useRef } from "react";
import { 
  X, 
  Save, 
  Trash2, 
  Calendar, 
  AlertTriangle, 
  Tag, 
  CheckSquare, 
  Plus, 
  FileText,
  Clock
} from "lucide-react";

const TaskDrawer = ({ 
  isOpen, 
  onClose, 
  task, 
  onSave, 
  onDelete, 
  existingCategories = [] 
}) => {
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("Chung");
  const [content, setContent] = useState("");
  const [note, setNote] = useState("");
  const [steps, setSteps] = useState("");
  const [showCategorySuggestions, setShowCategorySuggestions] = useState(false);
  const [activeStepTab, setActiveStepTab] = useState("preview"); // "edit" or "preview"

  const suggestionRef = useRef(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setStatus(task.status || "todo");
      setPriority(task.priority || "medium");
      setCategory(task.category || "Chung");
      setContent(task.content || "");
      setNote(task.note || "");
      setSteps(task.steps || "");
    } else {
      // Reset for new task
      setTitle("");
      setStatus("todo");
      setPriority("medium");
      setCategory("Chung");
      setContent("");
      setNote("");
      setSteps("");
    }
  }, [task, isOpen]);

  // Handle click outside category suggestions to close
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target)) {
        setShowCategorySuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const isNew = !task;
    const now = new Date().toISOString();

    const taskLogs = task?.logs || [];
    const newLogs = [...taskLogs];

    if (isNew) {
      newLogs.push({
        time: now,
        action: "Tạo công việc"
      });
    } else {
      // Log field changes
      if (task.status !== status) {
        newLogs.push({
          time: now,
          action: `Đổi trạng thái từ ${task.status.toUpperCase()} sang ${status.toUpperCase()}`
        });
      }
      if (task.priority !== priority) {
        newLogs.push({
          time: now,
          action: `Thay đổi độ ưu tiên từ ${task.priority.toUpperCase()} sang ${priority.toUpperCase()}`
        });
      }
      if (task.category !== category) {
        newLogs.push({
          time: now,
          action: `Thay đổi danh mục từ "${task.category}" sang "${category}"`
        });
      }
    }

    const updatedTask = {
      id: task?.id || `task-${Date.now()}`,
      title: title.trim(),
      status,
      priority,
      category: category.trim() || "Chung",
      content: content.trim(),
      note: note.trim(),
      steps,
      logs: newLogs,
      created_at: task?.created_at || now,
      updated_at: now
    };

    onSave(updatedTask);
  };

  // Helper to parse steps from markdown
  const parseMarkdownSteps = (mdText) => {
    if (!mdText) return [];
    const lines = mdText.split("\n");
    return lines.map((line, index) => {
      const match = line.match(/^(\s*)-\s*\[([ xX])\]\s*(.*)$/);
      if (match) {
        return {
          isChecklist: true,
          checked: match[2].toLowerCase() === "x",
          text: match[3],
          indent: match[1],
          originalLine: line,
          lineIndex: index
        };
      }
      return {
        isChecklist: false,
        text: line,
        lineIndex: index
      };
    });
  };

  const toggleChecklistStep = (lineIndex, isChecked) => {
    const lines = steps.split("\n");
    const line = lines[lineIndex];
    const match = line.match(/^(\s*)-\s*\[([ xX])\]\s*(.*)$/);
    if (match) {
      const newSymbol = isChecked ? "x" : " ";
      lines[lineIndex] = `${match[1]}- [${newSymbol}] ${match[3]}`;
      const newSteps = lines.join("\n");
      setSteps(newSteps);
      
      // If we are editing an existing task, save immediately for nice UX
      if (task) {
        const now = new Date().toISOString();
        const updatedTask = {
          ...task,
          title,
          status,
          priority,
          category,
          content,
          note,
          steps: newSteps,
          updated_at: now
        };
        onSave(updatedTask);
      }
    }
  };

  const addChecklistStep = () => {
    const newSteps = steps ? `${steps}\n- [ ] ` : "- [ ] ";
    setSteps(newSteps);
    setActiveStepTab("edit");
  };

  const filteredCategories = existingCategories.filter(cat => 
    cat.toLowerCase().includes(category.toLowerCase()) && cat !== category
  );

  const formatDate = (isoString) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  const parsedSteps = parseMarkdownSteps(steps);

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="drawer-content" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>{task ? "Chi tiết & Cập nhật Task" : "Tạo Task Mới"}</h2>
          <button className="btn-close-drawer" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="drawer-form">
          <div className="drawer-scrollable">
            {/* Title */}
            <div className="form-group-drawer">
              <label>Tiêu đề task:</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Viết script migrate database..."
                required
                className="input-drawer"
              />
            </div>

            {/* Status & Priority */}
            <div className="form-row">
              <div className="form-group-drawer flex-2">
                <label>Trạng thái:</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="select-drawer"
                >
                  <option value="todo">TODO</option>
                  <option value="doing">DOING</option>
                  <option value="done">DONE</option>
                </select>
              </div>

              <div className="form-group-drawer flex-1">
                <label>Độ ưu tiên:</label>
                <div className="priority-selector">
                  {["low", "medium", "high"].map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`priority-btn btn-${p} ${priority === p ? "active" : ""}`}
                      onClick={() => setPriority(p)}
                    >
                      {p === "low" && "Thấp"}
                      {p === "medium" && "Trung bình"}
                      {p === "high" && "Cao"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Category */}
            <div className="form-group-drawer" ref={suggestionRef}>
              <label>Danh mục (Category):</label>
              <div className="category-input-wrapper">
                <Tag size={16} className="category-icon-input" />
                <input
                  type="text"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setShowCategorySuggestions(true);
                  }}
                  onFocus={() => setShowCategorySuggestions(true)}
                  placeholder="Nhập hoặc chọn danh mục..."
                  className="input-drawer category-input"
                />
              </div>
              {showCategorySuggestions && filteredCategories.length > 0 && (
                <div className="category-suggestions">
                  {filteredCategories.map((cat) => (
                    <div
                      key={cat}
                      className="suggestion-item"
                      onClick={() => {
                        setCategory(cat);
                        setShowCategorySuggestions(false);
                      }}
                    >
                      {cat}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* General Info */}
            <div className="form-group-drawer">
              <label>Thông tin chung:</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Nội dung chính hoặc yêu cầu của task..."
                rows="3"
                className="textarea-drawer"
              />
            </div>

            {/* Steps (Markdown checklist) */}
            <div className="form-group-drawer">
              <div className="steps-header">
                <label>Các bước làm (Markdown Checklist):</label>
                <div className="steps-tabs">
                  <button
                    type="button"
                    className={`steps-tab-btn ${activeStepTab === "preview" ? "active" : ""}`}
                    onClick={() => setActiveStepTab("preview")}
                  >
                    Xem trước & Tương tác
                  </button>
                  <button
                    type="button"
                    className={`steps-tab-btn ${activeStepTab === "edit" ? "active" : ""}`}
                    onClick={() => setActiveStepTab("edit")}
                  >
                    Viết Markdown
                  </button>
                </div>
              </div>

              {activeStepTab === "edit" ? (
                <div className="steps-edit-container">
                  <textarea
                    value={steps}
                    onChange={(e) => setSteps(e.target.value)}
                    placeholder={`Sử dụng markdown checkbox:\n- [ ] Bước 1\n- [ ] Bước 2\n- [x] Bước đã hoàn thành`}
                    rows="6"
                    className="textarea-drawer steps-textarea"
                  />
                  <div className="steps-editor-tip">
                    <span>Mẹo: Dùng định dạng <code>- [ ] nội dung</code> để tạo checklist.</span>
                  </div>
                </div>
              ) : (
                <div className="steps-preview-container">
                  {parsedSteps.length === 0 ? (
                    <div className="no-steps-placeholder">
                      <p>Chưa có bước thực hiện nào.</p>
                      <button 
                        type="button" 
                        className="add-step-btn" 
                        onClick={addChecklistStep}
                      >
                        <Plus size={14} /> Thêm bước checklist đầu tiên
                      </button>
                    </div>
                  ) : (
                    <div className="steps-checklist-list">
                      {parsedSteps.map((step, idx) => {
                        if (step.isChecklist) {
                          return (
                            <label key={idx} className="step-checklist-item" style={{ paddingLeft: `${(step.indent.length || 0) * 10}px` }}>
                              <input
                                type="checkbox"
                                checked={step.checked}
                                onChange={(e) => toggleChecklistStep(step.lineIndex, e.target.checked)}
                              />
                              <span className={step.checked ? "checked-text" : ""}>
                                {step.text || <em className="text-gray-400">Trống</em>}
                              </span>
                            </label>
                          );
                        } else {
                          return (
                            <p key={idx} className="step-plain-text" style={{ paddingLeft: `${(step.indent?.length || 0) * 10}px` }}>
                              {step.text}
                            </p>
                          );
                        }
                      })}
                      <button 
                        type="button" 
                        className="add-step-btn-inline" 
                        onClick={addChecklistStep}
                      >
                        <Plus size={14} /> Thêm bước mới
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Note */}
            <div className="form-group-drawer">
              <label>Ghi chú (Note):</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú thêm về task..."
                rows="2"
                className="textarea-drawer"
              />
            </div>

            {/* Activity Logs (Timeline) */}
            {task && task.logs && task.logs.length > 0 && (
              <div className="form-group-drawer">
                <label className="logs-title">
                  <Clock size={14} /> Lịch sử hoạt động:
                </label>
                <div className="logs-timeline">
                  {task.logs.slice().reverse().map((log, idx) => (
                    <div key={idx} className="timeline-item">
                      <div className="timeline-dot"></div>
                      <div className="timeline-content">
                        <span className="timeline-time">{formatDate(log.time)}</span>
                        <p className="timeline-action">{log.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="drawer-actions">
            {task && (
              <button
                type="button"
                className="btn-delete-drawer"
                onClick={() => onDelete(task.id, task.status)}
              >
                <Trash2 size={16} />
                <span>Xóa Task</span>
              </button>
            )}
            <div className="drawer-actions-right">
              <button type="button" className="btn-cancel-drawer" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="btn-save-drawer">
                <Save size={16} />
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskDrawer;
