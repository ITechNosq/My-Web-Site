import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { ticketsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FiAlertTriangle, FiCheckCircle, FiClock, FiTrendingUp, FiUsers, FiActivity, FiX } from 'react-icons/fi';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const { user, hasRole } = useAuth();

  useEffect(() => {
    fetchStats();
    // Check if this is the first login for engineers/agents
    checkWelcomePopup();
  }, []);

  const checkWelcomePopup = () => {
    // Show popup every time an engineer or agent logs in
    if (hasRole(['engineer', 'agent'])) {
      setShowWelcomePopup(true);
    }
  };

  const closeWelcomePopup = () => {
    setShowWelcomePopup(false);
  };

  const fetchStats = async () => {
    try {
      const response = await ticketsAPI.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '60vh' }}>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  // Chart configurations
  const dailyTicketsData = {
    labels: stats?.daily_tickets?.map(d => d.date.slice(5)) || [],
    datasets: [{
      label: 'Tickets',
      data: stats?.daily_tickets?.map(d => d.count) || [],
      borderColor: '#00f5ff',
      backgroundColor: 'rgba(0, 245, 255, 0.1)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#00f5ff',
      pointBorderColor: '#00f5ff',
      pointRadius: 4,
      pointHoverRadius: 6,
    }]
  };

  const priorityData = {
    labels: ['Critical', 'High', 'Medium', 'Low'],
    datasets: [{
      data: [
        stats?.tickets_by_priority?.critical || 0,
        stats?.tickets_by_priority?.high || 0,
        stats?.tickets_by_priority?.medium || 0,
        stats?.tickets_by_priority?.low || 0,
      ],
      backgroundColor: ['#ff3b3b', '#ffcc00', '#00f5ff', '#10b981'],
      borderColor: ['#ff3b3b', '#ffcc00', '#00f5ff', '#10b981'],
      borderWidth: 2,
    }]
  };

  const statusData = {
    labels: ['Open', 'In Progress', 'Pending', 'Resolved', 'Closed'],
    datasets: [{
      label: 'Status',
      data: [
        stats?.tickets_by_status?.open || 0,
        stats?.tickets_by_status?.in_progress || 0,
        stats?.tickets_by_status?.pending || 0,
        stats?.tickets_by_status?.resolved || 0,
        stats?.tickets_by_status?.closed || 0,
      ],
      backgroundColor: 'rgba(0, 245, 255, 0.8)',
      borderColor: '#00f5ff',
      borderWidth: 2,
      borderRadius: 8,
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { color: '#94a3b8' },
      },
      y: {
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { color: '#94a3b8' },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#94a3b8', padding: 20 },
      },
    },
    cutout: '70%',
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Welcome Popup for Engineers */}
      <AnimatePresence>
        {showWelcomePopup && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
            }}
            onClick={closeWelcomePopup}
          >
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="gaming-card"
              style={{
                maxWidth: '500px',
                padding: '40px',
                textAlign: 'center',
                border: '2px solid var(--accent-cyan)',
                boxShadow: '0 0 30px rgba(0, 245, 255, 0.3)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ fontSize: '64px', marginBottom: '20px' }}>🎉</div>
              <h2 className="neon-text mb-3">Let's Start, {user?.full_name?.split(' ')[0]}!</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '18px', marginBottom: '30px' }}>
                Welcome to IT Service Desk Command Center. Your dashboard is ready to help you manage tickets efficiently.
              </p>
              <div className="d-flex gap-3 justify-content-center flex-wrap">
                <a href="/tickets" className="btn btn-gaming">
                  🎫 View Tickets
                </a>
                <a href="/reports" className="btn btn-gaming-secondary">
                  📊 Reports
                </a>
              </div>
              <button
                onClick={closeWelcomePopup}
                style={{
                  position: 'absolute',
                  top: '15px',
                  right: '15px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  fontSize: '24px',
                  cursor: 'pointer',
                }}
              >
                <FiX />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <motion.div variants={itemVariants} className="mb-4">
        <h2 className="neon-text mb-2">COMMAND CENTER</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Welcome back, {user?.full_name}! Here's your IT operations overview.
        </p>
      </motion.div>

      {/* Stats Cards */}
      <div className="row g-4 mb-4">
        <div className="col-6 col-lg-3">
          <motion.div variants={itemVariants} className="stat-card">
            <FiAlertTriangle style={{ fontSize: '32px', color: 'var(--accent-cyan)', marginBottom: '10px' }} />
            <div className="stat-value">{stats?.open_tickets || 0}</div>
            <div className="stat-label">Open Tickets</div>
            <div className="gaming-progress mt-3">
              <div className="gaming-progress-bar" style={{ width: `${((stats?.open_tickets || 0) / (stats?.total_tickets || 1)) * 100}%` }}></div>
            </div>
          </motion.div>
        </div>

        <div className="col-6 col-lg-3">
          <motion.div variants={itemVariants} className="stat-card">
            <FiClock style={{ fontSize: '32px', color: 'var(--accent-red)', marginBottom: '10px' }} />
            <div className="stat-value" style={{ color: 'var(--accent-red)' }}>{stats?.sla_breached || 0}</div>
            <div className="stat-label">SLA Breached</div>
            <div className="gaming-progress mt-3">
              <div className="gaming-progress-bar" style={{ width: `${((stats?.sla_breached || 0) / (stats?.total_tickets || 1)) * 100}%`, background: 'var(--accent-red)' }}></div>
            </div>
          </motion.div>
        </div>

        <div className="col-6 col-lg-3">
          <motion.div variants={itemVariants} className="stat-card">
            <FiCheckCircle style={{ fontSize: '32px', color: 'var(--accent-green)', marginBottom: '10px' }} />
            <div className="stat-value" style={{ color: 'var(--accent-green)' }}>{stats?.tickets_resolved_today || 0}</div>
            <div className="stat-label">Resolved Today</div>
          </motion.div>
        </div>

        <div className="col-6 col-lg-3">
          <motion.div variants={itemVariants} className="stat-card">
            <FiActivity style={{ fontSize: '32px', color: 'var(--accent-purple)', marginBottom: '10px' }} />
            <div className="stat-value" style={{ color: 'var(--accent-purple)' }}>{stats?.total_tickets || 0}</div>
            <div className="stat-label">Total Tickets</div>
          </motion.div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-4 mb-4">
        {/* Daily Tickets Chart */}
        <div className="col-lg-8">
          <motion.div variants={itemVariants} className="gaming-card" style={{ height: '400px' }}>
            <h5 className="mb-4" style={{ color: 'var(--accent-cyan)' }}>
              <FiTrendingUp className="me-2" />
              Ticket Activity (Last 7 Days)
            </h5>
            <div style={{ height: '320px' }}>
              <Line data={dailyTicketsData} options={chartOptions} />
            </div>
          </motion.div>
        </div>

        {/* Priority Distribution */}
        <div className="col-lg-4">
          <motion.div variants={itemVariants} className="gaming-card" style={{ height: '400px' }}>
            <h5 className="mb-4" style={{ color: 'var(--accent-cyan)' }}>
              Priority Distribution
            </h5>
            <div style={{ height: '320px' }}>
              <Doughnut data={priorityData} options={doughnutOptions} />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Second Row */}
      <div className="row g-4">
        {/* Status Chart */}
        <div className="col-lg-6">
          <motion.div variants={itemVariants} className="gaming-card" style={{ height: '350px' }}>
            <h5 className="mb-4" style={{ color: 'var(--accent-cyan)' }}>
              Tickets by Status
            </h5>
            <div style={{ height: '280px' }}>
              <Bar data={statusData} options={{ ...chartOptions, indexAxis: 'y' }} />
            </div>
          </motion.div>
        </div>

        {/* Engineer Performance */}
        <div className="col-lg-6">
          <motion.div variants={itemVariants} className="gaming-card">
            <h5 className="mb-4" style={{ color: 'var(--accent-cyan)' }}>
              <FiUsers className="me-2" />
              Engineer Leaderboard
            </h5>
            {stats?.engineer_performance?.length > 0 ? (
              <div>
                {stats.engineer_performance
                  .sort((a, b) => b.resolved - a.resolved)
                  .slice(0, 5)
                  .map((engineer, index) => (
                    <motion.div
                      key={index}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className="d-flex align-items-center justify-content-between p-3 mb-2"
                      style={{
                        background: index === 0 ? 'rgba(255, 204, 0, 0.1)' : 'var(--bg-dark)',
                        borderRadius: '8px',
                        border: index === 0 ? '1px solid var(--accent-yellow)' : '1px solid var(--border-color)',
                      }}
                    >
                      <div className="d-flex align-items-center gap-3">
                        <span style={{ 
                          fontSize: index < 3 ? '24px' : '18px',
                          width: '30px',
                          textAlign: 'center'
                        }}>
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                        </span>
                        <span style={{ fontWeight: '600' }}>{engineer.name}</span>
                      </div>
                      <div className="text-end">
                        <span style={{ 
                          color: 'var(--accent-cyan)', 
                          fontWeight: 'bold',
                          fontSize: '18px'
                        }}>
                          {engineer.resolved}
                        </span>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '12px', marginLeft: '8px' }}>
                          resolved
                        </span>
                      </div>
                    </motion.div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-5" style={{ color: 'var(--text-secondary)' }}>
                No engineer data available
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default Dashboard;

