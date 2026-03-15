import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ticketsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiPlus, FiSearch, FiFilter, FiClock, FiAlertCircle, FiCheckCircle, FiUser, FiArrowRight } from 'react-icons/fi';

const Tickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchTickets();
  }, [statusFilter, priorityFilter]);

  const fetchTickets = async () => {
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      
      const response = await ticketsAPI.getAll(params);
      setTickets(response.data);
    } catch (error) {
      toast.error('Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  const filteredTickets = tickets.filter(ticket =>
    ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ticket.ticket_number.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPriorityClass = (priority) => {
    switch (priority) {
      case 'critical': return 'priority-critical';
      case 'high': return 'priority-high';
      case 'medium': return 'priority-medium';
      case 'low': return 'priority-low';
      default: return '';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'open': return <FiAlertCircle style={{ color: 'var(--accent-cyan)' }} />;
      case 'in_progress': return <FiClock style={{ color: 'var(--accent-yellow)' }} />;
      case 'resolved': return <FiCheckCircle style={{ color: 'var(--accent-green)' }} />;
      default: return <FiCheckCircle style={{ color: 'var(--text-secondary)' }} />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3"
      >
        <div>
          <h2 className="neon-text mb-2">TICKETS</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Manage and track all support requests
          </p>
        </div>
        <Link to="/tickets/new" className="btn-gaming d-flex align-items-center gap-2">
          <FiPlus /> New Ticket
        </Link>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="gaming-card mb-4"
      >
        <div className="row g-3 align-items-center">
          <div className="col-md-4">
            <div className="position-relative">
              <FiSearch style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-cyan)' }} />
              <input
                type="text"
                className="gaming-input w-100"
                placeholder="Search tickets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>
          <div className="col-md-3">
            <select
              className="gaming-input w-100"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="gaming-input w-100"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="">All Priority</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="col-md-2">
            <button
              className="btn-gaming-secondary w-100"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('');
                setPriorityFilter('');
              }}
            >
              Clear
            </button>
          </div>
        </div>
      </motion.div>

      {/* Tickets List */}
      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <div className="loading-spinner"></div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="gaming-card text-center py-5"
        >
          <FiAlertCircle style={{ fontSize: '48px', color: 'var(--text-secondary)', marginBottom: '16px' }} />
          <h5 style={{ color: 'var(--text-secondary)' }}>No tickets found</h5>
          <p style={{ color: 'var(--text-secondary)' }}>Create a new ticket or adjust your filters</p>
        </motion.div>
      ) : (
        <div className="row g-3">
          <AnimatePresence>
            {filteredTickets.map((ticket, index) => (
              <motion.div
                key={ticket.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
                className="col-12 col-lg-6"
              >
                <motion.div
                  className="gaming-card"
                  style={{ cursor: 'pointer' }}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  {/* Ticket Header */}
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <span className="gaming-badge badge-medium me-2">
                        {ticket.ticket_number}
                      </span>
                      <span className={`gaming-badge badge-${ticket.priority}`}>
                        {ticket.priority}
                      </span>
                    </div>
                    {getStatusIcon(ticket.status)}
                  </div>

                  {/* Ticket Subject */}
                  <h5 className="mb-2" style={{ fontWeight: '600' }}>
                    {ticket.subject}
                  </h5>
                  <p className="mb-3" style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                    {ticket.description?.substring(0, 100)}...
                  </p>

                  {/* Ticket Meta */}
                  <div className="d-flex justify-content-between align-items-center pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                    <div className="d-flex align-items-center gap-2" style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                      <FiUser />
                      <span>{ticket.user?.full_name || 'Unknown'}</span>
                    </div>
                    <div className="d-flex align-items-center gap-2" style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                      <FiClock />
                      <span>{formatDate(ticket.created_at)}</span>
                    </div>
                    <FiArrowRight style={{ color: 'var(--accent-cyan)' }} />
                  </div>

                  {/* SLA Warning */}
                  {ticket.resolution_deadline && new Date(ticket.resolution_deadline) < new Date() && 
                   !['resolved', 'closed'].includes(ticket.status) && (
                    <div className="mt-3 p-2" style={{ 
                      background: 'rgba(255, 59, 59, 0.1)', 
                      borderRadius: '8px',
                      border: '1px solid var(--accent-red)',
                      color: 'var(--accent-red)',
                      fontSize: '12px'
                    }}>
                      ⚠️ SLA Breached - Action Required
                    </div>
                  )}
                </motion.div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default Tickets;

