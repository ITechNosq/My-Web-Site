import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ticketsAPI, usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { 
  FiArrowLeft, FiClock, FiUser, FiMessageSquare, FiSend, 
  FiCheckCircle, FiAlertCircle, FiEdit2, FiLink, FiPlus,
  FiCpu, FiX, FiSave, FiTrash2, FiZap
} from 'react-icons/fi';

const TicketDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState(false);
  
  // Additional contacts (customers)
  const [additionalContacts, setAdditionalContacts] = useState([]);
  const [showContactForm, setShowContactForm] = useState(false);
  const [newContactEmail, setNewContactEmail] = useState('');
  
  // AI Assistant
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  
  // Edit mode
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  
  // Merge ticket
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [mergeTicketNumber, setMergeTicketNumber] = useState('');
  const [merging, setMerging] = useState(false);

  useEffect(() => {
    fetchTicketDetails();
    if (hasRole(['admin', 'agent', 'engineer'])) {
      fetchEngineers();
    }
  }, [id]);

  const fetchTicketDetails = async () => {
    try {
      const response = await ticketsAPI.getById(id);
      setTicket(response.data);
      setComments(response.data.comments || []);
    } catch (error) {
      toast.error('Failed to load ticket');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const fetchEngineers = async () => {
    try {
      const response = await usersAPI.getEngineers();
      setEngineers(response.data);
    } catch (error) {
      console.error('Failed to load engineers');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const response = await ticketsAPI.addComment(id, { content: newComment });
      setComments([...comments, response.data]);
      setNewComment('');
      toast.success('Comment added');
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    setUpdating(true);
    try {
      await ticketsAPI.update(id, { status: newStatus });
      fetchTicketDetails();
      toast.success(`Status updated to ${newStatus}`);
    } catch (error) {
      toast.error('Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignEngineer = async (engineerId) => {
    setUpdating(true);
    try {
      await ticketsAPI.update(id, { assigned_engineer_id: engineerId, status: 'in_progress' });
      fetchTicketDetails();
      toast.success('Engineer assigned');
    } catch (error) {
      toast.error('Failed to assign engineer');
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdatePriority = async (newPriority) => {
    setUpdating(true);
    try {
      await ticketsAPI.update(id, { priority: newPriority });
      fetchTicketDetails();
      toast.success(`Priority updated to ${newPriority}`);
    } catch (error) {
      toast.error('Failed to update priority');
    } finally {
      setUpdating(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const getTimeRemaining = (deadline) => {
    if (!deadline) return null;
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const diff = deadlineDate - now;
    
    if (diff < 0) return { text: 'Breached', class: 'text-danger' };
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return { text: `${days}d ${hours % 24}h`, class: 'text-success' };
    }
    return { text: `${hours}h ${minutes}m`, class: hours < 2 ? 'text-warning' : 'text-success' };
  };

  if (loading) {
    return (
      <div className="d-flex justify-content" style={{ height: '60vh-center align-items-center' }}>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4"
      >
        <button
          onClick={() => navigate('/tickets')}
          className="btn-gaming-secondary mb-3 d-flex align-items-center gap-2"
        >
          <FiArrowLeft /> Back to Tickets
        </button>
        
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3">
          <div>
            <div className="d-flex align-items-center gap-3 mb-2">
              <span className="gaming-badge badge-medium">{ticket.ticket_number}</span>
              <span className={`gaming-badge badge-${ticket.priority}`}>{ticket.priority}</span>
              <span className={`gaming-badge ${ticket.status === 'open' ? 'badge-medium' : ticket.status === 'resolved' ? 'badge-low' : 'badge-high'}`}>
                {ticket.status.replace('_', ' ')}
              </span>
            </div>
            <h3 className="neon-text">{ticket.subject}</h3>
          </div>
        </div>
      </motion.div>

      <div className="row">
        {/* Main Content */}
        <div className="col-lg-8">
          {/* Ticket Description */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="gaming-card mb-4"
          >
            <h5 className="mb-3" style={{ color: 'var(--accent-cyan)' }}>Description</h5>
            <p style={{ whiteSpace: 'pre-wrap' }}>{ticket.description}</p>
          </motion.div>

          {/* Comments Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="gaming-card"
          >
            <h5 className="mb-4" style={{ color: 'var(--accent-cyan)' }}>
              <FiMessageSquare className="me-2" />
              Comments ({comments.length})
            </h5>

            {/* Comment List */}
            <div className="mb-4" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {comments.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No comments yet</p>
              ) : (
                comments.map((comment, index) => (
                  <motion.div
                    key={comment.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-3 mb-3"
                    style={{
                      background: comment.is_internal ? 'rgba(255, 204, 0, 0.1)' : 'var(--bg-dark)',
                      borderRadius: '12px',
                      border: comment.is_internal ? '1px solid var(--accent-yellow)' : '1px solid var(--border-color)'
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <FiUser style={{ color: 'var(--accent-cyan)' }} />
                        <span style={{ fontWeight: '600' }}>{comment.user?.full_name || 'User'}</span>
                        {comment.is_internal && (
                          <span className="gaming-badge badge-high" style={{ fontSize: '10px' }}>Internal</span>
                        )}
                      </div>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                        {formatDate(comment.created_at)}
                      </span>
                    </div>
                    <p className="mb-0">{comment.content}</p>
                  </motion.div>
                ))
              )}
            </div>

            {/* Add Comment Form */}
            <form onSubmit={handleAddComment}>
              <div className="mb-3">
                <textarea
                  className="gaming-input w-100"
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows="3"
                />
              </div>
              <button
                type="submit"
                className="btn-gaming d-flex align-items-center gap-2"
                disabled={submitting || !newComment.trim()}
              >
                {submitting ? (
                  <span className="loading-spinner" style={{ width: '16px', height: '16px' }}></span>
                ) : (
                  <><FiSend /> Add Comment</>
                )}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="col-lg-4">
          {/* Ticket Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="gaming-card mb-3"
          >
            <h5 className="mb-3" style={{ color: 'var(--accent-cyan)' }}>Ticket Info</h5>
            
            <div className="mb-3">
              <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Created By</label>
              <p className="mb-0">{ticket.user?.full_name}</p>
            </div>
            
            <div className="mb-3">
              <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Created</label>
              <p className="mb-0">{formatDate(ticket.created_at)}</p>
            </div>

            <div className="mb-3">
              <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Source</label>
              <p className="mb-0 text-capitalize">{ticket.source}</p>
            </div>

            {ticket.help_topic && (
              <div className="mb-3">
                <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Category</label>
                <p className="mb-0">{ticket.help_topic.name}</p>
              </div>
            )}
          </motion.div>

          {/* SLA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="gaming-card mb-3"
          >
            <h5 className="mb-3" style={{ color: 'var(--accent-cyan)' }}>
              <FiClock className="me-2" />
              SLA
            </h5>
            
            <div className="mb-3">
              <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Response Deadline</label>
              {ticket.response_deadline && (
                <p className={`mb-0 ${getTimeRemaining(ticket.response_deadline)?.class}`}>
                  {getTimeRemaining(ticket.response_deadline)?.text}
                </p>
              )}
            </div>
            
            <div>
              <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Resolution Deadline</label>
              {ticket.resolution_deadline && (
                <p className={`mb-0 ${getTimeRemaining(ticket.resolution_deadline)?.class}`}>
                  {getTimeRemaining(ticket.resolution_deadline)?.text}
                </p>
              )}
            </div>
          </motion.div>

          {/* Actions for Agents/Engineers */}
          {hasRole(['admin', 'agent', 'engineer']) && (
            <>
              {/* Status Actions */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="gaming-card mb-3"
              >
                <h5 className="mb-3" style={{ color: 'var(--accent-cyan)' }}>Actions</h5>
                
                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Status</label>
                  <select
                    className="gaming-input w-100"
                    value={ticket.status}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    disabled={updating}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="pending">Pending</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Priority</label>
                  <select
                    className="gaming-input w-100"
                    value={ticket.priority}
                    onChange={(e) => handleUpdatePriority(e.target.value)}
                    disabled={updating}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Assign Engineer</label>
                  <select
                    className="gaming-input w-100"
                    value={ticket.assigned_engineer_id || ''}
                    onChange={(e) => handleAssignEngineer(e.target.value ? parseInt(e.target.value) : null)}
                    disabled={updating}
                  >
                    <option value="">Unassigned</option>
                    {engineers.map(eng => (
                      <option key={eng.id} value={eng.id}>{eng.full_name}</option>
                    ))}
                  </select>
                </div>
              </motion.div>

              {/* Assigned Engineer Info */}
              {ticket.assigned_engineer && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="gaming-card"
                >
                  <h5 className="mb-3" style={{ color: 'var(--accent-purple)' }}>Assigned Engineer</h5>
                  <div className="d-flex align-items-center gap-3">
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 'bold',
                      color: 'var(--bg-dark)'
                    }}>
                      {ticket.assigned_engineer.full_name?.charAt(0)}
                    </div>
                    <div>
                      <p className="mb-0" style={{ fontWeight: '600' }}>{ticket.assigned_engineer.full_name}</p>
                      <p className="mb-0" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {ticket.assigned_engineer.email}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* AI Assistant Panel */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="ai-panel mt-3"
              >
                <h5 className="mb-3" style={{ color: 'var(--accent-purple)' }}>
                  <FiCpu className="me-2" />
                  AI Assistant
                </h5>
                
                {aiLoading ? (
                  <div className="ai-typing">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                ) : aiSuggestion ? (
                  <div className="mb-3">
                    <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{aiSuggestion}</p>
                    <button
                      className="btn-gaming btn-sm mt-2"
                      onClick={() => {
                        setNewComment(aiSuggestion);
                        setAiSuggestion(null);
                      }}
                    >
                      <FiZap className="me-1" /> Use Suggestion
                    </button>
                  </div>
                ) : (
                  <button
                    className="btn-gaming-secondary w-100"
                    onClick={() => {
                      setAiLoading(true);
                      // Simulate AI response (in production, this would call an AI API)
                      setTimeout(() => {
                        const suggestions = [
                          "Please try restarting your device and check if the issue persists. If it does, we will escalate this to our Level 2 support team.",
                          "This appears to be a known issue. Please try clearing your browser cache and cookies, then try again.",
                          "I've identified a similar issue in our knowledge base. Please refer to KB-203 for detailed troubleshooting steps.",
                          "This issue requires system-level access. I have escalated it to our infrastructure team for immediate investigation."
                        ];
                        setAiSuggestion(suggestions[Math.floor(Math.random() * suggestions.length)]);
                        setAiLoading(false);
                      }, 1500);
                    }}
                  >
                    <FiZap className="me-2" /> Get AI Response
                  </button>
                )}
              </motion.div>

              {/* Edit Ticket Owner */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="gaming-card mt-3"
              >
                <h5 className="mb-3" style={{ color: 'var(--accent-cyan)' }}>
                  <FiEdit2 className="me-2" />
                  Ticket Owner
                </h5>
                
                {editMode ? (
                  <div>
                    <select
                      className="gaming-input w-100 mb-2"
                      value={editForm.user_id || ''}
                      onChange={(e) => setEditForm({ ...editForm, user_id: parseInt(e.target.value) })}
                    >
                      <option value="">Select User</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>{u.full_name} ({u.email})</option>
                      ))}
                    </select>
                    <div className="d-flex gap-2">
                      <button
                        className="btn-gaming btn-sm flex-grow-1"
                        onClick={async () => {
                          try {
                            await ticketsAPI.update(id, { user_id: editForm.user_id });
                            fetchTicketDetails();
                            setEditMode(false);
                            toast.success('Ticket owner updated');
                          } catch (error) {
                            toast.error('Failed to update owner');
                          }
                        }}
                      >
                        <FiSave className="me-1" /> Save
                      </button>
                      <button
                        className="btn-gaming-secondary btn-sm"
                        onClick={() => setEditMode(false)}
                      >
                        <FiX />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="mb-0" style={{ fontWeight: '600' }}>{ticket.user?.full_name}</p>
                      <p className="mb-0" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{ticket.user?.email}</p>
                    </div>
                    <button
                      className="btn-gaming-secondary btn-sm"
                      onClick={() => {
                        setEditForm({ user_id: ticket.user_id });
                        setEditMode(true);
                      }}
                    >
                      <FiEdit2 />
                    </button>
                  </div>
                )}
              </motion.div>

              {/* Additional Contacts */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45 }}
                className="gaming-card mt-3"
              >
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="mb-0" style={{ color: 'var(--accent-cyan)' }}>
                    <FiUser className="me-2" />
                    Additional Contacts
                  </h5>
                  <button
                    className="btn-gaming-secondary btn-sm"
                    onClick={() => setShowContactForm(!showContactForm)}
                  >
                    <FiPlus />
                  </button>
                </div>
                
                {showContactForm && (
                  <div className="mb-3">
                    <input
                      type="email"
                      className="gaming-input w-100 mb-2"
                      placeholder="Enter email address"
                      value={newContactEmail}
                      onChange={(e) => setNewContactEmail(e.target.value)}
                    />
                    <button
                      className="btn-gaming btn-sm w-100"
                      onClick={() => {
                        if (newContactEmail) {
                          setAdditionalContacts([...additionalContacts, { email: newContactEmail, id: Date.now() }]);
                          setNewContactEmail('');
                          setShowContactForm(false);
                          toast.success('Contact added');
                        }
                      }}
                    >
                      Add Contact
                    </button>
                  </div>
                )}
                
                {additionalContacts.length > 0 ? (
                  <div>
                    {additionalContacts.map((contact, index) => (
                      <div key={contact.id} className="d-flex justify-content-between align-items-center p-2 mb-2" style={{ background: 'var(--bg-dark)', borderRadius: '8px' }}>
                        <span style={{ fontSize: '14px' }}>{contact.email}</span>
                        <button
                          className="btn-gaming-secondary btn-sm"
                          onClick={() => {
                            setAdditionalContacts(additionalContacts.filter(c => c.id !== contact.id));
                          }}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No additional contacts</p>
                )}
              </motion.div>

              {/* Merge Ticket */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="gaming-card mt-3"
              >
                <h5 className="mb-3" style={{ color: 'var(--accent-cyan)' }}>
                  <FiLink className="me-2" />
                  Merge Ticket
                </h5>
                
                <button
                  className="btn-gaming-secondary w-100"
                  onClick={() => setShowMergeModal(true)}
                >
                  <FiLink className="me-2" /> Merge with Another Ticket
                </button>
              </motion.div>
            </>
          )}
        </div>
      </div>

      {/* Merge Modal */}
      <AnimatePresence>
        {showMergeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            style={{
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
            }}
            onClick={() => setShowMergeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="gaming-card"
              style={{ maxWidth: '500px', width: '90%' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h5 className="mb-0" style={{ color: 'var(--accent-cyan)' }}>Merge Ticket</h5>
                <button
                  className="btn-gaming-secondary btn-sm"
                  onClick={() => setShowMergeModal(false)}
                >
                  <FiX />
                </button>
              </div>
              
              <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                Enter the ticket number to merge with this ticket. The other ticket will be linked and marked as merged.
              </p>
              
              <input
                type="text"
                className="gaming-input w-100 mb-3"
                placeholder="Enter ticket number (e.g., INC-1001)"
                value={mergeTicketNumber}
                onChange={(e) => setMergeTicketNumber(e.target.value)}
              />
              
              <button
                className="btn-gaming w-100"
                disabled={merging || !mergeTicketNumber}
                onClick={async () => {
                  setMerging(true);
                  try {
                    // Simulate merge API call
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    toast.success(`Ticket ${mergeTicketNumber} merged successfully`);
                    setShowMergeModal(false);
                    setMergeTicketNumber('');
                  } catch (error) {
                    toast.error('Failed to merge ticket');
                  } finally {
                    setMerging(false);
                  }
                }}
              >
                {merging ? 'Merging...' : 'Merge Ticket'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TicketDetails;

