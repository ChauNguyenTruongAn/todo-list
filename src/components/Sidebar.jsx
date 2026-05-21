import React from "react";
import { 
  Kanban, 
  BarChart3, 
  ChevronLeft, 
  ChevronRight, 
  Folder, 
  Tag, 
  Activity,
  Plus,
  LogOut
} from "lucide-react";

const Sidebar = ({ 
  currentTab, 
  setCurrentTab, 
  isCollapsed, 
  setIsCollapsed, 
  todos, 
  selectedCategory, 
  setSelectedCategory,
  onOpenAddDrawer,
  currentUser,
  setCurrentUser
}) => {
  // Extract all categories and count tasks in each
  const getCategoryStats = () => {
    const stats = {};
    const flatTodos = [
      ...(todos.todo || []),
      ...(todos.doing || []),
      ...(todos.done || [])
    ];
    
    flatTodos.forEach(task => {
      const cat = task.category || "Chung";
      stats[cat] = (stats[cat] || 0) + 1;
    });

    return Object.entries(stats).map(([name, count]) => ({ name, count }));
  };

  const getInitials = (name) => {
    if (!name) return "";
    const parts = name.split(" ").filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const handleLogout = () => {
    if (window.confirm("Bạn có chắc muốn đăng xuất khỏi không gian làm việc này?")) {
      localStorage.removeItem("kanban-user");
      setCurrentUser(null);
    }
  };

  const categories = getCategoryStats();
  const totalTasks = [
    ...(todos.todo || []),
    ...(todos.doing || []),
    ...(todos.done || [])
  ].length;

  return (
    <aside className={`sidebar ${isCollapsed ? "collapsed" : ""}`}>
      <div className="sidebar-header">
        {!isCollapsed && (
          <div className="logo-container">
            <Kanban className="logo-icon" />
            <span className="logo-text">An-tigravity</span>
          </div>
        )}
        {isCollapsed && <Kanban className="logo-icon centered" />}
        <button 
          className="toggle-sidebar-btn" 
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <div className="sidebar-nav">
        <button 
          className={`nav-item ${currentTab === "board" ? "active" : ""}`}
          onClick={() => setCurrentTab("board")}
        >
          <Kanban size={18} />
          {!isCollapsed && <span>Bảng công việc</span>}
        </button>
        <button 
          className={`nav-item ${currentTab === "dashboard" ? "active" : ""}`}
          onClick={() => setCurrentTab("dashboard")}
        >
          <BarChart3 size={18} />
          {!isCollapsed && <span>Báo cáo & Thống kê</span>}
        </button>
      </div>

      {!isCollapsed && (
        <div className="sidebar-section">
          <div className="section-title-container">
            <span className="sidebar-section-title">Danh mục</span>
            <button className="add-quick-task-btn" onClick={onOpenAddDrawer} title="Thêm task mới">
              <Plus size={14} />
            </button>
          </div>
          
          <div className="category-list">
            <button 
              className={`category-item ${selectedCategory === null ? "active" : ""}`}
              onClick={() => setSelectedCategory(null)}
            >
              <Folder size={14} />
              <span className="category-name">Tất cả</span>
              <span className="category-count">{totalTasks}</span>
            </button>
            
            {categories.map(({ name, count }) => (
              <button 
                key={name}
                className={`category-item ${selectedCategory === name ? "active" : ""}`}
                onClick={() => setSelectedCategory(name)}
              >
                <Tag size={14} />
                <span className="category-name">{name}</span>
                <span className="category-count">{count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* User profile footer */}
      <div className="sidebar-profile">
        <div className="profile-avatar" title={currentUser}>
          {getInitials(currentUser)}
        </div>
        {!isCollapsed && (
          <div className="profile-details">
            <span className="profile-name">{currentUser}</span>
            <span className="profile-role">Workspace</span>
          </div>
        )}
        {!isCollapsed && (
          <button 
            className="btn-logout-sidebar" 
            onClick={handleLogout}
            title="Chuyển Workspace"
          >
            <LogOut size={16} />
          </button>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
