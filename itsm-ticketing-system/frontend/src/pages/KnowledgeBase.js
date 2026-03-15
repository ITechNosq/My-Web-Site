import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { knowledgeAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiSearch, FiBook, FiPlus, FiEdit, FiTrash2, FiEye, FiX, FiCheck } from 'react-icons/fi';

const KnowledgeBase = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', content: '', category: '', tags: '' });
  const { hasRole } = useAuth();

  useEffect(() => {
    fetchArticles();
  }, [searchTerm, selectedCategory]);

  const fetchArticles = async () => {
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (selectedCategory) params.category = selectedCategory;
      
      const response = await knowledgeAPI.getAll(params);
      setArticles(response.data);
    } catch (error) {
      toast.error('Failed to load knowledge base');
    } finally {
      setLoading(false);
    }
  };

  const handleViewArticle = async (article) => {
    try {
      const response = await knowledgeAPI.getById(article.id);
      setSelectedArticle(response.data);
    } catch (error) {
      toast.error('Failed to load article');
    }
  };

  const handleCreateArticle = async (e) => {
    e.preventDefault();
    try {
      await knowledgeAPI.create(editForm);
      toast.success('Article created');
      setIsEditing(false);
      setEditForm({ title: '', content: '', category: '', tags: '' });
      fetchArticles();
    } catch (error) {
      toast.error('Failed to create article');
    }
  };

  const handleUpdateArticle = async (e) => {
    e.preventDefault();
    try {
      await knowledgeAPI.update(selectedArticle.id, editForm);
      toast.success('Article updated');
      setSelectedArticle({ ...selectedArticle, ...editForm });
      setIsEditing(false);
      fetchArticles();
    } catch (error) {
      toast.error('Failed to update article');
    }
  };

  const handleDeleteArticle = async (articleId) => {
    if (!window.confirm('Are you sure you want to delete this article?')) return;
    
    try {
      await knowledgeAPI.delete(articleId);
      toast.success('Article deleted');
      setSelectedArticle(null);
      fetchArticles();
    } catch (error) {
      toast.error('Failed to delete article');
    }
  };

  const categories = [...new Set(articles.map(a => a.category).filter(Boolean))];

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3"
      >
        <div>
          <h2 className="neon-text mb-2">KNOWLEDGE BASE</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Find solutions and helpful articles
          </p>
        </div>
        {hasRole(['admin', 'agent', 'engineer']) && (
          <button
            className="btn-gaming d-flex align-items-center gap-2"
            onClick={() => {
              setEditForm({ title: '', content: '', category: '', tags: '' });
              setIsEditing(true);
              setSelectedArticle(null);
            }}
          >
            <FiPlus /> New Article
          </button>
        )}
      </motion.div>

      {/* Search & Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="gaming-card mb-4"
      >
        <div className="row g-3 align-items-center">
          <div className="col-md-6">
            <div className="position-relative">
              <FiSearch style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-cyan)' }} />
              <input
                type="text"
                className="gaming-input w-100"
                placeholder="Search articles..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="gaming-input w-100"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="row">
        {/* Article List */}
        <div className={`col-lg-${selectedArticle ? '6' : '12'}`}>
          {loading ? (
            <div className="d-flex justify-content-center py-5">
              <div className="loading-spinner"></div>
            </div>
          ) : articles.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="gaming-card text-center py-5"
            >
              <FiBook style={{ fontSize: '48px', color: 'var(--text-secondary)', marginBottom: '16px' }} />
              <h5 style={{ color: 'var(--text-secondary)' }}>No articles found</h5>
            </motion.div>
          ) : (
            <div className="row g-3">
              <AnimatePresence>
                {articles.map((article, index) => (
                  <motion.div
                    key={article.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                    className="col-12"
                  >
                    <motion.div
                      className="gaming-card"
                      style={{ cursor: 'pointer' }}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => handleViewArticle(article)}
                    >
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h5 className="mb-2">{article.title}</h5>
                          <p className="mb-2" style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                            {article.content?.substring(0, 150)}...
                          </p>
                          <div className="d-flex gap-2 align-items-center">
                            {article.category && (
                              <span className="gaming-badge badge-medium">{article.category}</span>
                            )}
                            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                              <FiEye className="me-1" /> {article.views} views
                            </span>
                          </div>
                        </div>
                        {hasRole(['admin', 'agent', 'engineer']) && (
                          <div className="d-flex gap-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              className="btn-gaming-secondary"
                              style={{ padding: '8px' }}
                              onClick={() => {
                                setEditForm({
                                  title: article.title,
                                  content: article.content,
                                  category: article.category || '',
                                  tags: article.tags || ''
                                });
                                setSelectedArticle(article);
                                setIsEditing(true);
                              }}
                            >
                              <FiEdit />
                            </button>
                            <button
                              className="btn-gaming-secondary"
                              style={{ padding: '8px', color: 'var(--accent-red)' }}
                              onClick={() => handleDeleteArticle(article.id)}
                            >
                              <FiTrash2 />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Article Detail / Edit Form */}
        <AnimatePresence>
          {selectedArticle && !isEditing && (
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              className="col-lg-6"
            >
              <div className="gaming-card">
                <div className="d-flex justify-content-between align-items-start mb-4">
                  <h4 style={{ color: 'var(--accent-cyan)' }}>{selectedArticle.title}</h4>
                  <button
                    onClick={() => setSelectedArticle(null)}
                    className="btn-gaming-secondary"
                    style={{ padding: '8px' }}
                  >
                    <FiX />
                  </button>
                </div>
                
                <div className="mb-3">
                  {selectedArticle.category && (
                    <span className="gaming-badge badge-medium me-2">{selectedArticle.category}</span>
                  )}
                  {selectedArticle.tags?.split(',').map((tag, i) => (
                    <span key={i} className="gaming-badge badge-low me-1">{tag.trim()}</span>
                  ))}
                </div>

                <div style={{ 
                  whiteSpace: 'pre-wrap', 
                  color: 'var(--text-primary)',
                  lineHeight: '1.8'
                }}>
                  {selectedArticle.content}
                </div>

                <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                    Last updated: {new Date(selectedArticle.updated_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Create/Edit Form */}
          {isEditing && (
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              className="col-lg-6"
            >
              <div className="gaming-card">
                <h4 className="mb-4" style={{ color: 'var(--accent-cyan)' }}>
                  {selectedArticle ? 'Edit Article' : 'Create New Article'}
                </h4>
                
                <form onSubmit={selectedArticle ? handleUpdateArticle : handleCreateArticle}>
                  <div className="mb-3">
                    <label style={{ color: 'var(--text-secondary)', fontSize: '12px', letterSpacing: '2px' }}>TITLE</label>
                    <input
                      type="text"
                      className="gaming-input w-100"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label style={{ color: 'var(--text-secondary)', fontSize: '12px', letterSpacing: '2px' }}>CATEGORY</label>
                    <input
                      type="text"
                      className="gaming-input w-100"
                      value={editForm.category}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                      placeholder="e.g., Hardware, Software, Network"
                    />
                  </div>

                  <div className="mb-3">
                    <label style={{ color: 'var(--text-secondary)', fontSize: '12px', letterSpacing: '2px' }}>TAGS</label>
                    <input
                      type="text"
                      className="gaming-input w-100"
                      value={editForm.tags}
                      onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                      placeholder="Comma separated"
                    />
                  </div>

                  <div className="mb-4">
                    <label style={{ color: 'var(--text-secondary)', fontSize: '12px', letterSpacing: '2px' }}>CONTENT</label>
                    <textarea
                      className="gaming-input w-100"
                      value={editForm.content}
                      onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                      rows="10"
                      required
                    />
                  </div>

                  <div className="d-flex gap-2 justify-content-end">
                    <button
                      type="button"
                      className="btn-gaming-secondary"
                      onClick={() => {
                        setIsEditing(false);
                        setSelectedArticle(null);
                      }}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-gaming d-flex align-items-center gap-2">
                      <FiCheck /> Save
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default KnowledgeBase;

