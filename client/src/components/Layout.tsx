import React, { useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { useProject } from '../context/ProjectContext.js';
import { 
  LayoutDashboard, 
  ListTodo, 
  Users, 
  Settings, 
  LogOut, 
  Plus, 
  ChevronDown, 
  Menu, 
  X,
  FolderPlus,
  User as UserIcon
} from 'lucide-react';

const Layout: React.FC = () => {
  const { dbUser, logout } = useAuth();
  const { 
    projects, 
    currentProject, 
    selectProject, 
    createProject, 
    loading, 
    error 
  } = useProject();
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const location = useLocation();

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    
    setModalLoading(true);
    setModalError(null);
    const success = await createProject(newProjectName, newProjectDesc);
    setModalLoading(false);
    
    if (success) {
      setNewProjectName('');
      setNewProjectDesc('');
      setModalOpen(false);
    } else {
      setModalError('Failed to create project. Please try again.');
    }
  };

  const activeStyle = ({ isActive }: { isActive: boolean }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '8px',
    fontSize: '0.95rem',
    fontWeight: 500,
    backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
    color: isActive ? 'white' : 'var(--text-secondary)',
    transition: 'all var(--transition-fast)'
  });

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard Overview';
    if (path === '/tasks') return 'Tasks Workspace';
    if (path === '/team') return 'Team Workspace';
    if (path === '/settings') return 'Project Settings';
    return 'Task Manager';
  };

  // If user has no projects, show a landing wizard first
  if (!loading && projects.length === 0) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#08090d',
        padding: '20px'
      }}>
        <div className="glass-panel animate-slide-up" style={{
          width: '100%',
          maxWidth: '500px',
          padding: '40px',
          textAlign: 'center',
          borderRadius: '16px'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            backgroundColor: 'var(--accent-primary-glow)',
            color: 'var(--accent-primary)',
            borderRadius: '50%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            margin: '0 auto 24px auto'
          }}>
            <FolderPlus size={32} />
          </div>
          
          <h2 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '12px' }}>Create Your First Project</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '32px', lineHeight: 1.5 }}>
            Welcome, {dbUser?.name}! You are not a member of any projects yet. Create a project to start assigning tasks and tracking progress.
          </p>

          {error && (
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              color: '#ef4444',
              padding: '12px 16px',
              borderRadius: '6px',
              fontSize: '0.9rem',
              marginBottom: '20px'
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleCreateProject} style={{ textAlign: 'left' }}>
            <div className="input-group">
              <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Project Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Website Redesign"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                required
              />
            </div>
            <div className="input-group">
              <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Description (Optional)</label>
              <textarea
                className="input-field"
                placeholder="Brief details about the project goals"
                rows={3}
                style={{ resize: 'none' }}
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
              />
            </div>
            
            <button 
              type="submit" 
              className="glow-button" 
              style={{ width: '100%', padding: '12px', marginTop: '10px', display: 'flex', justifyContent: 'center' }}
              disabled={modalLoading}
            >
              {modalLoading ? <div className="spinner" /> : 'Create Project'}
            </button>
          </form>

          <button 
            onClick={logout} 
            className="btn-secondary" 
            style={{ width: '100%', marginTop: '12px', display: 'flex', gap: '8px', justifyContent: 'center', alignItems: 'center' }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      {/* Sidebar - Desktop */}
      <aside className={`glass-panel ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`} style={{
        width: '280px',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid var(--glass-border)',
        borderRadius: 0,
        position: 'fixed',
        top: 0,
        bottom: 0,
        left: 0,
        zIndex: 100,
        transition: 'transform var(--transition-normal)'
      }}>
        {/* Sidebar Header: Brand & Project Switcher */}
        <div style={{ padding: '24px 20px', borderBottom: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '0.5px' }}>TaskFlow</span>
            <button 
              className="sidebar-close-btn" 
              onClick={() => setSidebarOpen(false)}
              style={{ color: 'var(--text-secondary)', cursor: 'pointer', display: 'none' }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Project Dropdown Selector */}
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setDropdownOpen(!dropdownOpen)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                backgroundColor: 'rgba(0, 0, 0, 0.2)',
                border: '1px solid var(--glass-border)',
                borderRadius: '8px',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>Active Project</div>
                <div style={{ fontWeight: 600, fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentProject?.name}
                </div>
              </div>
              <ChevronDown size={16} style={{ color: 'var(--text-secondary)' }} />
            </button>

            {dropdownOpen && (
              <div className="glass-panel" style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                marginTop: '8px',
                maxHeight: '220px',
                overflowY: 'auto',
                zIndex: 110,
                borderRadius: '8px',
                padding: '6px'
              }}>
                {projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      selectProject(p.id);
                      setDropdownOpen(false);
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      backgroundColor: currentProject?.id === p.id ? 'var(--accent-primary-glow)' : 'transparent',
                      color: currentProject?.id === p.id ? 'var(--accent-primary)' : 'var(--text-primary)',
                      fontSize: '0.9rem',
                      fontWeight: currentProject?.id === p.id ? 600 : 400
                    }}
                  >
                    {p.name}
                  </button>
                ))}
                
                <div style={{ height: '1px', backgroundColor: 'var(--glass-border)', margin: '6px 0' }} />
                
                <button
                  onClick={() => {
                    setModalOpen(true);
                    setDropdownOpen(false);
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: 'var(--accent-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.9rem',
                    fontWeight: 500
                  }}
                >
                  <Plus size={16} /> New Project
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav style={{ flex: 1, padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <NavLink to="/" style={activeStyle} onClick={() => setSidebarOpen(false)}>
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          <NavLink to="/tasks" style={activeStyle} onClick={() => setSidebarOpen(false)}>
            <ListTodo size={18} /> Tasks Board
          </NavLink>
          <NavLink to="/team" style={activeStyle} onClick={() => setSidebarOpen(false)}>
            <Users size={18} /> Team Workspace
          </NavLink>
          <NavLink to="/settings" style={activeStyle} onClick={() => setSidebarOpen(false)}>
            <Settings size={18} /> Project Settings
          </NavLink>
        </nav>

        {/* Sidebar Footer: User profile & Logout */}
        <div style={{ padding: '20px 16px', borderTop: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', padding: '0 8px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--glass-border)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              color: 'var(--accent-primary)',
              fontWeight: 600
            }}>
              {dbUser?.name ? dbUser.name[0].toUpperCase() : <UserIcon size={16} />}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {dbUser?.name}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {dbUser?.email}
              </div>
            </div>
          </div>
          <button 
            onClick={logout} 
            className="btn-secondary" 
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px'
            }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', marginLeft: '280px', minWidth: 0 }} className="main-content-layout">
        {/* Header */}
        <header style={{
          height: '70px',
          borderBottom: '1px solid var(--glass-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 32px',
          position: 'sticky',
          top: 0,
          backgroundColor: 'rgba(8, 9, 13, 0.8)',
          backdropFilter: 'blur(12px)',
          zIndex: 90
        }} className="app-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button 
              className="hamburger-btn"
              onClick={() => setSidebarOpen(true)}
              style={{ display: 'none', color: 'var(--text-primary)', cursor: 'pointer' }}
            >
              <Menu size={24} />
            </button>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{getPageTitle()}</h1>
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }} className="header-workspace-label">
            Active Workspace: <strong style={{ color: 'white' }}>{currentProject?.name}</strong>
            <span className="badge" style={{ 
              marginLeft: '8px', 
              backgroundColor: currentProject?.role === 'ADMIN' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255, 255, 255, 0.05)',
              color: currentProject?.role === 'ADMIN' ? 'var(--accent-primary)' : 'var(--text-secondary)'
            }}>
              {currentProject?.role}
            </span>
          </div>
        </header>

        {/* Content Outlet */}
        <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }} className="app-main">
          <Outlet />
        </main>
      </div>

      {/* Create Project Modal */}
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
            maxWidth: '460px',
            padding: '32px',
            position: 'relative'
          }}>
            <button 
              onClick={() => setModalOpen(false)}
              style={{ position: 'absolute', top: '20px', right: '20px', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '1.4rem', fontWeight: 600, marginBottom: '24px' }}>Create New Project</h3>

            {modalError && (
              <div style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                color: '#ef4444',
                padding: '12px 16px',
                borderRadius: '6px',
                fontSize: '0.9rem',
                marginBottom: '20px'
              }}>
                {modalError}
              </div>
            )}

            <form onSubmit={handleCreateProject}>
              <div className="input-group">
                <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Project Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Q3 Roadmap"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  required
                />
              </div>
              
              <div className="input-group">
                <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Description (Optional)</label>
                <textarea
                  className="input-field"
                  placeholder="Goals and parameters"
                  rows={3}
                  style={{ resize: 'none' }}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '30px' }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="glow-button" disabled={modalLoading}>
                  {modalLoading ? <div className="spinner" /> : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Dynamic CSS rules for responsive layouts */}
      <style>{`
        @media (max-width: 991px) {
          .main-content-layout {
            margin-left: 0 !important;
          }
          .sidebar-closed {
            transform: translateX(-100%);
          }
          .sidebar-open {
            transform: translateX(0);
          }
          .sidebar-close-btn {
            display: block !important;
          }
          .hamburger-btn {
            display: block !important;
          }
        }
        @media (max-width: 767px) {
          .app-header {
            padding: 0 16px !important;
          }
          .app-main {
            padding: 20px 16px !important;
          }
          .header-workspace-label {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Layout;
