import React from "react";
import { 
  CheckCircle2, 
  Circle, 
  TrendingUp, 
  Layers, 
  Inbox, 
  Clock, 
  Calendar,
  AlertTriangle
} from "lucide-react";

const Dashboard = ({ todos }) => {
  const flatTodos = [
    ...(todos.todo || []),
    ...(todos.doing || []),
    ...(todos.done || [])
  ];

  // 1. KPI Calculations
  const totalCount = flatTodos.length;
  const todoCount = (todos.todo || []).length;
  const doingCount = (todos.doing || []).length;
  const doneCount = (todos.done || []).length;
  const completionRate = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  // 2. Category Distribution
  const categoryCounts = {};
  flatTodos.forEach(task => {
    const cat = task.category || "Chung";
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });
  const sortedCategories = Object.entries(categoryCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5); // top 5

  // 3. Priority Distribution
  const priorityCounts = { low: 0, medium: 0, high: 0 };
  flatTodos.forEach(task => {
    const prio = (task.priority || "medium").toLowerCase();
    if (priorityCounts[prio] !== undefined) {
      priorityCounts[prio]++;
    }
  });

  // 4. Daily Completion & Creation Rate (Last 7 Days)
  const getDailyStats = () => {
    const stats = [];
    const now = new Date();
    
    // Generate last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateString = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const keyDate = d.toISOString().split("T")[0]; // YYYY-MM-DD
      
      stats.push({
        label: dateString,
        keyDate,
        created: 0,
        completed: 0
      });
    }

    flatTodos.forEach(task => {
      // Check created date
      if (task.created_at) {
        const createdKey = task.created_at.split("T")[0];
        const dayStat = stats.find(s => s.keyDate === createdKey);
        if (dayStat) {
          dayStat.created++;
        }
      }

      // Check completed date (if status is done)
      if (task.status === "done") {
        // Find completion log time
        let completedKey = null;
        if (task.logs && task.logs.length > 0) {
          // Find the last log that moved status to done
          const doneLog = task.logs.find(log => 
            log.action && log.action.toLowerCase().includes("sang done")
          );
          if (doneLog && doneLog.time) {
            completedKey = doneLog.time.split("T")[0];
          }
        }
        
        // Fallback to updated_at if no log found
        if (!completedKey && task.updated_at) {
          completedKey = task.updated_at.split("T")[0];
        } else if (!completedKey && task.created_at) {
          completedKey = task.created_at.split("T")[0];
        }

        if (completedKey) {
          const dayStat = stats.find(s => s.keyDate === completedKey);
          if (dayStat) {
            dayStat.completed++;
          }
        }
      }
    });

    return stats;
  };

  const dailyStats = getDailyStats();

  // SVG Chart rendering helper
  const renderSVGChart = () => {
    const width = 600;
    const height = 220;
    const paddingLeft = 40;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 30;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    // Find max value for Y-axis scale
    const maxVal = Math.max(
      ...dailyStats.map(s => Math.max(s.created, s.completed)),
      4 // minimum height scale
    );

    const getX = (index) => paddingLeft + (index / 6) * chartWidth;
    const getY = (val) => paddingTop + chartHeight - (val / maxVal) * chartHeight;

    // Draw grid lines
    const gridLines = [];
    const gridTicks = 4;
    for (let i = 0; i <= gridTicks; i++) {
      const val = Math.round((maxVal / gridTicks) * i);
      const y = getY(val);
      gridLines.push(
        <g key={`grid-${i}`}>
          <line 
            x1={paddingLeft} 
            y1={y} 
            x2={width - paddingRight} 
            y2={y} 
            stroke="#eef2f6" 
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text 
            x={paddingLeft - 8} 
            y={y + 4} 
            textAnchor="end" 
            fontSize="10" 
            fill="#94a3b8"
          >
            {val}
          </text>
        </g>
      );
    }

    // Build line path commands
    let createdPoints = "";
    let completedPoints = "";
    let createdAreaPoints = "";
    let completedAreaPoints = "";

    dailyStats.forEach((stat, idx) => {
      const x = getX(idx);
      const yCreated = getY(stat.created);
      const yCompleted = getY(stat.completed);

      if (idx === 0) {
        createdPoints = `M ${x} ${yCreated}`;
        completedPoints = `M ${x} ${yCompleted}`;
        createdAreaPoints = `M ${x} ${getY(0)} L ${x} ${yCreated}`;
        completedAreaPoints = `M ${x} ${getY(0)} L ${x} ${yCompleted}`;
      } else {
        createdPoints += ` L ${x} ${yCreated}`;
        completedPoints += ` L ${x} ${yCompleted}`;
        createdAreaPoints += ` L ${x} ${yCreated}`;
        completedAreaPoints += ` L ${x} ${yCompleted}`;
      }

      if (idx === dailyStats.length - 1) {
        createdAreaPoints += ` L ${x} ${getY(0)} Z`;
        completedAreaPoints += ` L ${x} ${getY(0)} Z`;
      }
    });

    return (
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="svg-chart-element">
        {/* Gradients */}
        <defs>
          <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2"/>
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0"/>
          </linearGradient>
          <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.2"/>
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0"/>
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {gridLines}

        {/* Areas */}
        {createdPoints && <path d={createdAreaPoints} fill="url(#createdGrad)" />}
        {completedPoints && <path d={completedAreaPoints} fill="url(#completedGrad)" />}

        {/* Lines */}
        {createdPoints && (
          <path 
            d={createdPoints} 
            fill="none" 
            stroke="#3b82f6" 
            strokeWidth="3" 
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {completedPoints && (
          <path 
            d={completedPoints} 
            fill="none" 
            stroke="#10b981" 
            strokeWidth="3" 
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Points and Labels */}
        {dailyStats.map((stat, idx) => {
          const x = getX(idx);
          const yCreated = getY(stat.created);
          const yCompleted = getY(stat.completed);

          return (
            <g key={idx}>
              {/* Created Point */}
              <circle cx={x} cy={yCreated} r="4" fill="#3b82f6" stroke="#ffffff" strokeWidth="2" />
              {/* Completed Point */}
              <circle cx={x} cy={yCompleted} r="4" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
              
              {/* X Axis Labels */}
              <text 
                x={x} 
                y={height - 10} 
                textAnchor="middle" 
                fontSize="10" 
                fill="#64748b"
                fontWeight="500"
              >
                {stat.label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="dashboard-container">
      {/* 1. KPI Cards Grid */}
      <div className="kpi-grid">
        <div className="kpi-card card-blue">
          <div className="kpi-card-content">
            <span className="kpi-label">Tổng công việc</span>
            <span className="kpi-value">{totalCount}</span>
          </div>
          <div className="kpi-icon-container bg-blue-100">
            <Layers size={22} className="text-blue-600" />
          </div>
        </div>

        <div className="kpi-card card-yellow">
          <div className="kpi-card-content">
            <span className="kpi-label">Chờ thực hiện (TODO)</span>
            <span className="kpi-value">{todoCount}</span>
          </div>
          <div className="kpi-icon-container bg-yellow-100">
            <Inbox size={22} className="text-yellow-600" />
          </div>
        </div>

        <div className="kpi-card card-orange">
          <div className="kpi-card-content">
            <span className="kpi-label">Đang thực hiện</span>
            <span className="kpi-value">{doingCount}</span>
          </div>
          <div className="kpi-icon-container bg-orange-100">
            <Clock size={22} className="text-orange-600" />
          </div>
        </div>

        <div className="kpi-card card-green">
          <div className="kpi-card-content">
            <div className="completion-title">
              <span className="kpi-label">Đã hoàn thành</span>
              <span className="completion-percent">{completionRate}%</span>
            </div>
            <span className="kpi-value">{doneCount}</span>
          </div>
          <div className="kpi-icon-container bg-green-100">
            <CheckCircle2 size={22} className="text-green-600" />
          </div>
        </div>
      </div>

      {/* 2. Visual Charts Row */}
      <div className="dashboard-charts-row">
        {/* Main daily activity chart */}
        <div className="chart-panel daily-activity-panel">
          <div className="panel-header">
            <h3>Tần suất hoạt động hàng ngày</h3>
            <div className="chart-legend">
              <div className="legend-item">
                <span className="legend-dot bg-blue"></span>
                <span>Tạo mới</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot bg-green"></span>
                <span>Hoàn thành</span>
              </div>
            </div>
          </div>
          <div className="panel-body chart-wrapper">
            {totalCount === 0 ? (
              <div className="chart-no-data">Chưa có dữ liệu thống kê</div>
            ) : (
              renderSVGChart()
            )}
          </div>
        </div>

        {/* Priority breakdown */}
        <div className="chart-panel priority-panel">
          <div className="panel-header">
            <h3>Mức độ ưu tiên</h3>
          </div>
          <div className="panel-body priority-list">
            {totalCount === 0 ? (
              <div className="chart-no-data">Không có dữ liệu</div>
            ) : (
              <>
                <div className="priority-progress-item">
                  <div className="priority-progress-header">
                    <span className="priority-badge p-high">Cao</span>
                    <span className="priority-count">{priorityCounts.high} task</span>
                  </div>
                  <div className="progress-bar-track">
                    <div 
                      className="progress-bar-fill bg-red" 
                      style={{ width: `${totalCount > 0 ? (priorityCounts.high / totalCount) * 100 : 0}%` }}
                    ></div>
                  </div>
                </div>

                <div className="priority-progress-item">
                  <div className="priority-progress-header">
                    <span className="priority-badge p-medium">Trung bình</span>
                    <span className="priority-count">{priorityCounts.medium} task</span>
                  </div>
                  <div className="progress-bar-track">
                    <div 
                      className="progress-bar-fill bg-orange" 
                      style={{ width: `${totalCount > 0 ? (priorityCounts.medium / totalCount) * 100 : 0}%` }}
                    ></div>
                  </div>
                </div>

                <div className="priority-progress-item">
                  <div className="priority-progress-header">
                    <span className="priority-badge p-low">Thấp</span>
                    <span className="priority-count">{priorityCounts.low} task</span>
                  </div>
                  <div className="progress-bar-track">
                    <div 
                      className="progress-bar-fill bg-blue" 
                      style={{ width: `${totalCount > 0 ? (priorityCounts.low / totalCount) * 100 : 0}%` }}
                    ></div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Category Panel Row */}
      <div className="dashboard-bottom-row">
        <div className="chart-panel category-breakdown-panel">
          <div className="panel-header">
            <h3>Top Danh mục công việc</h3>
          </div>
          <div className="panel-body">
            {sortedCategories.length === 0 ? (
              <div className="chart-no-data">Chưa có danh mục nào</div>
            ) : (
              <div className="category-bars-list">
                {sortedCategories.map(({ name, count }, index) => {
                  const maxCount = sortedCategories[0]?.count || 1;
                  const pct = Math.round((count / maxCount) * 100);
                  
                  return (
                    <div key={name} className="category-bar-item">
                      <div className="category-bar-label">
                        <span className="category-bar-rank">#{index + 1}</span>
                        <span className="category-bar-name">{name}</span>
                        <span className="category-bar-count">{count} task</span>
                      </div>
                      <div className="category-bar-track">
                        <div 
                          className="category-bar-fill" 
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
