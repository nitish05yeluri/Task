import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext.js';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
}

export interface ProjectMember {
  id: string;
  role: string;
  userId: string;
  projectId: string;
  user: UserSummary;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  projectId: string;
  assigneeId: string | null;
  creatorId: string;
  createdAt: string;
  updatedAt: string;
  assignee?: UserSummary | null;
  creator?: UserSummary;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  role?: string;
  members?: ProjectMember[];
}

export interface DashboardStats {
  totalTasks: number;
  todoCount: number;
  inProgressCount: number;
  inReviewCount: number;
  doneCount: number;
  lowCount: number;
  mediumCount: number;
  highCount: number;
  overdueCount: number;
  myTasksCount: number;
}

interface ProjectContextType {
  projects: Project[];
  currentProject: Project | null;
  tasks: Task[];
  members: ProjectMember[];
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  refreshProjects: () => Promise<void>;
  selectProject: (projectId: string) => Promise<void>;
  createProject: (name: string, description?: string) => Promise<Project | null>;
  updateProject: (name: string, description?: string) => Promise<boolean>;
  deleteProject: () => Promise<boolean>;
  createTask: (taskData: Partial<Task>) => Promise<Task | null>;
  updateTask: (taskId: string, taskData: Partial<Task>) => Promise<Task | null>;
  deleteTask: (taskId: string) => Promise<boolean>;
  addMember: (email: string, role: string) => Promise<ProjectMember | null>;
  updateMemberRole: (userId: string, role: string) => Promise<ProjectMember | null>;
  removeMember: (userId: string) => Promise<boolean>;
  refreshProjectData: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, getToken } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWithAuth = useCallback(async (url: string, options: RequestInit = {}) => {
    const token = await getToken();
    if (!token) throw new Error('Not authenticated');
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    };

    return fetch(url, { ...options, headers });
  }, [getToken]);

  const refreshProjects = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetchWithAuth('/api/projects');
      if (!res.ok) throw new Error('Failed to fetch projects');
      const data = await res.json();
      setProjects(data);
      
      // If we have a current project, update it in the list
      if (currentProject) {
        const updated = data.find((p: Project) => p.id === currentProject.id);
        if (updated) {
          setCurrentProject(prev => prev ? { ...prev, ...updated } : null);
        } else if (data.length > 0) {
          setCurrentProject(data[0]);
        } else {
          setCurrentProject(null);
        }
      } else if (data.length > 0) {
        // Auto-select first project
        setCurrentProject(data[0]);
      }
    } catch (err: any) {
      console.error('Error fetching projects:', err);
      setError(err.message);
    }
  }, [user, fetchWithAuth, currentProject]);

  const refreshProjectData = useCallback(async () => {
    if (!currentProject) return;
    setLoading(true);
    setError(null);
    try {
      const pId = currentProject.id;
      
      // Fetch details, tasks, stats concurrently
      const [detailsRes, tasksRes, statsRes] = await Promise.all([
        fetchWithAuth(`/api/projects/${pId}`),
        fetchWithAuth(`/api/projects/${pId}/tasks`),
        fetchWithAuth(`/api/projects/${pId}/dashboard`)
      ]);

      if (!detailsRes.ok || !tasksRes.ok || !statsRes.ok) {
        throw new Error('Failed to load project details');
      }

      const details = await detailsRes.json();
      const tasksData = await tasksRes.json();
      const statsData = await statsRes.json();

      setMembers(details.members || []);
      setTasks(tasksData || []);
      setStats(statsData.stats || null);
      
      // Update role & description
      setCurrentProject(prev => prev ? { 
        ...prev, 
        role: details.role, 
        description: details.description,
        name: details.name 
      } : null);

    } catch (err: any) {
      console.error('Error loading project details:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [currentProject, fetchWithAuth]);

  // Refresh projects on login
  useEffect(() => {
    if (user) {
      refreshProjects();
    } else {
      setProjects([]);
      setCurrentProject(null);
      setTasks([]);
      setMembers([]);
      setStats(null);
    }
  }, [user]);

  // Load project details when current project switches
  useEffect(() => {
    if (currentProject?.id) {
      // Check if we need to reload details
      // Simple check: if tasks/members are empty or belong to another project
      const sampleTask = tasks[0];
      const needsLoad = !sampleTask || sampleTask.projectId !== currentProject.id || members.length === 0;
      if (needsLoad) {
        refreshProjectData();
      }
    }
  }, [currentProject?.id]);

  const selectProject = async (projectId: string) => {
    const proj = projects.find(p => p.id === projectId);
    if (proj) {
      setCurrentProject(proj);
    }
  };

  const createProject = async (name: string, description?: string): Promise<Project | null> => {
    try {
      setError(null);
      const res = await fetchWithAuth('/api/projects', {
        method: 'POST',
        body: JSON.stringify({ name, description })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create project');
      }
      const newProj = await res.json();
      
      setProjects(prev => [...prev, newProj]);
      setCurrentProject(newProj);
      return newProj;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  };

  const updateProject = async (name: string, description?: string): Promise<boolean> => {
    if (!currentProject) return false;
    try {
      setError(null);
      const res = await fetchWithAuth(`/api/projects/${currentProject.id}`, {
        method: 'PUT',
        body: JSON.stringify({ name, description })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update project');
      }
      const updated = await res.json();
      
      // Refresh local lists
      setProjects(prev => prev.map(p => p.id === updated.id ? { ...p, ...updated } : p));
      setCurrentProject(prev => prev ? { ...prev, ...updated } : null);
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  };

  const deleteProject = async (): Promise<boolean> => {
    if (!currentProject) return false;
    try {
      setError(null);
      const res = await fetchWithAuth(`/api/projects/${currentProject.id}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete project');
      }
      
      const deletedId = currentProject.id;
      setProjects(prev => prev.filter(p => p.id !== deletedId));
      setCurrentProject(null);
      setTasks([]);
      setMembers([]);
      setStats(null);
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  };

  const createTask = async (taskData: Partial<Task>): Promise<Task | null> => {
    if (!currentProject) return null;
    try {
      setError(null);
      const res = await fetchWithAuth(`/api/projects/${currentProject.id}/tasks`, {
        method: 'POST',
        body: JSON.stringify(taskData)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create task');
      }
      const newTask = await res.json();
      setTasks(prev => [...prev, newTask]);
      
      // Refresh dashboard analytics in background
      fetchWithAuth(`/api/projects/${currentProject.id}/dashboard`)
        .then(res => res.json())
        .then(data => setStats(data.stats));

      return newTask;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  };

  const updateTask = async (taskId: string, taskData: Partial<Task>): Promise<Task | null> => {
    if (!currentProject) return null;
    try {
      setError(null);
      const res = await fetchWithAuth(`/api/projects/${currentProject.id}/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify(taskData)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update task');
      }
      const updated = await res.json();
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      
      // Refresh dashboard analytics in background
      fetchWithAuth(`/api/projects/${currentProject.id}/dashboard`)
        .then(res => res.json())
        .then(data => setStats(data.stats));

      return updated;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  };

  const deleteTask = async (taskId: string): Promise<boolean> => {
    if (!currentProject) return false;
    try {
      setError(null);
      const res = await fetchWithAuth(`/api/projects/${currentProject.id}/tasks/${taskId}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete task');
      }
      setTasks(prev => prev.filter(t => t.id !== taskId));
      
      // Refresh dashboard analytics in background
      fetchWithAuth(`/api/projects/${currentProject.id}/dashboard`)
        .then(res => res.json())
        .then(data => setStats(data.stats));

      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  };

  const addMember = async (email: string, role: string): Promise<ProjectMember | null> => {
    if (!currentProject) return null;
    try {
      setError(null);
      const res = await fetchWithAuth(`/api/projects/${currentProject.id}/members`, {
        method: 'POST',
        body: JSON.stringify({ email, role })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to add member');
      }
      const newMember = await res.json();
      setMembers(prev => [...prev, newMember]);
      return newMember;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  };

  const updateMemberRole = async (userId: string, role: string): Promise<ProjectMember | null> => {
    if (!currentProject) return null;
    try {
      setError(null);
      const res = await fetchWithAuth(`/api/projects/${currentProject.id}/members/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ role })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update member role');
      }
      const updated = await res.json();
      setMembers(prev => prev.map(m => m.userId === userId ? updated : m));
      return updated;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  };

  const removeMember = async (userId: string): Promise<boolean> => {
    if (!currentProject) return false;
    try {
      setError(null);
      const res = await fetchWithAuth(`/api/projects/${currentProject.id}/members/${userId}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to remove member');
      }
      setMembers(prev => prev.filter(m => m.userId !== userId));
      
      // If we just removed ourselves or lost access, refresh list
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  };

  return (
    <ProjectContext.Provider value={{
      projects,
      currentProject,
      tasks,
      members,
      stats,
      loading,
      error,
      refreshProjects,
      selectProject,
      createProject,
      updateProject,
      deleteProject,
      createTask,
      updateTask,
      deleteTask,
      addMember,
      updateMemberRole,
      removeMember,
      refreshProjectData
    }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
};
