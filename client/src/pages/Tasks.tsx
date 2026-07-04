import React, { useState, useEffect } from 'react';
import { useProject } from '../context/ProjectContext.js';
import { 
  Kanban, 
  List, 
  Plus, 
  Search, 
  Calendar, 
  Edit2, 
  Trash2, 
  X,
  AlertCircle
} from 'lucide-react';

const Tasks: React.FC = () => {
  const { 
    currentProject, 
    tasks, 
    members, 
    createTask, 
    updateTask, 
    deleteTask, 
    refreshProjectData,
    loading 
  } = useProject();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  
  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  
  // Modal States
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any | null>(null); // Null for create, Task object for edit
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskStatus, setTaskStatus] = useState('TODO');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Sync data on load
  useEffect(() => {
    if (currentProject?.id) {
      refreshProjectData();
    }
  }, [currentProject?.id]);

  // Open modal for creation
  const handleOpenCreate = () => {
    setEditingTask(null);
    setTaskTitle('');
    setTaskDesc('');
    setTaskStatus('TODO');
    setTaskPriority('MEDIUM');
    setTaskDueDate('');
    setTaskAssignee('');
    setFormError(null);
    setModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEdit = (task: any) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDesc(task.description || '');
    setTaskStatus(task.status);
    setTaskPriority(task.priority);
    setTaskDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    setTaskAssignee(task.assigneeId || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setFormError('Task title is required');
      return;
    }

    setFormLoading(true);
    setFormError(null);

    const taskData = {
      title: taskTitle,
      description: taskDesc,
      status: taskStatus,
      priority: taskPriority,
      dueDate: taskDueDate || null,
      assigneeId: taskAssignee || null
    };

    let result;
    if (editingTask) {
      result = await updateTask(editingTask.id, taskData);
    } else {
      result = await createTask(taskData);
    }

    setFormLoading(false);
    if (result) {
      setModalOpen(false);
    } else {
      setFormError('Failed to save task. Verify credentials and try again.');
    }
  };

  const handleDelete = async (taskId: string) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      const success = await deleteTask(taskId);
      if (!success) {
        alert('Failed to delete task. Only Project Admins can delete tasks.');
      }
    }
  };

  // Filter tasks based on settings
  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesPriority = !priorityFilter || t.priority === priorityFilter;
    const matchesAssignee = !assigneeFilter || t.assigneeId === assigneeFilter;
    return matchesSearch && matchesPriority && matchesAssignee;
  });

  // Kanban Columns
  const columns = [
    { id: 'TODO', title: 'To Do', color: '#9ca3af' },
    { id: 'IN_PROGRESS', title: 'In Progress', color: 'var(--accent-primary)' },
    { id: 'IN_REVIEW', title: 'In Review', color: 'var(--accent-warning)' },
    { id: 'DONE', title: 'Done', color: 'var(--accent-success)' }
  ];

  const getPriorityBadgeClass = (priority: string) => {
    return `badge badge-${priority.toLowerCase()}`;
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Upper header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }} className="tasks-header">
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Tasks Workboard</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Create, assign, and manage tasks in this project workspace</p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          {/* View Toggle */}
          <div className="glass-panel" style={{ display: 'flex', padding: '4px', borderRadius: '8px' }}>
            <button 
              onClick={() => setViewMode('kanban')} 
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.85rem',
                backgroundColor: viewMode === 'kanban' ? 'rgba(255,255,255,0.06)' : 'transparent',
                color: viewMode === 'kanban' ? 'white' : 'var(--text-secondary)'
              }}
            >
              <Kanban size={16} /> Board
            </button>
            <button 
              onClick={() => setViewMode('list')} 
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.85rem',
                backgroundColor: viewMode === 'list' ? 'rgba(255,255,255,0.06)' : 'transparent',
                color: viewMode === 'list' ? 'white' : 'var(--text-secondary)'
              }}
            >
              <List size={16} /> List
            </button>
          </div>

          <button onClick={handleOpenCreate} className="glow-button" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Plus size={16} /> Add Task
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="glass-panel" style={{ 
        padding: '16px 20px', 
        display: 'flex', 
        flexWrap: 'wrap',
        gap: '16px',
        alignItems: 'center'
      }}>
        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '200px', position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="input-field"
            placeholder="Search tasks..."
            style={{ width: '100%', paddingLeft: '40px', paddingRight: '12px' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Priority Filter */}
        <div style={{ minWidth: '150px' }}>
          <select
            className="input-field"
            style={{ width: '100%', padding: '10px 16px' }}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
        </div>

        {/* Assignee Filter */}
        <div style={{ minWidth: '180px' }}>
          <select
            className="input-field"
            style={{ width: '100%', padding: '10px 16px' }}
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
          >
            <option value="">All Assignees</option>
            {members.map(m => (
              <option key={m.userId} value={m.userId}>{m.user.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Loading state */}
      {loading && tasks.length === 0 ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
          <div className="spinner" style={{ width: '32px', height: '32px' }} />
        </div>
      ) : (
        <>
          {/* KANBAN BOARD VIEW */}
          {viewMode === 'kanban' && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '20px',
              alignItems: 'flex-start'
            }} className="kanban-board">
              {columns.map(col => {
                const colTasks = filteredTasks.filter(t => t.status === col.id);
                return (
                  <div key={col.id} className="glass-panel" style={{
                    backgroundColor: 'rgba(23, 25, 38, 0.3)',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    maxHeight: '75vh'
                  }}>
                    {/* Column Header */}
                    <div style={{
                      padding: '16px 20px',
                      borderBottom: '1px solid var(--glass-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      position: 'sticky',
                      top: 0,
                      backgroundColor: 'rgba(23, 25, 38, 0.4)',
                      borderTopLeftRadius: '12px',
                      borderTopRightRadius: '12px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{
                          display: 'inline-block',
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: col.color
                        }} />
                        <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{col.title}</span>
                      </div>
                      <span style={{
                        fontSize: '0.75rem',
                        backgroundColor: 'var(--bg-tertiary)',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        color: 'var(--text-secondary)',
                        fontWeight: 600
                      }}>
                        {colTasks.length}
                      </span>
                    </div>

                    {/* Cards Container */}
                    <div style={{
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      overflowY: 'auto',
                      minHeight: '120px'
                    }}>
                      {colTasks.length === 0 ? (
                        <div style={{
                          padding: '24px 12px',
                          textAlign: 'center',
                          color: 'var(--text-muted)',
                          fontSize: '0.85rem',
                          border: '1px dashed var(--glass-border)',
                          borderRadius: '8px'
                        }}>
                          Empty Column
                        </div>
                      ) : (
                        colTasks.map(task => (
                          <div 
                            key={task.id} 
                            className="glass-panel" 
                            style={{ 
                              padding: '16px', 
                              backgroundColor: 'var(--bg-secondary)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '12px',
                              cursor: 'pointer'
                            }}
                            onClick={() => handleOpenEdit(task)}
                          >
                            <span style={{ 
                              fontWeight: 500, 
                              fontSize: '0.92rem', 
                              lineHeight: 1.4,
                              wordBreak: 'break-word'
                            }}>
                              {task.title}
                            </span>
                            
                            {task.description && (
                              <p style={{
                                fontSize: '0.8rem',
                                color: 'var(--text-secondary)',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                wordBreak: 'break-word'
                              }}>
                                {task.description}
                              </p>
                            )}

                            <div style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'space-between',
                              marginTop: '4px',
                              borderTop: '1px solid rgba(255, 255, 255, 0.02)',
                              paddingTop: '10px'
                            }} onClick={(e) => e.stopPropagation()}>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <span className={getPriorityBadgeClass(task.priority)}>
                                  {task.priority}
                                </span>
                                {task.dueDate && (
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Calendar size={12} />
                                    {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                  </span>
                                )}
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '50%',
                                  backgroundColor: 'var(--bg-tertiary)',
                                  border: '1px solid var(--glass-border)',
                                  display: 'flex',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  fontSize: '0.75rem',
                                  color: 'var(--accent-primary)',
                                  fontWeight: 600
                                }} title={task.assignee?.name || 'Unassigned'}>
                                  {task.assignee?.name ? task.assignee.name[0].toUpperCase() : '?'}
                                </div>

                                <button 
                                  onClick={() => handleOpenEdit(task)}
                                  style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}
                                  title="Edit Task"
                                >
                                  <Edit2 size={12} />
                                </button>

                                {currentProject?.role === 'ADMIN' && (
                                  <button 
                                    onClick={() => handleDelete(task.id)}
                                    style={{ color: 'var(--accent-danger)', cursor: 'pointer' }}
                                    title="Delete Task"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* LIST VIEW */}
          {viewMode === 'list' && (
            <div className="glass-panel" style={{ overflowX: 'auto', borderRadius: '12px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <th style={{ padding: '16px 20px' }}>Title</th>
                    <th style={{ padding: '16px' }}>Status</th>
                    <th style={{ padding: '16px' }}>Priority</th>
                    <th style={{ padding: '16px' }}>Due Date</th>
                    <th style={{ padding: '16px' }}>Assignee</th>
                    <th style={{ padding: '16px 20px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No tasks match these filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map(task => (
                      <tr 
                        key={task.id} 
                        style={{ borderBottom: '1px solid var(--glass-border)', fontSize: '0.9rem', cursor: 'pointer' }}
                        className="task-row"
                        onClick={() => handleOpenEdit(task)}
                      >
                        <td style={{ padding: '16px 20px', maxWidth: '300px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <span style={{ fontWeight: 500 }}>{task.title}</span>
                            {task.description && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {task.description}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '16px' }}>
                          <span className="badge" style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            fontSize: '0.7rem'
                          }}>
                            {task.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td style={{ padding: '16px' }}>
                          <span className={getPriorityBadgeClass(task.priority)}>
                            {task.priority}
                          </span>
                        </td>
                        <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                          {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                        </td>
                        <td style={{ padding: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              backgroundColor: 'var(--bg-tertiary)',
                              display: 'flex',
                              justifyContent: 'center',
                              alignItems: 'center',
                              fontSize: '0.75rem',
                              color: 'var(--accent-primary)',
                              fontWeight: 600
                            }}>
                              {task.assignee?.name ? task.assignee.name[0].toUpperCase() : '?'}
                            </div>
                            <span>{task.assignee?.name || 'Unassigned'}</span>
                          </div>
                        </td>
                        <td style={{ padding: '16px 20px', textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button onClick={() => handleOpenEdit(task)} style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>
                              <Edit2 size={16} />
                            </button>
                            {currentProject?.role === 'ADMIN' && (
                              <button onClick={() => handleDelete(task.id)} style={{ color: 'var(--accent-danger)', cursor: 'pointer' }}>
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Task Creation & Edit Modal */}
      {modalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 200,
          padding: '20px'
        }}>
          <div className="glass-panel animate-scale-up" style={{
            width: '100%',
            maxWidth: '520px',
            padding: '32px',
            position: 'relative'
          }}>
            <button 
              onClick={() => setModalOpen(false)}
              style={{ position: 'absolute', top: '20px', right: '20px', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '1.3rem', fontWeight: 600, marginBottom: '24px' }}>
              {editingTask ? 'Edit Task Details' : 'Create New Task'}
            </h3>

            {formError && (
              <div style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                color: '#ef4444',
                padding: '12px 16px',
                borderRadius: '6px',
                fontSize: '0.9rem',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertCircle size={16} /> {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit}>
              <div className="input-group">
                <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Task Title</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Summarize the action item..."
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Description</label>
                <textarea
                  className="input-field"
                  placeholder="Provide sub-tasks, context, or logs..."
                  rows={3}
                  style={{ resize: 'none' }}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                />
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px'
              }}>
                <div className="input-group">
                  <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Status</label>
                  <select
                    className="input-field"
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value)}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>

                <div className="input-group">
                  <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Priority</label>
                  <select
                    className="input-field"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px'
              }}>
                <div className="input-group">
                  <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Due Date</label>
                  <input
                    type="date"
                    className="input-field"
                    style={{ colorScheme: 'dark' }}
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                  />
                </div>

                <div className="input-group">
                  <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Assignee</label>
                  <select
                    className="input-field"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {members.map(m => (
                      <option key={m.userId} value={m.userId}>{m.user.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {editingTask && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                  Created by {editingTask.creator?.name || 'Unknown'} on {new Date(editingTask.createdAt).toLocaleDateString()}
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="glow-button" disabled={formLoading}>
                  {formLoading ? <div className="spinner" /> : (editingTask ? 'Save Changes' : 'Create Task')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      <style>{`
        .task-row:hover {
          background-color: rgba(255, 255, 255, 0.01) !important;
        }
      `}</style>

    </div>
  );
};

export default Tasks;
