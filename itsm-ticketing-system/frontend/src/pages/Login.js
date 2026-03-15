import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lampRotation, setLampRotation] = useState(0);
  const [showWelcome, setShowWelcome] = useState(false);
  const [welcomeName, setWelcomeName] = useState('');
  const { login, error, user } = useAuth();
  const navigate = useNavigate();

  // Mouse movement handler for lamp animation
  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = e.clientX / window.innerWidth;
      const rotation = (x - 0.5) * 20;
      setLampRotation(rotation);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    const result = await login(email, password);
    
    setIsLoading(false);
    
    if (result.success) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="login-container">
      <div className="login-glow"></div>
      
      <div className="login-content">
        {/* Lamp Section */}
        <motion.div 
          className="lamp-section"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="lamp">
            <div className="lamp-head" style={{ transform: `rotate(${lampRotation}deg)` }}>
              <span className="eye"></span>
              <span className="eye"></span>
              <span className="mouth"></span>
            </div>
            <div className="cord"></div>
          </div>
        </motion.div>

        {/* Login Form Section */}
        <motion.div 
          className="login-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="login-header">
            <div className="login-logo">
              <span className="logo-icon">🎫</span>
              <h1>IT Service Desk</h1>
            </div>
            <p>Command Center Login</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            {error && (
              <div className="alert alert-danger py-2" role="alert">
                {error}
              </div>
            )}
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@company.com"
                required
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="form-input"
              />
            </div>

            <motion.button
              type="submit"
              className="login-button"
              disabled={isLoading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {isLoading ? (
                <span className="loading-spinner"></span>
              ) : (
                <span>🚀 Access Portal</span>
              )}
            </motion.button>
          </form>

          <div className="login-footer">
            {/* Demo credentials hidden for production */}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default Login;

