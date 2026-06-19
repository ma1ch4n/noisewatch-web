import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API_BASE_URL from '../utils/api';
import './GlobalNotificationManager.css';

const GlobalNotificationManager = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
  const lastCheckedTimeRef = useRef(new Date().toISOString());
  const initialFetchDoneRef = useRef(false);
  const audioCtxRef = useRef(null);

  // Synthesize a premium double-beep chime using Web Audio API
  const playAlertSound = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const playBeep = (delay, freq, dur) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
        
        gain.gain.setValueAtTime(0.12, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + delay + dur);
        
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + dur);
      };

      // Double-chime chime
      playBeep(0, 880, 0.15);      // A5
      playBeep(0.12, 1174.66, 0.25); // D6
    } catch (e) {
      console.warn('Web Audio alert sound failed to play:', e);
    }
  }, []);

  // Format timestamp nicely
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const showToast = useCallback((report) => {
    const toastId = `toast-${report._id}-${Date.now()}`;
    const newToast = {
      id: toastId,
      reportId: report._id,
      title: '🚨 New Noise Report',
      message: `[${report.noiseLevel.toUpperCase()}] ${report.reason} detected (${report.averageDecibel || report.ai_decibel || 60} dB)`,
      location: report.street || report.city || 'Local Area',
      noiseLevel: report.noiseLevel
    };

    setToasts(prev => [...prev, newToast]);
    playAlertSound();

    // Auto-remove toast after 6 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== toastId));
    }, 6000);
  }, [playAlertSound]);

  const fetchReports = useCallback(async () => {
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    const userType = localStorage.getItem('userType');
    const token = localStorage.getItem('userToken');

    if (!isAuthenticated || userType !== 'admin' || !token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/reports/get-report`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch reports');

      const data = await response.json();
      if (!Array.isArray(data)) return;

      // Sort reports by creation time descending
      const sortedReports = data.map(r => ({
        ...r,
        id: r._id,
        averageDecibel: r.averageDecibel || (r.aiSummary && r.aiSummary.averageDecibel) || r.ai_decibel || null,
        street: r.street || (r.location && r.location.address && r.location.address.street) || r.location_address_street || null,
        city: r.city || (r.location && r.location.address && r.location.address.city) || r.location_address_city || null
      }));

      if (!initialFetchDoneRef.current) {
        // First run: just save the current timestamp as baseline and populate initial notifications list
        if (sortedReports.length > 0) {
          lastCheckedTimeRef.current = sortedReports[0].createdAt;
          // Set initial list (show up to 10 latest)
          setNotifications(sortedReports.slice(0, 15).map(r => ({ ...r, read: true })));
        }
        initialFetchDoneRef.current = true;
        return;
      }

      // Find new reports since last checked time
      const lastChecked = new Date(lastCheckedTimeRef.current);
      const newReports = sortedReports.filter(r => new Date(r.createdAt) > lastChecked);

      if (newReports.length > 0) {
        // Trigger toasts for each new report (up to 3 in a batch to avoid overlay clutter)
        newReports.slice(0, 3).forEach(r => showToast(r));

        // Update notifications list: prepend new reports (unread) and cap size at 25
        setNotifications(prev => {
          const freshNotifs = newReports.map(r => ({ ...r, read: false }));
          const combined = [...freshNotifs, ...prev];
          return combined.slice(0, 25);
        });

        setUnreadCount(prev => prev + newReports.length);
        lastCheckedTimeRef.current = sortedReports[0].createdAt;
      }
    } catch (error) {
      console.error('❌ Global Notification Manager fetch error:', error);
    }
  }, [showToast]);

  // Initial load and poll setup
  useEffect(() => {
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    const userType = localStorage.getItem('userType');
    if (!isAuthenticated || userType !== 'admin') return;

    fetchReports();

    // Poll every 15 seconds
    const interval = setInterval(fetchReports, 15000);
    return () => clearInterval(interval);
  }, [fetchReports]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownOpen && !e.target.closest('.global-notif-bell-container')) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [dropdownOpen]);

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const handleNotificationClick = (notif) => {
    setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
    setDropdownOpen(false);
    navigate('/admin/reports');
  };

  const handleToastClick = (reportId) => {
    setToasts(prev => prev.filter(t => t.reportId !== reportId));
    navigate('/admin/reports');
  };

  // Do not render on login/register screens or if not admin
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userType = localStorage.getItem('userType');
  const isAuthScreen = location.pathname === '/login' || location.pathname === '/register';
  
  if (!isAuthenticated || userType !== 'admin' || isAuthScreen) {
    return null;
  }

  return (
    <div className="global-notification-layer">
      {/* Toast notifications container */}
      <div className="global-toast-container">
        {toasts.map(toast => (
          <div 
            key={toast.id} 
            className={`global-toast noise-${toast.noiseLevel}`}
            onClick={() => handleToastClick(toast.reportId)}
          >
            <div className="toast-header">
              <span className="material-icons">volume_up</span>
              <span className="toast-title">{toast.title}</span>
              <button className="toast-close-btn" onClick={(e) => {
                e.stopPropagation();
                setToasts(prev => prev.filter(t => t.id !== toast.id));
              }}>
                <span className="material-icons">close</span>
              </button>
            </div>
            <div className="toast-body">
              <div className="toast-msg">{toast.message}</div>
              <div className="toast-loc">📍 {toast.location}</div>
            </div>
            <div className="toast-progress"></div>
          </div>
        ))}
      </div>

      {/* Floating Bell Icon widget */}
      <div className="global-notif-bell-container">
        <button 
          className={`global-notif-bell-btn ${unreadCount > 0 ? 'pulse-glowing' : ''}`}
          onClick={() => setDropdownOpen(!dropdownOpen)}
          title="Notification Alerts"
        >
          <span className="material-icons">notifications</span>
          {unreadCount > 0 && (
            <span className="global-notif-badge">{unreadCount}</span>
          )}
        </button>

        {/* Dropdown panel */}
        {dropdownOpen && (
          <div className="global-notif-dropdown animate-slide-up">
            <div className="dropdown-header">
              <div className="dropdown-title">Recent Alerts</div>
              {unreadCount > 0 && (
                <button className="mark-read-btn" onClick={markAllAsRead}>
                  Mark all read
                </button>
              )}
            </div>
            
            <div className="dropdown-content">
              {notifications.length > 0 ? (
                notifications.map(notif => (
                  <div 
                    key={notif._id} 
                    className={`dropdown-item ${!notif.read ? 'unread' : ''}`}
                    onClick={() => handleNotificationClick(notif)}
                  >
                    <div className="item-icon-wrap">
                      <span className={`material-icons item-icon noise-${notif.noiseLevel}`}>
                        {notif.noiseLevel === 'critical' ? 'error' : 'volume_up'}
                      </span>
                    </div>
                    <div className="item-details">
                      <div className="item-reason">{notif.reason || 'Noise Report'}</div>
                      <div className="item-meta">
                        <span>📍 {notif.street || notif.city || 'Local Area'}</span>
                        <span className="item-time">{formatTime(notif.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="dropdown-empty">
                  <span className="material-icons">notifications_off</span>
                  <p>No recent reports</p>
                </div>
              )}
            </div>

            <div className="dropdown-footer">
              <button className="view-reports-btn" onClick={() => {
                setDropdownOpen(false);
                navigate('/admin/reports');
              }}>
                View All Noise Reports
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GlobalNotificationManager;
