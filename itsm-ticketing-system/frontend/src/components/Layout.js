import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { FiGrid, FiList, FiBook, FiLogOut, FiUser, FiBell, FiMenu, FiX, FiSettings, FiBarChart2 } from 'react-icons/fi';

const Layout = () => {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const allMenuItems = [
    { path: '/dashboard', icon: <FiGrid />, label: 'Dashboard' },
    { path: '/tickets', icon: <FiList />, label: 'Tickets' },
    { path: '/tickets/new', icon: <FiList />, label: 'Create Ticket' },
    { path: '/knowledge-base', icon: <FiBook />, label: 'Knowledge Base' },
    { path: '/reports', icon: <FiBarChart2 />, label: 'Reports', roles: ['admin', 'engineer', 'agent'] },
    { path: '/profile-settings', icon: <FiUser />, label: 'Profile Settings' },
    { path: '/admin', icon: <FiSettings />, label: 'Admin Panel', roles: ['admin'] },
  ];

  // Filter menu items based on user role
  const menuItems = allMenuItems.filter(item => {
    if (!item.roles) return true;
    return hasRole(item.roles);
  });

  return (
    <div className="d-flex" style={{ minHeight: '100vh' }}>
      {/* Desktop Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ x: -250 }}
            animate={{ x: 0 }}
            exit={{ x: -250 }}
            className="sidebar"
            style={{ 
              width: '260px', 
              position: 'fixed', 
              height: '100vh',
              zIndex: 1000
            }}
          >
            {/* Logo */}
            <div className="mb-4 px-3">
              <h4 className="neon-text mb-1" style={{ fontSize: '18px' }}>🎮 IT SERVICE</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px', letterSpacing: '2px' }}>
                COMMAND CENTER
              </p>
            </div>

            {/* Menu Items */}
            <div className="mt-4">
              {menuItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
                  style={{ textDecoration: 'none' }}
                >
                  <span style={{ fontSize: '20px' }}>{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>

            {/* User Info */}
            <div style={{ 
              position: 'absolute', 
              bottom: '20px', 
              left: '20px', 
              right: '20px' 
            }}>
              <div className="gaming-card p-3">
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
                    {user?.full_name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <p className="mb-0" style={{ fontWeight: '600' }}>{user?.full_name}</p>
                    <p className="mb-0" style={{ fontSize: '12px', color: 'var(--accent-cyan)', textTransform: 'uppercase' }}>
                      {user?.role?.replace('_', ' ')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="btn btn-gaming-secondary w-100 mt-3 d-flex align-items-center justify-content-center gap-2"
                  style={{ fontSize: '12px', padding: '8px' }}
                >
                  <FiLogOut /> Logout
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Header */}
      <div className="d-md-none" style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '60px',
        background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        zIndex: 1001
      }}>
        <h5 className="neon-text mb-0">🎮 IT SERVICE</h5>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', fontSize: '24px' }}
        >
          {mobileMenuOpen ? <FiX /> : <FiMenu />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="d-md-none"
            style={{
              position: 'fixed',
              top: '60px',
              left: 0,
              right: 0,
              background: 'var(--bg-card)',
              borderBottom: '1px solid var(--border-color)',
              padding: '20px',
              zIndex: 1000
            }}
          >
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                <span style={{ fontSize: '20px' }}>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
            <button
              onClick={handleLogout}
              className="sidebar-item"
              style={{ border: 'none', background: 'none', width: '100%', color: 'var(--accent-red)' }}
            >
              <FiLogOut /> Logout
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div style={{
        flex: 1,
        marginLeft: sidebarOpen ? '260px' : '0',
        marginTop: mobileMenuOpen ? '180px' : '0',
        transition: 'margin-left 0.3s ease',
        padding: '20px',
        paddingTop: mobileMenuOpen ? '200px' : '20px'
      }} className="main-content">
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;

