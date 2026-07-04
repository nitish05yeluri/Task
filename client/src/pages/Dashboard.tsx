import React, { useEffect } from 'react';
import { useProject } from '../context/ProjectContext.js';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ListTodo,
  Calendar,
  User as UserIcon,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { currentProject, tasks, stats, refreshProjectData, loading, error } = useProject();

  useEffect(() => {
    if (currentProject?.id) {
      refreshProjectData();
    }
  }, [currentProject?.id]);

  if (loading && !stats) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
        <div className="spinner" style={{ width: '32px', height: '32px' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-panel" style={{ padding: '24px', borderLeft: '4px solid var(--accent-danger)' }}>
        <h4 style={{ color: 'var(--accent-danger)', marginBottom: '8px', fontWeight: 600 }}>Error loading dashboard</h4>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        <button onClick={refreshProjectData} className="btn-secondary" style={{ marginTop: '16px' }}>Retry</button>
      </div>
    );
  }

  const s = stats || {
    totalTasks: 0,
    todoCount: 0,
    inProgressCount: 0,
    inReviewCount: 0,
    doneCount: 0,
    lowCount: 0,
    mediumCount: 0,
    highCount: 0,
    overdueCount: 0,
    myTasksCount: 0
  };

  // Calculations
  const completedPercentage = s.totalTasks > 0 ? Math.round((s.doneCount / s.totalTasks) * 100) : 0;
  
  // Sort tasks to find upcoming ones (due soon and not done)
  const upcomingTasks = tasks
    .filter(t => t.status !== 'DONE' && t.dueDate)
    .sort((a, b) => {
      if (!a.dueDate || !b.dueDate) return 0;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    })
    .slice(0, 5);

  // SVG circular chart properties
  const radius = 50;
  const stroke = 8;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (completedPercentage / 100) * circumference;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Welcome Banner */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 700 }}>
          Overview: <span style={{ color: 'var(--accent-primary)' }}>{currentProject?.name}</span>
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          {currentProject?.description || 'No project description provided. Add one in Project Settings.'}
        </p>
      </div>

      {/* KPI Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '20px'
      }}>
        {/* KPI 1: Total Tasks */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Total Tasks</span>
            <h3 style={{ fontSize: '2rem', fontWeight: 700, marginTop: '8px' }}>{s.totalTasks}</h3>
          </div>
          <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'rgba(255, 255, 255, 0.03)', color: 'var(--text-secondary)' }}>
            <ListTodo size={24} />
          </div>
        </div>

        {/* KPI 2: Completed */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Completed Tasks</span>
            <h3 style={{ fontSize: '2rem', fontWeight: 700, marginTop: '8px', color: 'var(--accent-success)' }}>
              {s.doneCount} <span style={{ fontSize: '1rem', color: 'var(--text-muted)', fontWeight: 400 }}>({completedPercentage}%)</span>
            </h3>
          </div>
          <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--accent-success-glow)', color: 'var(--accent-success)' }}>
            <CheckCircle2 size={24} />
          </div>
        </div>

        {/* KPI 3: Overdue */}
        <div className="glass-panel" style={{ 
          padding: '24px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          borderLeft: s.overdueCount > 0 ? '2px solid var(--accent-danger)' : '1px solid var(--glass-border)'
        }}>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Overdue Tasks</span>
            <h3 style={{ fontSize: '2rem', fontWeight: 700, marginTop: '8px', color: s.overdueCount > 0 ? 'var(--accent-danger)' : 'var(--text-primary)' }}>{s.overdueCount}</h3>
          </div>
          <div style={{ 
            padding: '12px', 
            borderRadius: '10px', 
            backgroundColor: s.overdueCount > 0 ? 'var(--accent-danger-glow)' : 'rgba(255, 255, 255, 0.03)', 
            color: s.overdueCount > 0 ? 'var(--accent-danger)' : 'var(--text-secondary)' 
          }}>
            <AlertTriangle size={24} />
          </div>
        </div>

        {/* KPI 4: Assigned to Me */}
        <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>My Active Tasks</span>
            <h3 style={{ fontSize: '2rem', fontWeight: 700, marginTop: '8px', color: 'var(--accent-primary)' }}>{s.myTasksCount}</h3>
          </div>
          <div style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--accent-primary-glow)', color: 'var(--accent-primary)' }}>
            <Clock size={24} />
          </div>
        </div>
      </div>

      {/* Main Dashboard Graphs & Lists */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.2fr 1.8fr',
        gap: '24px'
      }} className="dashboard-grid">
        
        {/* Left Side: Analytics Charts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Chart 1: Progress Circle */}
          <div className="glass-panel" style={{ padding: '28px', textAlign: 'center' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '24px', textAlign: 'left' }}>Project Progress</h4>
            
            <div style={{ position: 'relative', width: '130px', height: '130px', margin: '0 auto 16px auto' }}>
              <svg width="130" height="130" style={{ transform: 'rotate(-90deg)' }}>
                {/* Track */}
                <circle
                  stroke="var(--bg-tertiary)"
                  fill="transparent"
                  strokeWidth={stroke}
                  r={normalizedRadius}
                  cx="65"
                  cy="65"
                />
                {/* Progress bar */}
                <circle
                  stroke="var(--accent-primary)"
                  fill="transparent"
                  strokeWidth={stroke}
                  strokeDasharray={circumference + ' ' + circumference}
                  style={{ strokeDashoffset, transition: 'stroke-dashoffset 0.5s ease-in-out' }}
                  strokeLinecap="round"
                  r={normalizedRadius}
                  cx="65"
                  cy="65"
                />
              </svg>
              {/* Inner Label */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <span style={{ fontSize: '1.5rem', fontWeight: 700 }}>{completedPercentage}%</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>Completed</span>
              </div>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <div><span style={{ color: 'var(--accent-success)' }}>●</span> Done: {s.doneCount}</div>
              <div><span style={{ color: 'var(--text-muted)' }}>●</span> Remaining: {s.totalTasks - s.doneCount}</div>
            </div>
          </div>

          {/* Chart 2: Priority Breakdown */}
          <div className="glass-panel" style={{ padding: '28px' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '24px' }}>Task Priorities</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* High Priority Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 500 }}>High Priority</span>
                  <span style={{ color: 'var(--accent-danger)', fontWeight: 600 }}>{s.highCount}</span>
                </div>
                <div style={{ height: '6px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    backgroundColor: 'var(--accent-danger)', 
                    width: `${s.totalTasks > 0 ? (s.highCount / s.totalTasks) * 100 : 0}%`,
                    transition: 'width 0.4s ease'
                  }} />
                </div>
              </div>

              {/* Medium Priority Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 500 }}>Medium Priority</span>
                  <span style={{ color: 'var(--accent-warning)', fontWeight: 600 }}>{s.mediumCount}</span>
                </div>
                <div style={{ height: '6px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    backgroundColor: 'var(--accent-warning)', 
                    width: `${s.totalTasks > 0 ? (s.mediumCount / s.totalTasks) * 100 : 0}%`,
                    transition: 'width 0.4s ease'
                  }} />
                </div>
              </div>

              {/* Low Priority Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 500 }}>Low Priority</span>
                  <span style={{ color: 'var(--accent-success)', fontWeight: 600 }}>{s.lowCount}</span>
                </div>
                <div style={{ height: '6px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ 
                    height: '100%', 
                    backgroundColor: 'var(--accent-success)', 
                    width: `${s.totalTasks > 0 ? (s.lowCount / s.totalTasks) * 100 : 0}%`,
                    transition: 'width 0.4s ease'
                  }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Upcoming Tasks List */}
        <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>Upcoming Deadlines</h4>
            <Link to="/tasks" style={{ 
              fontSize: '0.85rem', 
              color: 'var(--accent-primary)', 
              fontWeight: 500, 
              display: 'flex', 
              alignItems: 'center', 
              gap: '4px' 
            }}>
              View All <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
            {upcomingTasks.length === 0 ? (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 1,
                color: 'var(--text-muted)',
                padding: '40px 0',
                gap: '12px'
              }}>
                <Calendar size={32} />
                <span style={{ fontSize: '0.9rem' }}>No upcoming deadlines</span>
              </div>
            ) : (
              upcomingTasks.map((t) => {
                const isOverdue = t.dueDate ? new Date(t.dueDate) < new Date() : false;
                return (
                  <div 
                    key={t.id} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '16px',
                      backgroundColor: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--glass-border)',
                      borderRadius: '8px',
                      transition: 'border-color var(--transition-fast)'
                    }}
                    className="upcoming-task-item"
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflow: 'hidden', paddingRight: '12px' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {t.title}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <span className={`badge badge-${t.priority.toLowerCase()}`}>
                          {t.priority}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <UserIcon size={12} /> {t.assignee?.name || 'Unassigned'}
                        </span>
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 }}>
                      <span style={{ 
                        fontSize: '0.8rem', 
                        fontWeight: 500,
                        color: isOverdue ? 'var(--accent-danger)' : 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <Clock size={12} />
                        {t.dueDate ? new Date(t.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}
                      </span>
                      {isOverdue && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--accent-danger)', fontWeight: 600, textTransform: 'uppercase' }}>
                          Overdue
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      <style>{`
        @media (max-width: 991px) {
          .dashboard-grid {
            grid-template-columns: 1fr !important;
          }
        }
        .upcoming-task-item:hover {
          border-color: rgba(255, 255, 255, 0.1) !important;
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
