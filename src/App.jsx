import { useRef, useState, useEffect } from "react";
import Column from "./components/Column";
import Item from "./components/Item";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import TaskDrawer from "./components/TaskDrawer";
import Dashboard from "./components/Dashboard";
import "./index.css";
import { DragDropProvider } from "@dnd-kit/react";
import { move } from "@dnd-kit/helpers";
import { Loader2, AlertCircle, Folder, Kanban } from "lucide-react";

function App() {
  const [todos, setTodos] = useState({ todo: [], doing: [], done: [] });
  const [columnOrder, setColumnOrder] = useState(["todo", "doing", "done"]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Multi-user Workspace State
  const [currentUser, setCurrentUser] = useState(() => {
    return localStorage.getItem("kanban-user") || null;
  });

  // UI state
  const [currentTab, setCurrentTab] = useState("board"); // "board" or "dashboard"
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState(null);

  const previousTodos = useRef(todos);

  // Fetch todos from API on load
  const fetchTodos = async (username = currentUser) => {
    if (!username) return;
    try {
      setLoading(true);
      const res = await fetch("/api/todos", {
        headers: {
          "x-username": username
        }
      });
      if (!res.ok) throw new Error("Không thể kết nối đến máy chủ");
      const data = await res.json();
      
      const grouped = { todo: [], doing: [], done: [] };
      
      // Auto-migrate from localStorage if database is empty and local data exists
      if (data.length === 0) {
        const savedData = localStorage.getItem(`kanban-data-${username}`) || localStorage.getItem("kanban-data");
        if (savedData) {
          const localTodos = JSON.parse(savedData);
          const flatLocal = [
            ...(localTodos.todo || []),
            ...(localTodos.doing || []),
            ...(localTodos.done || [])
          ];
          
          if (flatLocal.length > 0) {
            console.log("Phát hiện dữ liệu local, đang tự động đồng bộ lên database...");
            // Save all to database in parallel with username header
            await Promise.all(flatLocal.map(task => 
              fetch("/api/todos", {
                method: "POST",
                headers: { 
                  "Content-Type": "application/json",
                  "x-username": username
                },
                body: JSON.stringify({ ...task, username })
              }).catch(err => console.error("Error migrating task:", err))
            ));
            
            // Re-fetch to get correct backend-initialized state
            const freshRes = await fetch("/api/todos", {
              headers: { "x-username": username }
            });
            if (freshRes.ok) {
              const freshData = await freshRes.json();
              freshData.forEach((task) => {
                const status = task.status || "todo";
                if (grouped[status]) {
                  grouped[status].push(task);
                } else {
                  grouped.todo.push(task);
                }
              });
              setTodos(grouped);
              setError(null);
              return;
            }
          }
        }
      }

      data.forEach((task) => {
        const status = task.status || "todo";
        if (grouped[status]) {
          grouped[status].push(task);
        } else {
          grouped.todo.push(task);
        }
      });
      setTodos(grouped);
      setError(null);
    } catch (err) {
      console.error("Lỗi khi fetch todos:", err);
      setError("Không thể đồng bộ với server. Đang dùng dữ liệu Local Storage.");
      
      // Fallback to localStorage scoped to username
      const savedData = localStorage.getItem(`kanban-data-${username}`);
      if (savedData) {
        setTodos(JSON.parse(savedData));
      } else {
        setTodos({ todo: [], doing: [], done: [] });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchTodos(currentUser);
    }
  }, [currentUser]);

  // Save to localStorage as backup whenever todos change
  useEffect(() => {
    if (currentUser && Object.keys(todos).some(k => todos[k].length > 0)) {
      localStorage.setItem(`kanban-data-${currentUser}`, JSON.stringify(todos));
    }
  }, [todos, currentUser]);

  // Helper to extract unique categories
  const getExistingCategories = () => {
    const categories = new Set();
    Object.values(todos).forEach((list) => {
      list.forEach((task) => {
        if (task.category) categories.add(task.category);
      });
    });
    return Array.from(categories);
  };

  // Time-filtering helper
  const filterByTime = (taskDateStr, filter) => {
    if (filter === "all" || !taskDateStr) return true;
    const taskDate = new Date(taskDateStr);
    const now = new Date();
    
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (filter === "day") {
      return taskDate >= startOfToday;
    }
    if (filter === "week") {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      const startOfWeek = new Date(now.setDate(diff));
      startOfWeek.setHours(0, 0, 0, 0);
      return taskDate >= startOfWeek;
    }
    if (filter === "month") {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return taskDate >= startOfMonth;
    }
    if (filter === "quarter") {
      const currentQuarter = Math.floor(now.getMonth() / 3);
      const startOfQuarter = new Date(now.getFullYear(), currentQuarter * 3, 1);
      return taskDate >= startOfQuarter;
    }
    if (filter === "year") {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      return taskDate >= startOfYear;
    }
    return true;
  };

  // Perform search & category & time filtering
  const getFilteredTodos = () => {
    const filtered = { todo: [], doing: [], done: [] };
    
    Object.keys(todos).forEach((status) => {
      filtered[status] = todos[status].filter((task) => {
        // Category filter
        if (selectedCategory && task.category !== selectedCategory) {
          return false;
        }
        
        // Time filter
        if (!filterByTime(task.created_at, timeFilter)) {
          return false;
        }
        
        // Search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const titleMatch = (task.title || "").toLowerCase().includes(q);
          const contentMatch = (task.content || "").toLowerCase().includes(q);
          const noteMatch = (task.note || "").toLowerCase().includes(q);
          const categoryMatch = (task.category || "").toLowerCase().includes(q);
          return titleMatch || contentMatch || noteMatch || categoryMatch;
        }
        
        return true;
      });
    });
    
    return filtered;
  };

  const filteredTodos = getFilteredTodos();

  // API Call to Save/Update Task
  const handleSaveTask = async (task) => {
    const taskWithUser = { ...task, username: currentUser };

    // Optimistically update local state first
    setTodos((prev) => {
      const newTodos = { ...prev };
      const oldColumn = selectedTask?.status;
      const newColumn = taskWithUser.status;

      // Remove from old column if editing and column changed
      if (oldColumn && oldColumn !== newColumn) {
        newTodos[oldColumn] = newTodos[oldColumn].filter((t) => t.id !== taskWithUser.id);
      }

      // Add or update in new column
      const colList = newTodos[newColumn] || [];
      const exists = colList.some((t) => t.id === taskWithUser.id);
      
      if (exists) {
        newTodos[newColumn] = colList.map((t) => (t.id === taskWithUser.id ? taskWithUser : t));
      } else {
        newTodos[newColumn] = [taskWithUser, ...colList];
      }

      return newTodos;
    });

    setIsDrawerOpen(false);

    // Call API in the background
    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-username": currentUser
        },
        body: JSON.stringify(taskWithUser),
      });
      if (!res.ok) throw new Error("Không thể lưu task trên database");
      
      // Update state with server data to ensure synced timestamps
      const savedTask = await res.json();
      setTodos((prev) => {
        const next = { ...prev };
        const col = savedTask.status;
        next[col] = next[col].map((t) => (t.id === savedTask.id ? savedTask : t));
        return next;
      });
    } catch (err) {
      console.error(err);
      alert("Lỗi kết nối database. Task đã được lưu tạm ở máy.");
    }
  };

  // API Call to Delete Task
  const handleDeleteTask = async (taskId, column) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa task này?")) return;

    // Optimistically update local state
    setTodos((prev) => ({
      ...prev,
      [column]: prev[column].filter((t) => t.id !== taskId),
    }));
    setIsDrawerOpen(false);

    try {
      const res = await fetch(`/api/todos/${taskId}`, {
        method: "DELETE",
        headers: {
          "x-username": currentUser
        }
      });
      if (!res.ok) throw new Error("Lỗi khi xóa task ở database");
    } catch (err) {
      console.error(err);
      alert("Không thể xóa trên database. Task đã được xóa tạm ở máy.");
    }
  };

  const handleItemClick = (task) => {
    setSelectedTask(task);
    setIsDrawerOpen(true);
  };

  const handleOpenAddDrawer = () => {
    setSelectedTask(null);
    setIsDrawerOpen(true);
  };

  const handleDragEnd = async (event) => {
    const { source } = event.operation;
    if (event.canceled) {
      setTodos(previousTodos.current);
      return;
    }
    if (source.type === "column") {
      setColumnOrder((columns) => move(columns, event));
      return;
    }

    // Sync status change to backend if moved
    const draggedId = source.id;
    let foundTask = null;
    let oldStatus = null;
    let newStatus = null;

    for (const col in previousTodos.current) {
      const t = previousTodos.current[col].find((x) => x.id === draggedId);
      if (t) {
        foundTask = t;
        oldStatus = col;
        break;
      }
    }

    for (const col in todos) {
      const t = todos[col].find((x) => x.id === draggedId);
      if (t) {
        newStatus = col;
        break;
      }
    }

    if (foundTask && oldStatus && newStatus && oldStatus !== newStatus) {
      const now = new Date().toISOString();
      const updatedLogs = [
        ...(foundTask.logs || []),
        {
          time: now,
          action: `Đổi trạng thái từ ${oldStatus.toUpperCase()} sang ${newStatus.toUpperCase()}`,
        },
      ];

      const updatedTask = {
        ...foundTask,
        status: newStatus,
        logs: updatedLogs,
        updated_at: now,
        username: currentUser
      };

      // Save to database
      try {
        await fetch("/api/todos", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "x-username": currentUser
          },
          body: JSON.stringify(updatedTask),
        });
      } catch (err) {
        console.error("Lỗi khi lưu trạng thái kéo thả:", err);
      }
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const nameInput = e.target.elements.workspaceName.value.trim();
    if (nameInput) {
      localStorage.setItem("kanban-user", nameInput);
      setCurrentUser(nameInput);
    }
  };

  if (!currentUser) {
    return (
      <div className="login-overlay">
        <div className="login-card">
          <div className="login-logo">
            <Kanban className="login-logo-icon" />
            <span className="login-logo-text">An-tigravity</span>
          </div>
          <h2>Không gian làm việc</h2>
          <p>Nhập tên tài khoản hoặc tên dự án của bạn để bắt đầu sắp xếp và theo dõi công việc.</p>
          <form className="login-form" onSubmit={handleLoginSubmit}>
            <div className="login-input-wrapper">
              <Folder className="login-input-icon" size={18} />
              <input
                type="text"
                name="workspaceName"
                className="login-input"
                placeholder="Tên tài khoản hoặc dự án..."
                required
                autoComplete="off"
              />
            </div>
            <button type="submit" className="login-button">
              <span>Bắt đầu làm việc</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`app-wrapper ${isSidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        todos={todos}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        onOpenAddDrawer={handleOpenAddDrawer}
        currentUser={currentUser}
        setCurrentUser={setCurrentUser}
      />

      <div className="main-content-area">
        <Header
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          timeFilter={timeFilter}
          setTimeFilter={setTimeFilter}
          onOpenAddDrawer={handleOpenAddDrawer}
          currentTab={currentTab}
        />

        <main className="page-body">
          {error && (
            <div className="alert-banner">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="loading-state">
              <Loader2 size={36} className="animate-spin text-blue-600" />
              <p>Đang tải dữ liệu công việc...</p>
            </div>
          ) : currentTab === "dashboard" ? (
            <Dashboard todos={todos} />
          ) : (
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
              onDragEnd={handleDragEnd}
            >
              <div className="todo-table">
                {columnOrder.map((column, columnIndex) => (
                  <Column key={column} id={column} index={columnIndex} title={column}>
                    {filteredTodos[column].map((task, index) => (
                      <Item
                        key={task.id}
                        id={task.id}
                        index={index}
                        task={task}
                        column={column}
                        onClick={() => handleItemClick(task)}
                      />
                    ))}
                  </Column>
                ))}
              </div>
            </DragDropProvider>
          )}
        </main>
      </div>

      <TaskDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        task={selectedTask}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        existingCategories={getExistingCategories()}
      />
    </div>
  );
}

export default App;
