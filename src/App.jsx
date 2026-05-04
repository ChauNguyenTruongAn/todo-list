import { useRef, useState, useEffect } from "react";
import Column from "./components/Column";
import Item from "./components/Item";
import AddTask from "./components/AddTask";
import TaskModal from "./components/TaskModal";
import "./index.css";
import { DragDropProvider } from "@dnd-kit/react";
import { move } from "@dnd-kit/helpers";

function App() {
  const [todos, setTodos] = useState(() => {
    const savedData = localStorage.getItem("kanban-data");
    return savedData
      ? JSON.parse(savedData)
      : { todo: [], doing: [], done: [] };
  });

  const [columnOrder, setColumnOrder] = useState(() => Object.keys(todos));
  const previousTodos = useRef(todos);

  // State quản lý Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    localStorage.setItem("kanban-data", JSON.stringify(todos));
  }, [todos]);

  const handleAddTask = (newTask) => {
    setTodos((prev) => ({ ...prev, todo: [newTask, ...prev.todo] }));
  };

  // Hàm mở Modal
  const handleItemClick = (task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  // Hàm lưu task (có xử lý chuyển cột nếu User đổi status trong select box)
  const handleUpdateTask = (updatedTask) => {
    setTodos((prev) => {
      const newTodos = { ...prev };
      const oldColumn = selectedTask.status;
      const newColumn = updatedTask.status;

      if (oldColumn === newColumn) {
        // Nếu không đổi cột, chỉ cần update data tại cột cũ
        newTodos[oldColumn] = newTodos[oldColumn].map((t) =>
          t.id === updatedTask.id ? updatedTask : t,
        );
      } else {
        // Nếu đổi cột, xóa ở cột cũ và thêm lên đầu cột mới
        newTodos[oldColumn] = newTodos[oldColumn].filter(
          (t) => t.id !== updatedTask.id,
        );
        newTodos[newColumn] = [updatedTask, ...newTodos[newColumn]];
      }
      return newTodos;
    });
    setIsModalOpen(false);
  };

  // Hàm xóa task
  const handleDeleteTask = (taskId, column) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa task này?")) return;

    setTodos((prev) => ({
      ...prev,
      [column]: prev[column].filter((t) => t.id !== taskId),
    }));
    setIsModalOpen(false);
  };

  return (
    <div className="app-container">
      <h1 className="board-title">Dám nghĩ, dám làm</h1>
      <AddTask onAdd={handleAddTask} />

      {/* Render Modal */}
      <TaskModal
        isOpen={isModalOpen}
        task={selectedTask}
        onClose={() => setIsModalOpen(false)}
        onSave={handleUpdateTask}
        onDelete={handleDeleteTask}
      />

      <DragDropProvider
        onDragStart={() => {
          previousTodos.current = todos;
        }}
        onDragOver={(event) => {
          const { source } = event.operation;
          if (source?.type === "column") return;
          setTodos((prevTodos) => {
            const nextTodos = move(prevTodos, event);
            const syncedTodos = {};
            for (const col in nextTodos) {
              syncedTodos[col] = nextTodos[col].map((task) => ({
                ...task,
                status: col,
              }));
            }
            return syncedTodos;
          });
        }}
        onDragEnd={(event) => {
          const { source } = event.operation;
          if (event.canceled) {
            setTodos(previousTodos.current);
            return;
          }
          if (source.type === "column") {
            setColumnOrder((columns) => move(columns, event));
          }
        }}
      >
        <div className="todo-table">
          {columnOrder.map((column, columnIndex) => (
            <Column key={column} id={column} index={columnIndex} title={column}>
              {todos[column].map((task, index) => (
                <Item
                  key={task.id}
                  id={task.id}
                  index={index}
                  task={task}
                  column={column}
                  onClick={() => handleItemClick(task)} // Truyền sự kiện click xuống Item
                />
              ))}
            </Column>
          ))}
        </div>
      </DragDropProvider>
    </div>
  );
}

export default App;
