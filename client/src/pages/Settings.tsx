import React, { useState, useEffect } from 'react';
import { useProject } from '../context/ProjectContext.js';
import { useNavigate } from 'react-router-dom';
import { 
  Settings as SettingsIcon, 
  Trash2, 
  AlertTriangle,
  CheckCircle2,
  Lock
} from 'lucide-react';

const Settings: React.FC = () => {
  const { currentProject, updateProject, deleteProject, refreshProjects } = useProject();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const navigate = useNavigate();

  // Load project data
  useEffect(() => {
    if (currentProject) {
      setName(currentProject.name);
      setDescription(currentProject.description || '');
      setSuccess(null);
      setError(null);
    }
  }, [currentProject?.id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setSuccess(null);
    setError(null);

    const ok = await updateProject(name.trim(), description.trim());
    setLoading(false);

    if (ok) {
      setSuccess('Project details updated successfully!');
      setTimeout(() => setSuccess(null), 4000);
      refreshProjects();
    } else {
      setError('Failed to update project details.');
    }
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirm !== currentProject?.name) {
      setDeleteError('Confirmation name does not match');
      return;
    }

    setDeleteLoading(true);
    setDeleteError(null);
    
    const ok = await deleteProject();
    setDeleteLoading(false);

    if (ok) {
      alert('Project deleted successfully.');
      navigate('/');
      // Trigger full projects list reload
      refreshProjects();
    } else {
      setDeleteError('Failed to delete project. Only Project Admins can delete projects.');
    }
  };

  const isAdmin = currentProject?.role === 'ADMIN';

  if (!currentProject) {
    return (
      <div style={{ color: 'var(--text-secondary)' }}>
        No project selected.
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '800px' }}>
      
      {/* Page Header */}
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Project Settings</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Configure details and parameters for this workspace</p>
      </div>

      {/* Permissions banner for Members */}
      {!isAdmin && (
        <div style={{
          backgroundColor: 'rgba(245, 158, 11, 0.05)',
          border: '1px solid rgba(245, 158, 11, 0.1)',
          color: 'var(--accent-warning)',
          padding: '16px 20px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '0.9rem'
        }}>
          <Lock size={18} style={{ flexShrink: 0 }} />
          <span>You are viewing these settings as a **Member**. Only Project Admins can update configurations or delete this workspace.</span>
        </div>
      )}

      {/* Project Details Form */}
      <div className="glass-panel" style={{ padding: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '28px' }}>
          <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.03)', color: 'var(--text-secondary)' }}>
            <SettingsIcon size={20} />
          </div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>General Information</h3>
        </div>

        {success && (
          <div style={{
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            color: '#10b981',
            padding: '12px 16px',
            borderRadius: '6px',
            fontSize: '0.9rem',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle2 size={16} /> {success}
          </div>
        )}

        {error && (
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
            <AlertTriangle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleUpdate}>
          <div className="input-group">
            <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Project Name</label>
            <input
              type="text"
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!isAdmin || loading}
              required
            />
          </div>

          <div className="input-group" style={{ marginBottom: '28px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Project Description</label>
            <textarea
              className="input-field"
              rows={4}
              style={{ resize: 'none' }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={!isAdmin || loading}
            />
          </div>

          {isAdmin && (
            <button 
              type="submit" 
              className="glow-button"
              disabled={loading}
              style={{ display: 'flex', justifyContent: 'center' }}
            >
              {loading ? <div className="spinner" /> : 'Save Changes'}
            </button>
          )}
        </form>
      </div>

      {/* Danger Zone (Admin only) */}
      {isAdmin && (
        <div className="glass-panel" style={{ 
          padding: '32px', 
          border: '1px solid rgba(239, 68, 68, 0.15)',
          backgroundColor: 'rgba(239, 68, 68, 0.01)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--accent-danger-glow)', color: 'var(--accent-danger)' }}>
              <Trash2 size={20} />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--accent-danger)' }}>Danger Zone</h3>
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '24px', lineHeight: 1.5 }}>
            Deleting this project is **permanent** and will destroy all associated tasks, comments, and member link records. This action cannot be undone.
          </p>

          {deleteError && (
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              color: '#ef4444',
              padding: '12px 16px',
              borderRadius: '6px',
              fontSize: '0.9rem',
              marginBottom: '20px'
            }}>
              {deleteError}
            </div>
          )}

          <form onSubmit={handleDelete} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>
                To confirm, type <strong style={{ color: 'white' }}>{currentProject.name}</strong> below:
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Type project name..."
                style={{ maxWidth: '400px' }}
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                required
              />
            </div>
            
            <button 
              type="submit" 
              className="btn-danger" 
              style={{ width: 'fit-content', display: 'flex', justifyContent: 'center' }}
              disabled={deleteConfirm !== currentProject.name || deleteLoading}
            >
              {deleteLoading ? <div className="spinner" /> : 'Delete Project'}
            </button>
          </form>
        </div>
      )}

    </div>
  );
};

export default Settings;
