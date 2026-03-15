import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ticketsAPI, helpTopicsAPI, departmentsAPI } from '../services/api';
import { toast } from 'react-toastify';
import { FiSend, FiX, FiAlertCircle } from 'react-icons/fi';

const CreateTicket = () => {
  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    priority: 'medium',
    help_topic_id: '',
    department_id: ''
  });
  const [topics, setTopics] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [topicsRes, deptsRes] = await Promise.all([
        helpTopicsAPI.getAll(),
        departmentsAPI.getAll()
      ]);
      setTopics(topicsRes.data);
      setDepartments(deptsRes.data);
    } catch (error) {
      toast.error('Failed to load form data');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.subject.trim() || !formData.description.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const data = {
        ...formData,
        help_topic_id: formData.help_topic_id ? parseInt(formData.help_topic_id) : null,
        department_id: formData.department_id ? parseInt(formData.department_id) : null
      };
      
      const response = await ticketsAPI.create(data);
      toast.success(`Ticket created: ${response.data.ticket_number}`);
      navigate(`/tickets/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4"
      >
        <h2 className="neon-text mb-2">CREATE NEW TICKET</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Submit a new support request to our IT team
        </p>
      </motion.div>

      <div className="row">
        <div className="col-lg-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="gaming-card"
          >
            <form onSubmit={handleSubmit}>
              {/* Subject */}
              <div className="mb-4">
                <label style={{ 
                  color: 'var(--text-secondary)', 
                  fontSize: '12px', 
                  letterSpacing: '2px', 
                  marginBottom: '8px', 
                  display: 'block' 
                }}>
                  SUBJECT *
                </label>
                <input
                  type="text"
                  name="subject"
                  className="gaming-input w-100"
                  placeholder="Brief description of the issue"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Description */}
              <div className="mb-4">
                <label style={{ 
                  color: 'var(--text-secondary)', 
                  fontSize: '12px', 
                  letterSpacing: '2px', 
                  marginBottom: '8px', 
                  display: 'block' 
                }}>
                  DESCRIPTION *
                </label>
                <textarea
                  name="description"
                  className="gaming-input w-100"
                  placeholder="Provide detailed information about your issue..."
                  value={formData.description}
                  onChange={handleChange}
                  rows="6"
                  required
                  style={{ resize: 'vertical' }}
                />
              </div>

              {/* Priority */}
              <div className="mb-4">
                <label style={{ 
                  color: 'var(--text-secondary)', 
                  fontSize: '12px', 
                  letterSpacing: '2px', 
                  marginBottom: '8px', 
                  display: 'block' 
                }}>
                  PRIORITY
                </label>
                <div className="d-flex gap-3 flex-wrap">
                  {['low', 'medium', 'high', 'critical'].map((priority) => (
                    <label
                      key={priority}
                      className="d-flex align-items-center gap-2"
                      style={{ cursor: 'pointer' }}
                    >
                      <input
                        type="radio"
                        name="priority"
                        value={priority}
                        checked={formData.priority === priority}
                        onChange={handleChange}
                        style={{ accentColor: 'var(--accent-cyan)' }}
                      />
                      <span className={`gaming-badge badge-${priority}`}>
                        {priority}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Help Topic */}
              <div className="mb-4">
                <label style={{ 
                  color: 'var(--text-secondary)', 
                  fontSize: '12px', 
                  letterSpacing: '2px', 
                  marginBottom: '8px', 
                  display: 'block' 
                }}>
                  CATEGORY
                </label>
                <select
                  name="help_topic_id"
                  className="gaming-input w-100"
                  value={formData.help_topic_id}
                  onChange={handleChange}
                >
                  <option value="">Select a category</option>
                  {topics.map(topic => (
                    <option key={topic.id} value={topic.id}>
                      {topic.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Department */}
              <div className="mb-4">
                <label style={{ 
                  color: 'var(--text-secondary)', 
                  fontSize: '12px', 
                  letterSpacing: '2px', 
                  marginBottom: '8px', 
                  display: 'block' 
                }}>
                  DEPARTMENT
                </label>
                <select
                  name="department_id"
                  className="gaming-input w-100"
                  value={formData.department_id}
                  onChange={handleChange}
                >
                  <option value="">Select department</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Buttons */}
              <div className="d-flex gap-3 justify-content-end">
                <button
                  type="button"
                  className="btn-gaming-secondary"
                  onClick={() => navigate('/tickets')}
                >
                  <FiX className="me-2" /> Cancel
                </button>
                <button
                  type="submit"
                  className="btn-gaming"
                  disabled={submitting}
                >
                  {submitting ? (
                    <span className="loading-spinner" style={{ width: '20px', height: '20px' }}></span>
                  ) : (
                    <><FiSend className="me-2" /> Submit Ticket</>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>

        {/* Info Sidebar */}
        <div className="col-lg-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="gaming-card mb-3"
          >
            <h5 className="mb-3" style={{ color: 'var(--accent-cyan)' }}>
              <FiAlertCircle className="me-2" />
              SLA Response Times
            </h5>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="gaming-badge badge-critical">Critical</span>
              <span style={{ color: 'var(--text-secondary)' }}>10 min</span>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="gaming-badge badge-high">High</span>
              <span style={{ color: 'var(--text-secondary)' }}>30 min</span>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="gaming-badge badge-medium">Medium</span>
              <span style={{ color: 'var(--text-secondary)' }}>2 hours</span>
            </div>
            <div className="d-flex justify-content-between align-items-center">
              <span className="gaming-badge badge-low">Low</span>
              <span style={{ color: 'var(--text-secondary)' }}>4 hours</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="gaming-card"
          >
            <h5 className="mb-3" style={{ color: 'var(--accent-purple)' }}>
              Need Help?
            </h5>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              Check our Knowledge Base for quick solutions to common issues.
            </p>
            <button
              className="btn-gaming-secondary w-100"
              onClick={() => navigate('/knowledge-base')}
            >
              Browse Knowledge Base
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default CreateTicket;

