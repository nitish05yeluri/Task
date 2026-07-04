import React, { useState, useEffect } from 'react';
import { useProject } from '../context/ProjectContext.js';
import { useAuth } from '../context/AuthContext.js';
import { 
  UserPlus, 
  Users, 
  Shield, 
  UserCheck, 
  Trash2, 
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

const Team: React.FC = () => {
  const { dbUser } = useAuth();
  const { 
    currentProject, 
    members, 
    addMember, 
    updateMemberRole, 
    removeMember,
    refreshProjectData,
    loading 
  } = useProject();

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Sync data on load
  useEffect(() => {
    if (currentProject?.id) {
      refreshProjectData();
    }
  }, [currentProject?.id]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setFormLoading(true);
    setFormError(null);
    setFormSuccess(null);

    const result = await addMember(inviteEmail.trim(), inviteRole);
    setFormLoading(false);

    if (result) {
      setInviteEmail('');
      setFormSuccess(`Successfully added ${result.user.name} to the team!`);
      // Auto clear success message after 4s
      setTimeout(() => setFormSuccess(null), 4000);
    } else {
      setFormError('Failed to add user. Verify the email address corresponds to an active account.');
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    const success = await updateMemberRole(userId, newRole);
    if (!success) {
      alert('Failed to update member role.');
    }
  };

  const handleRemove = async (userId: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove ${name} from this project?`)) {
      const success = await removeMember(userId);
      if (!success) {
        alert('Failed to remove member. Verify admin status or try again.');
      }
    }
  };

  const isAdmin = currentProject?.role === 'ADMIN';

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Page Header */}
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Team Workspace</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Invite and manage project collaborators</p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: isAdmin ? '1.2fr 1.8fr' : '1fr',
        gap: '28px',
        alignItems: 'flex-start'
      }} className="team-grid">
        
        {/* Invite Member form (Admin only) */}
        {isAdmin && (
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
              <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--accent-primary-glow)', color: 'var(--accent-primary)' }}>
                <UserPlus size={20} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Add Team Member</h3>
            </div>

            {formError && (
              <div style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                color: '#ef4444',
                padding: '12px 16px',
                borderRadius: '6px',
                fontSize: '0.88rem',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} /> {formError}
              </div>
            )}

            {formSuccess && (
              <div style={{
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                color: '#10b981',
                padding: '12px 16px',
                borderRadius: '6px',
                fontSize: '0.88rem',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} /> {formSuccess}
              </div>
            )}

            <form onSubmit={handleInvite}>
              <div className="input-group">
                <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>User Email Address</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="colleague@company.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Note: Users must have already registered an account in the system to be added.
                </span>
              </div>

              <div className="input-group" style={{ marginBottom: '28px' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 500 }}>Role in Project</label>
                <select
                  className="input-field"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  <option value="MEMBER">Member (Read & Edit Tasks)</option>
                  <option value="ADMIN">Admin (Full Control)</option>
                </select>
              </div>

              <button 
                type="submit" 
                className="glow-button" 
                style={{ width: '100%', padding: '12px', display: 'flex', justifyContent: 'center' }}
                disabled={formLoading}
              >
                {formLoading ? <div className="spinner" /> : 'Add Member'}
              </button>
            </form>
          </div>
        )}

        {/* Directory List */}
        <div className="glass-panel" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.03)', color: 'var(--text-secondary)' }}>
              <Users size={20} />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Active Members ({members.length})</h3>
          </div>

          {loading && members.length === 0 ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <div className="spinner" />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {members.map((m) => {
                const isSelf = m.userId === dbUser?.id;
                return (
                  <div 
                    key={m.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '16px',
                      backgroundColor: 'rgba(255, 255, 255, 0.01)',
                      border: '1px solid var(--glass-border)',
                      borderRadius: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', overflow: 'hidden' }}>
                      {/* Avatar */}
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--bg-tertiary)',
                        border: '1px solid var(--glass-border)',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        color: m.role === 'ADMIN' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: 600,
                        flexShrink: 0
                      }}>
                        {m.user.name[0].toUpperCase()}
                      </div>

                      {/* Info */}
                      <div style={{ overflow: 'hidden', paddingRight: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{m.user.name}</span>
                          {isSelf && (
                            <span style={{ 
                              fontSize: '0.7rem', 
                              backgroundColor: 'rgba(255, 255, 255, 0.05)', 
                              padding: '2px 6px',
                              borderRadius: '4px',
                              color: 'var(--text-muted)',
                              fontWeight: 600
                            }}>
                              You
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {m.user.email}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                      {/* Role representation or selector */}
                      {isAdmin && !isSelf ? (
                        <select
                          className="input-field"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', width: 'auto' }}
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.userId, e.target.value)}
                        >
                          <option value="MEMBER">Member</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      ) : (
                        <span style={{ 
                          fontSize: '0.75rem', 
                          fontWeight: 600,
                          color: m.role === 'ADMIN' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          textTransform: 'uppercase',
                          backgroundColor: m.role === 'ADMIN' ? 'var(--accent-primary-glow)' : 'rgba(255, 255, 255, 0.03)',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: m.role === 'ADMIN' ? '1px solid rgba(99, 102, 241, 0.1)' : '1px solid var(--glass-border)'
                        }}>
                          {m.role === 'ADMIN' ? <Shield size={12} /> : <UserCheck size={12} />}
                          {m.role}
                        </span>
                      )}

                      {/* Remove Button */}
                      {isAdmin && !isSelf && (
                        <button 
                          onClick={() => handleRemove(m.userId, m.user.name)}
                          style={{ 
                            color: 'var(--accent-danger)', 
                            cursor: 'pointer',
                            padding: '6px',
                            borderRadius: '6px',
                            backgroundColor: 'rgba(239, 68, 68, 0.05)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid rgba(239, 68, 68, 0.1)'
                          }}
                          title="Remove Member"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      <style>{`
        @media (max-width: 991px) {
          .team-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

    </div>
  );
};

export default Team;
