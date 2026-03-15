import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FiUsers, FiBook, FiClock, FiSettings, FiPlus, FiEdit2, 
  FiTrash2, FiX, FiSave, FiShield, FiDatabase, FiMail, FiKey
} from 'react-icons/fi';
import { usersAPI, helpTopicsAPI, departmentsAPI, slaAPI } from '../services/api';
import { toast } from 'react-toastify';

const Admin = () => {
  const [activeTab, setActiveTab] = useState('users');
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [users, setUsers] = useState([]);
  const [helpTopics, setHelpTopics] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [slaRules, setSlaRules] = useState([]);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [saving, setSaving] = useState(false);
  
  // Password reset state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [resettingUser, setResettingUser] = useState(null);

  // Handler for opening reset password modal
  const handleResetPassword = (user) => {
    setResettingUser(user);
    setResetPassword('');
    setShowResetModal(true);
  };

  // Handler for submitting password reset
  const handleSubmitResetPassword = async () => {
    if (!resetPassword || resetPassword.length < 4) {
      toast.error('Password must be at least 4 characters');
      return;
    }
    
    try {
      await usersAPI.resetPassword(resettingUser.id, resetPassword);
      toast.success(`Password for ${resettingUser.email} has been reset successfully`);
      setShowResetModal(false);
      setResettingUser(null);
      setResetPassword('');
    } catch (error) {
      toast.error('Failed to reset password');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, topicsRes, deptsRes, slaRes] = await Promise.all([
        usersAPI.getAll(),
        helpTopicsAPI.getAll(),
        departmentsAPI.getAll(),
        slaAPI.getAll()
      ]);
      setUsers(usersRes.data);
      setHelpTopics(topicsRes.data);
      setDepartments(deptsRes.data);
      setSlaRules(slaRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = (type) => {
    setModalType(type);
    setEditingItem(null);
    setFormData(getEmptyForm(type));
    setShowModal(true);
  };

  const handleEdit = (type, item) => {
    setModalType(type);
    setEditingItem(item);
    setFormData({ ...item });
    setShowModal(true);
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    
    try {
      switch (type) {
        case 'user':
          await usersAPI.update(id, { is_active: false });
          break;
        case 'helpTopic':
          await helpTopicsAPI.delete(id);
          break;
        case 'department':
          await departmentsAPI.delete(id);
          break;
        case 'sla':
          await slaAPI.update(id, { deleted: true });
          break;
      }
      toast.success('Item deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete item');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (modalType === 'user') {
        if (editingItem) {
          await usersAPI.update(editingItem.id, formData);
          toast.success('User updated successfully');
        }
      } else if (modalType === 'helpTopic') {
        if (editingItem) {
          await helpTopicsAPI.update(editingItem.id, formData);
          toast.success('Help topic updated successfully');
        } else {
          await helpTopicsAPI.create(formData);
          toast.success('Help topic created successfully');
        }
      } else if (modalType === 'department') {
        if (editingItem) {
          await departmentsAPI.update(editingItem.id, formData);
          toast.success('Department updated successfully');
        } else {
          await departmentsAPI.create(formData);
          toast.success('Department created successfully');
        }
      } else if (modalType === 'sla') {
        if (editingItem) {
          await slaAPI.update(editingItem.id, formData);
          toast.success('SLA rule updated successfully');
        } else {
          await slaAPI.create(formData);
          toast.success('SLA rule created successfully');
        }
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const getEmptyForm = (type) => {
    switch (type) {
      case 'user':
        return { full_name: '', email: '', role: 'end_user', department: '' };
      case 'helpTopic':
        return { name: '', description: '', category: 'Hardware' };
      case 'department':
        return { name: '', description: '' };
      case 'sla':
        return { priority: 'medium', response_time_hours: 2, resolution_time_hours: 8 };
      default:
        return {};
    }
  };

  const tabs = [
    { id: 'users', icon: <FiUsers />, label: 'Users' },
    { id: 'helpTopics', icon: <FiBook />, label: 'Help Topics' },
    { id: 'departments', icon: <FiDatabase />, label: 'Departments' },
    { id: 'sla', icon: <FiClock />, label: 'SLA Rules' },
  ];

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '60vh' }}>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4"
      >
        <h2 className="neon-text mb-2">ADMIN PANEL</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Manage users, help topics, departments, and SLA rules
        </p>
      </motion.div>

      {/* Tabs */}
      <div className="gaming-card mb-4">
        <div className="d-flex gap-2 flex-wrap">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`btn-gaming ${activeTab !== tab.id ? 'btn-gaming-secondary' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="gaming-card">
        {/* Users Tab */}
        {activeTab === 'users' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 style={{ color: 'var(--accent-cyan)' }}>
                <FiUsers className="me-2" />
                User Management
              </h5>
              <button className="btn-gaming" onClick={() => handleAdd('user')}>
                <FiPlus className="me-2" /> Add User
              </button>
            </div>

            <div className="table-responsive">
              <table className="table" style={{ color: 'var(--text-primary)' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td className="py-3">
                        <div className="d-flex align-items-center gap-2">
                          <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 'bold',
                            color: 'var(--bg-dark)',
                            fontSize: '12px'
                          }}>
                            {user.full_name?.charAt(0)}
                          </div>
                          {user.full_name}
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <span className={`gaming-badge badge-${user.role === 'admin' ? 'critical' : user.role === 'engineer' ? 'high' : 'medium'}`}>
                          {user.role}
                        </span>
                      </td>
                      <td>{user.department || '-'}</td>
                      <td>
                        <span className={`gaming-badge ${user.is_active ? 'badge-low' : 'badge-critical'}`}>
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn-gaming-secondary btn-sm me-1"
                          onClick={() => handleEdit('user', user)}
                          title="Edit User"
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="btn-gaming-secondary btn-sm me-1"
                          onClick={() => handleResetPassword(user)}
                          title="Reset Password"
                          style={{ color: 'var(--accent-cyan)' }}
                        >
                          <FiKey />
                        </button>
                        <button
                          className="btn-gaming-secondary btn-sm"
                          onClick={() => handleDelete('user', user.id)}
                          style={{ color: 'var(--accent-red)' }}
                          title="Delete User"
                        >
                          <FiTrash2 />
                        </button>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* Help Topics Tab */}
        {activeTab === 'helpTopics' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 style={{ color: 'var(--accent-cyan)' }}>
                <FiBook className="me-2" />
                Help Topics
              </h5>
              <button className="btn-gaming" onClick={() => handleAdd('helpTopic')}>
                <FiPlus className="me-2" /> Add Topic
              </button>
            </div>

            <div className="row g-3">
              {helpTopics.map(topic => (
                <div key={topic.id} className="col-md-6 col-lg-4">
                  <div className="gaming-card" style={{ padding: '16px' }}>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h6 className="mb-0">{topic.name}</h6>
                      <div>
                        <button
                          className="btn-gaming-secondary btn-sm me-1"
                          onClick={() => handleEdit('helpTopic', topic)}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="btn-gaming-secondary btn-sm"
                          onClick={() => handleDelete('helpTopic', topic.id)}
                          style={{ color: 'var(--accent-red)' }}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                      {topic.description || 'No description'}
                    </p>
                    <span className="gaming-badge badge-medium">{topic.category}</span>
                  </div>
                </div>
              ))}
              {helpTopics.length === 0 && (
                <div className="col-12 text-center py-4" style={{ color: 'var(--text-secondary)' }}>
                  No help topics found. Create one to get started.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Departments Tab */}
        {activeTab === 'departments' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 style={{ color: 'var(--accent-cyan)' }}>
                <FiDatabase className="me-2" />
                Departments
              </h5>
              <button className="btn-gaming" onClick={() => handleAdd('department')}>
                <FiPlus className="me-2" /> Add Department
              </button>
            </div>

            <div className="row g-3">
              {departments.map(dept => (
                <div key={dept.id} className="col-md-6 col-lg-4">
                  <div className="gaming-card" style={{ padding: '16px' }}>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h6 className="mb-0">{dept.name}</h6>
                      <div>
                        <button
                          className="btn-gaming-secondary btn-sm me-1"
                          onClick={() => handleEdit('department', dept)}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="btn-gaming-secondary btn-sm"
                          onClick={() => handleDelete('department', dept.id)}
                          style={{ color: 'var(--accent-red)' }}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                      {dept.description || 'No description'}
                    </p>
                  </div>
                </div>
              ))}
              {departments.length === 0 && (
                <div className="col-12 text-center py-4" style={{ color: 'var(--text-secondary)' }}>
                  No departments found. Create one to get started.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* SLA Rules Tab */}
        {activeTab === 'sla' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 style={{ color: 'var(--accent-cyan)' }}>
                <FiClock className="me-2" />
                SLA Rules
              </h5>
              <button className="btn-gaming" onClick={() => handleAdd('sla')}>
                <FiPlus className="me-2" /> Add SLA Rule
              </button>
            </div>

            <div className="table-responsive">
              <table className="table" style={{ color: 'var(--text-primary)' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <th>Priority</th>
                    <th>Response Time</th>
                    <th>Resolution Time</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {slaRules.map(rule => (
                    <tr key={rule.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td>
                        <span className={`gaming-badge badge-${rule.priority}`}>
                          {rule.priority}
                        </span>
                      </td>
                      <td>{rule.response_time_hours} hours</td>
                      <td>{rule.resolution_time_hours} hours</td>
                      <td>
                        <button
                          className="btn-gaming-secondary btn-sm me-2"
                          onClick={() => handleEdit('sla', rule)}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="btn-gaming-secondary btn-sm"
                          onClick={() => handleDelete('sla', rule.id)}
                          style={{ color: 'var(--accent-red)' }}
                        >
                          <FiTrash2 />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000
        }} onClick={() => setShowModal(false)}>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="gaming-card"
            style={{ maxWidth: '500px', width: '90%', maxHeight: '80vh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="mb-0" style={{ color: 'var(--accent-cyan)' }}>
                {editingItem ? 'Edit' : 'Add'} {modalType === 'helpTopic' ? 'Help Topic' : modalType === 'sla' ? 'SLA Rule' : modalType === 'user' ? 'User' : 'Department'}
              </h5>
              <button className="btn-gaming-secondary btn-sm" onClick={() => setShowModal(false)}>
                <FiX />
              </button>
            </div>

            {/* User Form */}
            {modalType === 'user' && (
              <div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Full Name</label>
                  <input
                    type="text"
                    className="gaming-input w-100"
                    value={formData.full_name || ''}
                    onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Email</label>
                  <input
                    type="email"
                    className="gaming-input w-100"
                    value={formData.email || ''}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Role</label>
                  <select
                    className="gaming-input w-100"
                    value={formData.role || 'end_user'}
                    onChange={e => setFormData({ ...formData, role: e.target.value })}
                  >
                    <option value="end_user">End User</option>
                    <option value="agent">Service Desk Agent</option>
                    <option value="engineer">Engineer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Department</label>
                  <input
                    type="text"
                    className="gaming-input w-100"
                    value={formData.department || ''}
                    onChange={e => setFormData({ ...formData, department: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Help Topic Form */}
            {modalType === 'helpTopic' && (
              <div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Name</label>
                  <input
                    type="text"
                    className="gaming-input w-100"
                    value={formData.name || ''}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Description</label>
                  <textarea
                    className="gaming-input w-100"
                    rows="3"
                    value={formData.description || ''}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Category</label>
                  <select
                    className="gaming-input w-100"
                    value={formData.category || 'Hardware'}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="Hardware">Hardware</option>
                    <option value="Software">Software</option>
                    <option value="Network">Network</option>
                    <option value="Access Request">Access Request</option>
                    <option value="Email Issue">Email Issue</option>
                    <option value="VPN">VPN</option>
                    <option value="Password Reset">Password Reset</option>
                  </select>
                </div>
              </div>
            )}

            {/* Department Form */}
            {modalType === 'department' && (
              <div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Name</label>
                  <input
                    type="text"
                    className="gaming-input w-100"
                    value={formData.name || ''}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Description</label>
                  <textarea
                    className="gaming-input w-100"
                    rows="3"
                    value={formData.description || ''}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* SLA Form */}
            {modalType === 'sla' && (
              <div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Priority</label>
                  <select
                    className="gaming-input w-100"
                    value={formData.priority || 'medium'}
                    onChange={e => setFormData({ ...formData, priority: e.target.value })}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Response Time (hours)</label>
                  <input
                    type="number"
                    className="gaming-input w-100"
                    value={formData.response_time_hours || ''}
                    onChange={e => setFormData({ ...formData, response_time_hours: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Resolution Time (hours)</label>
                  <input
                    type="number"
                    className="gaming-input w-100"
                    value={formData.resolution_time_hours || ''}
                    onChange={e => setFormData({ ...formData, resolution_time_hours: parseFloat(e.target.value) })}
                  />
                </div>
              </div>
            )}

            <div className="d-flex gap-2 mt-4">
              <button
                className="btn-gaming flex-grow-1"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? 'Saving...' : <><FiSave className="me-2" /> Save</>}
              </button>
              <button
                className="btn-gaming-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default Admin;

