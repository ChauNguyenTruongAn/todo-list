import React from "react";
import { Search, Calendar, Plus, Clock } from "lucide-react";

const Header = ({ 
  searchQuery, 
  setSearchQuery, 
  timeFilter, 
  setTimeFilter, 
  onOpenAddDrawer,
  currentTab
}) => {
  const timeFilters = [
    { id: "all", label: "Tất cả" },
    { id: "day", label: "Hôm nay" },
    { id: "week", label: "Tuần này" },
    { id: "month", label: "Tháng này" },
    { id: "quarter", label: "Quý này" },
    { id: "year", label: "Năm này" }
  ];

  return (
    <header className="app-header">
      <div className="header-left">
        <h1 className="header-title">
          {currentTab === "board" ? "Dám nghĩ, dám làm" : "Thống kê cá nhân"}
        </h1>
        {currentTab === "board" && (
          <div className="search-container">
            <Search className="search-icon" size={16} />
            <input
              type="text"
              placeholder="Tìm kiếm công việc, category, note..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
        )}
      </div>

      <div className="header-right">
        {currentTab === "board" && (
          <div className="time-filter-container">
            <Clock size={16} className="clock-icon" />
            <div className="time-filter-tabs">
              {timeFilters.map((filter) => (
                <button
                  key={filter.id}
                  className={`time-filter-tab ${timeFilter === filter.id ? "active" : ""}`}
                  onClick={() => setTimeFilter(filter.id)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <button className="add-task-btn-header" onClick={onOpenAddDrawer}>
          <Plus size={16} />
          <span>Thêm Task</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
