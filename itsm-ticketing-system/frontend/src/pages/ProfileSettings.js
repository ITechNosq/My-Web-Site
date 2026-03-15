import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { settingsAPI, usersAPI } from '../services';
import { toast } from 'react-toastify';
import { FiUpload, FiImage, FiSettings, FiUser } from 'react-icons/fi';

const ProfileSettings = () => {
  const { user, setUser } = useAuth();
  const [settings, setSettings] = useState({
    theme: 'dark',
    wallpaper: 'default',
    custom_wallpaper_url: ''
  });
  const [profileData, setProfileData] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    avatar_url: user?.avatar_url || ''
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const response = await settingsAPI.getUserSettings();
      setSettings({
        theme: response.data.theme || 'dark',
        wallpaper: response.data.wallpaper || 'default',
        custom_wallpaper_url: response.data.custom_wallpaper_url || ''
      });
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await settingsAPI.updateUserSettings(settings);
      applyTheme(settings.theme);
      applyWallpaper(settings.wallpaper, settings.custom_wallpaper_url);
      toast.success('Settings saved successfully!');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const response = await usersAPI.update(user.id, {
        full_name: profileData.full_name,
        avatar_url: profileData.avatar_url
      });
      setUser({ ...user, ...response.data });
      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const applyTheme = (themeName) => {
    const root = document.documentElement;
    const themes = {
      dark: {
        '--bg-dark': '#0f172a',
        '--bg-card': '#1e293b',
        '--accent-cyan': '#00f5ff',
        '--accent-purple': '#8b5cf6'
      },
      light: {
        '--bg-dark': '#f1f5f9',
        '--bg-card': '#ffffff',
        '--accent-cyan': '#0284c7',
        '--accent-purple': '#7c3aed'
      },
      cyberpunk: {
        '--bg-dark': '#0a0a0f',
        '--bg-card': '#1a1a2e',
        '--accent-cyan': '#ff00ff',
        '--accent-purple': '#00ffff'
      },
      forest: {
        '--bg-dark': '#0f1f0f',
        '--bg-card': '#1a2f1a',
        '--accent-cyan': '#22c55e',
        '--accent-purple': '#84cc16'
      },
      ocean: {
        '--bg-dark': '#0a192f',
        '--bg-card': '#112240',
        '--accent-cyan': '#64ffda',
        '--accent-purple': '#7f5af0'
      }
    };

    const theme = themes[themeName] || themes.dark;
    Object.keys(theme).forEach(key => {
      root.style.setProperty(key, theme[key]);
    });
    localStorage.setItem('theme', themeName);
  };

  const applyWallpaper = (wallpaperName, customUrl = '') => {
    const wallpapers = {
      default: 'linear-gradient(180deg, var(--bg-dark) 0%, #0a0f1e 100%)',
      gradient1: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      gradient2: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      gradient3: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      gradient4: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      gradient5: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      matrix: 'linear-gradient(180deg, #001a00 0%, #003300 100%)',
      space: 'linear-gradient(180deg, #0c0c1e 0%, #1a1a3e 100%)'
    };

    let bg = wallpapers[wallpaperName] || wallpapers.default;
    if (wallpaperName === 'custom' && customUrl) {
      bg = `url(${customUrl})`;
    }

    document.body.style.background = bg;
    localStorage.setItem('wallpaper', wallpaperName);
    localStorage.setItem('customWallpaper', customUrl);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // For demo purposes, we'll use a URL
    // In production, you'd upload to a server
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileData({ ...profileData, avatar_url: reader.result });
    };
    reader.readAsDataURL(file);
  };

  const themeOptions = [
    { id: 'dark', name: '🌙 Dark', color: '#0f172a' },
    { id: 'light', name: '☀️ Light', color: '#f1f5f9' },
    { id: 'cyberpunk', name: '🤖 Cyberpunk', color: '#ff00ff' },
    { id: 'forest', name: '🌲 Forest', color: '#22c55e' },
    { id: 'ocean', name: '🌊 Ocean', color: '#64ffda' }
  ];

  const wallpaperOptions = [
    { id: 'default', name: 'Default', preview: '⬛' },
    { id: 'gradient1', name: 'Purple Dream', preview: '🟣' },
    { id: 'gradient2', name: 'Sunset', preview: '🟠' },
    { id: 'gradient3', name: 'Ocean Blue', preview: '🔵' },
    { id: 'gradient4', name: 'Mint', preview: '🟢' },
    { id: 'gradient5', name: 'Sunrise', preview: '🟡' },
    { id: 'matrix', name: 'Matrix', preview: '🟩' },
    { id: 'space', name: 'Space', preview: '🌌' },
    { id: 'custom', name: '📷 Custom', preview: '📷' }
  ];

  return (
    <div className="container-fluid py-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="neon-text mb-4">⚙️ Profile Settings</h2>

        {loading ? (
          <div className="text-center py-5">
            <div className="loading-spinner mx-auto"></div>
          </div>
        ) : (
          <div className="row">
            {/* Profile Section */}
            <div className="col-lg-6 mb-4">
              <div className="gaming-card">
                <h4 className="mb-4 d-flex align-items-center gap-2">
                  <FiUser /> Profile Information
                </h4>

                {/* Avatar */}
                <div className="text-center mb-4">
                  <div style={{
                    width: '120px',
                    height: '120px',
                    borderRadius: '50%',
                    background: profileData.avatar_url ? `url(${profileData.avatar_url})` : 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    margin: '0 auto',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '48px',
                    color: 'var(--bg-dark)',
                    border: '3px solid var(--accent-cyan)'
                  }}>
                    {!profileData.avatar_url && (user?.full_name?.charAt(0) || 'U')}
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarUpload}
                    accept="image/*"
                    style={{ display: 'none' }}
                  />
                  <button
                    className="btn btn-gaming-secondary mt-3"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FiUpload className="me-2" /> Upload Photo
                  </button>
                </div>

                {/* Profile Form */}
                <div className="mb-3">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="gaming-input w-100"
                    value={profileData.full_name}
                    onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="gaming-input w-100"
                    value={profileData.email}
                    disabled
                  />
                </div>

                <button
                  className="btn btn-gaming w-100"
                  onClick={handleSaveProfile}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </div>

            {/* Theme Section */}
            <div className="col-lg-6 mb-4">
              <div className="gaming-card">
                <h4 className="mb-4 d-flex align-items-center gap-2">
                  <FiSettings /> Theme Selection
                </h4>

                <div className="row">
                  {themeOptions.map(theme => (
                    <div key={theme.id} className="col-6 col-md-4 mb-3">
                      <div
                        onClick={() => setSettings({ ...settings, theme: theme.id })}
                        style={{
                          padding: '15px',
                          borderRadius: '12px',
                          background: theme.color,
                          cursor: 'pointer',
                          border: settings.theme === theme.id ? '3px solid var(--accent-cyan)' : '3px solid transparent',
                          textAlign: 'center',
                          color: theme.id === 'light' || theme.id === 'forest' ? '#000' : '#fff',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <span style={{ fontSize: '24px' }}>{theme.name.split(' ')[0]}</span>
                        <p className="mb-0 mt-2" style={{ fontSize: '14px' }}>{theme.name.split(' ')[1]}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Wallpaper Section */}
            <div className="col-12 mb-4">
              <div className="gaming-card">
                <h4 className="mb-4 d-flex align-items-center gap-2">
                  <FiImage /> Wallpaper Selection
                </h4>

                <div className="row">
                  {wallpaperOptions.map(wp => (
                    <div key={wp.id} className="col-4 col-md-2 mb-3">
                      <div
                        onClick={() => {
                          setSettings({ ...settings, wallpaper: wp.id });
                          if (wp.id !== 'custom') {
                            applyWallpaper(wp.id);
                          }
                        }}
                        style={{
                          height: '80px',
                          borderRadius: '12px',
                          background: wp.id === 'custom' ? 'var(--bg-card)' : wp.preview,
                          cursor: 'pointer',
                          border: settings.wallpaper === wp.id ? '3px solid var(--accent-cyan)' : '3px solid var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '24px',
                          transition: 'all 0.3s ease'
                        }}
                        title={wp.name}
                      >
                        {wp.id === 'custom' && <FiImage />}
                      </div>
                      <p className="text-center mt-2" style={{ fontSize: '12px' }}>{wp.name}</p>
                    </div>
                  ))}
                </div>

                {settings.wallpaper === 'custom' && (
                  <div className="mt-3">
                    <label className="form-label">Custom Wallpaper URL</label>
                    <input
                      type="url"
                      className="gaming-input w-100"
                      placeholder="https://example.com/wallpaper.jpg"
                      value={settings.custom_wallpaper_url}
                      onChange={(e) => setSettings({ ...settings, custom_wallpaper_url: e.target.value })}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Save Button */}
            <div className="col-12">
              <button
                className="btn btn-gaming"
                onClick={handleSaveSettings}
                disabled={saving}
                style={{ width: '100%', padding: '16px' }}
              >
                {saving ? 'Saving Settings...' : '💾 Save All Settings'}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default ProfileSettings;

