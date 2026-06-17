import { useState, useEffect } from 'react';
import './UserManagement.css';
import CustomDrawer from './CustomDrawer';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../utils/api';

const UserManagement = ({ setShowUserModal }) => {
  // Initialize navigate
  const navigate = useNavigate();

  // Drawer state
  const [drawerVisible, setDrawerVisible] = useState(false);

  // Data state
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [actionType, setActionType] = useState(''); // 'deactivate' or 'activate'
  const [processing, setProcessing] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState({
    userType: [],
    status: []
  });

  // Sorting state
  const [sortConfig, setSortConfig] = useState({
    key: 'createdAt', // Default sort by date
    direction: 'desc' // Default newest first
  });

  const [showSortDropdown, setShowSortDropdown] = useState(false);

  // User Modal & Report History state
  const [selectedUserForModal, setSelectedUserForModal] = useState(null);
  const [userReports, setUserReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState(null);
  const [reportsPage, setReportsPage] = useState(1);
  const reportsPerPage = 5;
  const [showDeactivatePrompt, setShowDeactivatePrompt] = useState(false);
  const [deactivateReasonType, setDeactivateReasonType] = useState('spam'); // 'spam', 'warning', 'custom'
  const [customDeactivateReason, setCustomDeactivateReason] = useState('');

  // Drawer functions
  const openDrawer = () => {
    setDrawerVisible(true);
  };

  const closeDrawer = () => {
    setDrawerVisible(false);
  };

  useEffect(() => {
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    const userToken = localStorage.getItem('userToken');
    const userType = localStorage.getItem('userType');

    if (!isAuthenticated || !userToken || userType !== 'admin') {
      // Clear any invalid data
      localStorage.removeItem('userToken');
      localStorage.removeItem('userData');
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('userId');
      localStorage.removeItem('userType');
      
      // Redirect to login
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  const handleLogoutRedirect = () => {
    localStorage.removeItem('userToken');
    localStorage.removeItem('userData');
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('userId');
    localStorage.removeItem('userType');
    alert('Your session has expired. Please log in again.');
    navigate('/login', { replace: true });
  };

  // Fetch users from backend
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('📡 Fetching users from backend...');

      const endpoint = '/user/getAll';
      const fullUrl = `${API_BASE_URL}${endpoint}`;
      console.log('🔗 Fetching from:', fullUrl);

      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      console.log('📊 Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ API response received');

      if (data.success && data.users) {
        // Transform API data
        const transformedUsers = data.users.map(user => ({
          _id: user._id || user.id,
          name: user.username || 'Unknown User',
          email: user.email || 'No email',
          userType: user.userType || 'user',
          status: user.isDeactivated ? 'deactivated' : (user.isVerified ? 'active' : 'inactive'),
          profilePhoto: user.profilePhoto || null,
          createdAt: user.createdAt || new Date().toISOString(),
          isVerified: user.isVerified || false,
          isDeactivated: user.isDeactivated || false,
          deactivationReason: user.deactivationReason || null
        }));

        console.log(`✅ Transformed ${transformedUsers.length} users`);
        setUsers(transformedUsers);
      } else {
        throw new Error(data.message || 'Failed to fetch users');
      }
    } catch (error) {
      console.error('❌ Failed to fetch users:', error);
      setError(error.message);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Sorting function
  const getSortedUsers = (usersToSort) => {
    if (!sortConfig.key) return usersToSort;

    return [...usersToSort].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      // Handle special cases
      if (sortConfig.key === 'createdAt') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }

      // Handle string comparison
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  };

  // Handle sort change
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
    setShowSortDropdown(false);
  };

  // Get sort icon
  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return 'unfold_more';
    return sortConfig.direction === 'asc' ? 'arrow_upward' : 'arrow_downward';
  };

  // Get sort label
  const getSortLabel = () => {
    if (!sortConfig.key) return 'Sort by';
    
    const labels = {
      name: 'Name',
      email: 'Email',
      userType: 'User Type',
      status: 'Status',
      createdAt: 'Join Date'
    };
    
    const direction = sortConfig.direction === 'asc' ? '↑' : '↓';
    return `${labels[sortConfig.key] || 'Sort'} ${direction}`;
  };

  // Fetch user reports for history modal
  const fetchUserReports = async (userId) => {
    try {
      setReportsLoading(true);
      setReportsError(null);
      const token = localStorage.getItem('userToken');
      const response = await fetch(`${API_BASE_URL}/reports/get-user-report/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch user reports');
      const data = await response.json();
      setUserReports(data.reports || []);
    } catch (err) {
      setReportsError(err.message);
      setUserReports([]);
    } finally {
      setReportsLoading(false);
    }
  };

  // Deactivate a user with a specific reason
  const deactivateUser = async (userId, reason) => {
    try {
      setProcessing(true);
      const token = localStorage.getItem('userToken');
      const response = await fetch(`${API_BASE_URL}/user/deactivate/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });
      if (response.status === 401) {
        handleLogoutRedirect();
        return;
      }
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Deactivation failed');
      }
      const data = await response.json();
      if (data.success) {
        setUsers(prevUsers => prevUsers.map(u => 
          u._id === userId ? { ...u, status: 'deactivated', isDeactivated: true, deactivationReason: reason } : u
        ));
        if (selectedUserForModal && selectedUserForModal._id === userId) {
          setSelectedUserForModal(prev => ({ ...prev, status: 'deactivated', isDeactivated: true, deactivationReason: reason }));
        }
        setShowDeactivatePrompt(false);
        alert(`User deactivated successfully. Reason: ${reason}`);
      }
    } catch (err) {
      alert(`Error deactivating user: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  // Reactivate a deactivated user
  const activateUser = async (userId) => {
    try {
      setProcessing(true);
      const token = localStorage.getItem('userToken');
      const response = await fetch(`${API_BASE_URL}/user/activate/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.status === 401) {
        handleLogoutRedirect();
        return;
      }
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Activation failed');
      }
      const data = await response.json();
      if (data.success) {
        setUsers(prevUsers => prevUsers.map(u => 
          u._id === userId ? { ...u, status: 'active', isDeactivated: false, deactivationReason: null } : u
        ));
        if (selectedUserForModal && selectedUserForModal._id === userId) {
          setSelectedUserForModal(prev => ({ ...prev, status: 'active', isDeactivated: false, deactivationReason: null }));
        }
        alert('User activated successfully.');
      }
    } catch (err) {
      alert(`Error activating user: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const openUserDetailModal = (user) => {
    setSelectedUserForModal(user);
    setReportsPage(1);
    fetchUserReports(user._id);
  };

  // Toggle user status (activate/deactivate)
  const toggleUserStatus = async (userId, currentStatus) => {
    try {
      setProcessing(true);

      const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
      const endpoint = `/user/toggle-status/${userId}`;
      const fullUrl = `${API_BASE_URL}${endpoint}`;

      console.log(`🔄 Toggling user ${userId} status to ${newStatus}`);

      const response = await fetch(fullUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('userToken')}`,
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.status === 401) {
        handleLogoutRedirect();
        return;
      }
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        // Update local state
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user._id === userId
              ? {
                  ...user,
                  status: newStatus,
                  isVerified: newStatus === 'active'
                }
              : user
          )
        );

        console.log(`✅ User ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`);
        alert(`User ${data.user.username} has been ${newStatus === 'active' ? 'activated' : 'deactivated'}`);

        // Close confirmation modal
        setShowConfirmModal(false);
        setSelectedUser(null);
        setActionType('');
      } else {
        throw new Error(data.message || 'Failed to update user status');
      }
    } catch (error) {
      console.error('❌ Failed to toggle user status:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setProcessing(false);
    }
  };

  // Handle deactivate/activate confirmation
  const handleStatusToggle = (user, action) => {
    setSelectedUser(user);
    setActionType(action);
    setDeactivateReasonType('spam');
    setCustomDeactivateReason('');
    setShowConfirmModal(true);
  };

  // Confirm action
  const confirmAction = () => {
    if (selectedUser) {
      if (actionType === 'deactivate') {
        let reasonText = 'Spamming of reports';
        if (deactivateReasonType === 'warning') {
          reasonText = 'Frequent warnings on the forum';
        } else if (deactivateReasonType === 'custom') {
          reasonText = customDeactivateReason.trim() || 'Deactivated by administrator';
        }
        deactivateUser(selectedUser._id, reasonText);
      } else if (actionType === 'activate') {
        if (selectedUser.status === 'deactivated') {
          activateUser(selectedUser._id);
        } else {
          toggleUserStatus(selectedUser._id, selectedUser.status);
        }
      }
      setShowConfirmModal(false);
      setSelectedUser(null);
      setActionType('');
    }
  };

  // Cancel action
  const cancelAction = () => {
    setShowConfirmModal(false);
    setSelectedUser(null);
    setActionType('');
    setDeactivateReasonType('spam');
    setCustomDeactivateReason('');
  };

  // Fetch users on component mount
  useEffect(() => {
    fetchUsers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh users function
  const refreshUsers = () => {
    fetchUsers();
  };

  const handleFilterChange = (filterType, value) => {
    setSelectedFilters(prev => ({
      ...prev,
      [filterType]: prev[filterType].includes(value)
        ? prev[filterType].filter(item => item !== value)
        : [...prev[filterType], value]
    }));
  };

  const clearFilters = () => {
    setSelectedFilters({
      userType: [],
      status: []
    });
  };

  // Filter users based on search and filters
  const filteredUsers = users.filter(user => {
    const matchesSearch =
      (user.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase());

    const matchesUserType = selectedFilters.userType.length === 0 ||
      selectedFilters.userType.includes(user.userType);

    const matchesStatus = selectedFilters.status.length === 0 ||
      selectedFilters.status.includes(user.status || 'active');

    return matchesSearch && matchesUserType && matchesStatus;
  });

  // Apply sorting to filtered users
  const sortedAndFilteredUsers = getSortedUsers(filteredUsers);

  const hasActiveFilters = selectedFilters.userType.length > 0 || selectedFilters.status.length > 0;

  const getBadgeStyle = (type, value) => {
    const baseClass = 'badge';

    if (type === 'userType') {
      switch (value) {
        case 'admin':
          return `${baseClass} badge-purple`;
        case 'user':
          return `${baseClass} badge-blue`;
        default:
          return `${baseClass} badge-gray`;
      }
    } else if (type === 'status') {
      if (value === 'active') return `${baseClass} badge-green`;
      if (value === 'deactivated') return `${baseClass} badge-red`;
      return `${baseClass} badge-orange`;
    }

    return baseClass;
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      return 'Invalid date';
    }
  };

  const FilterOption = ({ label, isSelected, onPress }) => (
    <button className="filter-option" onClick={onPress}>
      <div className={`checkbox ${isSelected ? 'checkbox-selected' : ''}`}>
        {isSelected && <span className="material-icons">check</span>}
      </div>
      <span className="filter-label">{label}</span>
    </button>
  );
  // eslint-disable-next-line
  const SortOption = ({ label, value, currentSort }) => (
    <button 
      className={`sort-option ${sortConfig.key === value ? 'sort-option-active' : ''}`}
      onClick={() => handleSort(value)}
    >
      <span className="sort-label">{label}</span>
      <span className="sort-icon">
        <span className="material-icons" style={{ fontSize: 16 }}>
          {sortConfig.key === value ? (sortConfig.direction === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}
        </span>
      </span>
    </button>
  );

  const renderFilterModal = () => (
    showFilterDropdown && (
      <div className="filter-modal-overlay" onClick={() => setShowFilterDropdown(false)}>
        <div className="filter-dropdown" onClick={(e) => e.stopPropagation()}>
          <div className="filter-content">
            <div className="filter-section">
              <div className="filter-section-title">User Type</div>
              {['user', 'admin'].map(type => (
                <FilterOption
                  key={type}
                  label={type}
                  isSelected={selectedFilters.userType.includes(type)}
                  onPress={() => handleFilterChange('userType', type)}
                />
              ))}
            </div>

            <div className="filter-section">
              <div className="filter-section-title">Status</div>
              {['active', 'inactive', 'deactivated'].map(status => (
                <FilterOption
                  key={status}
                  label={status}
                  isSelected={selectedFilters.status.includes(status)}
                  onPress={() => handleFilterChange('status', status)}
                />
              ))}
            </div>

            <div className="filter-actions">
              <button className="btn-text" onClick={clearFilters}>
                Clear All
              </button>
              <button className="btn-primary" onClick={() => setShowFilterDropdown(false)}>
                Apply
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  );

const renderSortDropdown = () => (
  showSortDropdown && (
    <div className="sort-modal-overlay" onClick={() => setShowSortDropdown(false)}>
      <div className="sort-dropdown" onClick={(e) => e.stopPropagation()}>
        <div className="sort-content">
          <div className="sort-section">
            <div className="sort-section-title">Sort By</div>
            
            {/* Name - with ascending/descending options */}
            <div className="sort-group">
              <div className="sort-group-label">Name</div>
              <div className="sort-options-row">
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'name' && sortConfig.direction === 'asc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'name', direction: 'asc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_upward</span>
                  A to Z
                </button>
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'name' && sortConfig.direction === 'desc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'name', direction: 'desc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_downward</span>
                  Z to A
                </button>
              </div>
            </div>

            {/* Email - with ascending/descending options */}
            <div className="sort-group">
              <div className="sort-group-label">Email</div>
              <div className="sort-options-row">
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'email' && sortConfig.direction === 'asc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'email', direction: 'asc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_upward</span>
                  A to Z
                </button>
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'email' && sortConfig.direction === 'desc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'email', direction: 'desc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_downward</span>
                  Z to A
                </button>
              </div>
            </div>

            {/* User Type - with ascending/descending options */}
            <div className="sort-group">
              <div className="sort-group-label">User Type</div>
              <div className="sort-options-row">
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'userType' && sortConfig.direction === 'asc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'userType', direction: 'asc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_upward</span>
                  A to Z
                </button>
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'userType' && sortConfig.direction === 'desc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'userType', direction: 'desc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_downward</span>
                  Z to A
                </button>
              </div>
            </div>

            {/* Status - with ascending/descending options */}
            <div className="sort-group">
              <div className="sort-group-label">Status</div>
              <div className="sort-options-row">
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'status' && sortConfig.direction === 'asc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'status', direction: 'asc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_upward</span>
                  Active First
                </button>
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'status' && sortConfig.direction === 'desc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'status', direction: 'desc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_downward</span>
                  Inactive First
                </button>
              </div>
            </div>

            {/* Join Date - with ascending/descending options */}
            <div className="sort-group">
              <div className="sort-group-label">Join Date</div>
              <div className="sort-options-row">
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'createdAt' && sortConfig.direction === 'asc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'createdAt', direction: 'asc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_upward</span>
                  Oldest First
                </button>
                <button 
                  className={`sort-option-btn ${sortConfig.key === 'createdAt' && sortConfig.direction === 'desc' ? 'active' : ''}`}
                  onClick={() => {
                    setSortConfig({ key: 'createdAt', direction: 'desc' });
                    setShowSortDropdown(false);
                  }}
                >
                  <span className="material-icons">arrow_downward</span>
                  Newest First
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
);

  const renderActiveFilters = () => {
    if (!hasActiveFilters) return null;

    const allFilters = [
      ...selectedFilters.userType.map(type => ({ type: 'userType', value: type, label: `Type: ${type}` })),
      ...selectedFilters.status.map(status => ({ type: 'status', value: status, label: `Status: ${status}` }))
    ];

    return (
      <div className="active-filters-container">
        <div className="active-filters">
          {allFilters.map((filter, index) => (
            <div key={index} className="filter-tag">
              <span className="filter-tag-text">{filter.label}</span>
              <button
                className="filter-tag-remove"
                onClick={() => handleFilterChange(filter.type, filter.value)}
              >
                <span className="material-icons">close</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderUserItem = (user) => (
    <div key={user._id} className="user-row clickable-row" onClick={() => openUserDetailModal(user)}>
      {/* Column 1: User Info */}
      <div className="user-info">
        <div className="user-avatar-container">
          {user.profilePhoto ? (
            <img
              src={user.profilePhoto}
              alt={user.name}
              className="user-avatar"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = 'https://via.placeholder.com/40/cccccc/808080?text=U';
              }}
            />
          ) : (
            <div className="user-avatar-placeholder">
              {user.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="user-details">
          <div className="user-name">{user.name}</div>
          <div className="user-email">{user.email}</div>
          <div className="user-verified">
            {user.isVerified
              ? <><span className="material-icons" style={{ fontSize: 14, color: '#4CAF50', verticalAlign: 'middle' }}>verified</span> Verified</>
              : <><span className="material-icons" style={{ fontSize: 14, color: '#9E9E9E', verticalAlign: 'middle' }}>cancel</span> Not Verified</>
            }
          </div>
        </div>
      </div>

      {/* Column 2: User Type */}
      <div className="user-type-column">
        <div className={getBadgeStyle('userType', user.userType)}>
          <span className="badge-text">{user.userType}</span>
        </div>
      </div>

      {/* Column 3: Status */}
      <div className="user-status-column">
        <div className={getBadgeStyle('status', user.status || 'active')}>
          <span className="badge-text">{user.status || 'active'}</span>
        </div>
      </div>

      {/* Column 4: Join Date */}
      <div className="user-date-column">
        <div className="join-date">
          {formatDate(user.createdAt)}
        </div>
      </div>

      {/* Column 5: Actions */}
      <div className="user-actions-container">
        <div className="user-actions">
          {user.status === 'active' ? (
            <button
              className="action-btn deactivate-btn"
              onClick={(e) => { e.stopPropagation(); handleStatusToggle(user, 'deactivate'); }}
              title="Deactivate User"
            >
              <span className="material-icons">block</span>
              Deactivate
            </button>
          ) : (
            <button
              className="action-btn activate-btn"
              onClick={(e) => { e.stopPropagation(); handleStatusToggle(user, 'activate'); }}
              title="Activate User"
            >
              <span className="material-icons">check_circle</span>
              Activate
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const renderEmptyState = () => (
    <div className="empty-state">
      <div className="empty-state-icon">
        <span className="material-icons">group_off</span>
      </div>
      <div className="empty-state-text">
        {error
          ? `Error: ${error}`
          : users.length === 0
            ? 'No users found in the database'
            : 'No users match your search/filters'
        }
      </div>
      <div className="empty-state-actions">
        <button className="btn-primary" onClick={refreshUsers}>
          Refresh Users
        </button>
      </div>
    </div>
  );

  // Confirmation Modal
  const renderConfirmationModal = () => {
    if (!showConfirmModal || !selectedUser) return null;

    const isDeactivating = actionType === 'deactivate';
    const modalTitle = isDeactivating ? 'Deactivate User' : 'Activate User';
    const actionText = isDeactivating ? 'deactivate' : 'activate';
    const confirmButtonText = isDeactivating ? 'Deactivate User' : 'Activate User';
    const confirmButtonClass = isDeactivating ? 'btn-danger' : 'btn-success';

    return (
      <div className="modal-overlay">
        <div className="confirmation-modal">
          <div className="modal-header">
            <h3 className="modal-title">{modalTitle}</h3>
            <button className="modal-close" onClick={cancelAction}>
              <span className="material-icons">close</span>
            </button>
          </div>

          <div className="modal-content" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
            <div className="warning-icon">
              <span className="material-icons">
                {isDeactivating ? 'warning' : 'check_circle'}
              </span>
            </div>

            <p className="modal-message">
              Are you sure you want to {actionText} <strong>{selectedUser.name}</strong>?
            </p>

            {isDeactivating ? (
              <>
                <div className="warning-note" style={{ marginBottom: '15px' }}>
                  <span className="material-icons">info</span>
                  <span>Deactivated users will not be able to log into the system.</span>
                </div>

                <div className="deactivate-reason-selection" style={{ textAlign: 'left', width: '100%' }}>
                  <p style={{ fontWeight: '600', marginBottom: '10px' }}>Select a reason for deactivation:</p>
                  <div className="reason-options">
                    <label className="reason-option">
                      <input 
                        type="radio" 
                        name="listDeactivateReason" 
                        value="spam"
                        checked={deactivateReasonType === 'spam'}
                        onChange={() => setDeactivateReasonType('spam')}
                      />
                      <span>Spamming of reports</span>
                    </label>
                    
                    <label className="reason-option">
                      <input 
                        type="radio" 
                        name="listDeactivateReason" 
                        value="warning"
                        checked={deactivateReasonType === 'warning'}
                        onChange={() => setDeactivateReasonType('warning')}
                      />
                      <span>Frequent warnings on the forum</span>
                    </label>
                    
                    <label className="reason-option">
                      <input 
                        type="radio" 
                        name="listDeactivateReason" 
                        value="custom"
                        checked={deactivateReasonType === 'custom'}
                        onChange={() => setDeactivateReasonType('custom')}
                      />
                      <span>Other (Please specify)</span>
                    </label>

                    {deactivateReasonType === 'custom' && (
                      <textarea
                        className="custom-reason-textarea"
                        placeholder="Enter custom deactivation reason..."
                        value={customDeactivateReason}
                        onChange={(e) => setCustomDeactivateReason(e.target.value)}
                        rows={3}
                        style={{ width: '100%', marginTop: '8px' }}
                      />
                    )}
                  </div>
                </div>
              </>
            ) : (
              selectedUser.status === 'deactivated' && (
                <div className="warning-note" style={{ backgroundColor: '#E8F5E9', border: '1px solid #A5D6A7', color: '#2E7D32' }}>
                  <span className="material-icons" style={{ color: '#2E7D32' }}>info</span>
                  <span>This user account is currently deactivated. Activating will restore their access.</span>
                </div>
              )
            )}
          </div>

          <div className="modal-actions">
            <button
              className="btn-text"
              onClick={cancelAction}
              disabled={processing}
            >
              Cancel
            </button>
            <button
              className={`btn-primary ${confirmButtonClass}`}
              onClick={confirmAction}
              disabled={processing || (isDeactivating && deactivateReasonType === 'custom' && !customDeactivateReason.trim())}
            >
              {processing ? (
                <>
                  <span className="spinner-small"></span>
                  Processing...
                </>
              ) : (
                confirmButtonText
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // User Detail Modal showing profile, paginated report history, and deactivate/activate action
  const renderUserDetailModal = () => {
    if (!selectedUserForModal) return null;

    const user = selectedUserForModal;
    const isDeactivated = user.isDeactivated;

    // Filter/pagination for report history
    const startIndex = (reportsPage - 1) * reportsPerPage;
    const paginatedReports = userReports.slice(startIndex, startIndex + reportsPerPage);
    const totalPages = Math.ceil(userReports.length / reportsPerPage) || 1;

    return (
      <div className="modal-overlay" onClick={() => setSelectedUserForModal(null)}>
        <div className="user-detail-modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3 className="modal-title">User Account Details</h3>
            <button className="modal-close" onClick={() => setSelectedUserForModal(null)}>
              <span className="material-icons">close</span>
            </button>
          </div>

          <div className="modal-content scrollable">
            <div className="user-profile-summary">
              <div className="user-avatar-large-container">
                {user.profilePhoto ? (
                  <img src={user.profilePhoto} alt={user.name} className="user-avatar-large" />
                ) : (
                  <div className="user-avatar-large-placeholder">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="user-profile-details">
                <h4>{user.name}</h4>
                <p className="user-detail-email">
                  <span className="material-icons">mail</span> {user.email}
                </p>
                <div className="user-detail-badges">
                  <span className={getBadgeStyle('userType', user.userType)}>{user.userType}</span>
                  <span className={getBadgeStyle('status', user.status)}>{user.status}</span>
                </div>
                <p className="user-detail-date">
                  Joined: {formatDate(user.createdAt)}
                </p>
                {isDeactivated && (
                  <div className="deactivation-reason-box">
                    <span className="material-icons text-danger">warning</span>
                    <div>
                      <strong>Account Suspended</strong>
                      <p>Reason: {user.deactivationReason || 'No reason provided.'}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <hr className="modal-divider" />

            <div className="report-history-section">
              <h4 className="section-subtitle">
                <span className="material-icons">history</span> Report History ({userReports.length})
              </h4>
              
              {reportsLoading ? (
                <div className="reports-loading">
                  <span className="spinner-small"></span> Loading report history...
                </div>
              ) : reportsError ? (
                <div className="reports-error text-danger">{reportsError}</div>
              ) : userReports.length === 0 ? (
                <div className="reports-empty">No reports submitted by this user.</div>
              ) : (
                <>
                  <div className="reports-mini-list">
                    {paginatedReports.map((report) => {
                      const isReportable = report.isReportable != null ? report.isReportable : ((report.aiSummary && report.aiSummary.reportableCount) || 0) > 0;
                      return (
                        <div key={report._id} className="report-mini-item">
                          <div className="report-mini-header">
                            <span className={`report-level-indicator level-${report.noiseLevel || 'green'}`}></span>
                            <strong className="report-mini-reason">{report.reason || 'Noise Report'}</strong>
                            <span className="report-mini-time">{formatDate(report.createdAt)}</span>
                          </div>
                          <div className="report-mini-body">
                            <div className="report-mini-meta-row" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                              {report.averageDecibel && (
                                <span className="report-mini-meta">🔊 {report.averageDecibel} dB</span>
                              )}
                              {isReportable ? (
                                <span className="report-mini-badge reportable">⚡ Reportable</span>
                              ) : (
                                <span className="report-mini-badge not-reportable">🚫 Not Reportable</span>
                              )}
                            </div>
                            {report.comment && (
                              <p className="report-mini-comment">"{report.comment}"</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {totalPages > 1 && (
                    <div className="reports-pagination">
                      <button 
                        className="btn-pagination-arrow" 
                        disabled={reportsPage === 1}
                        onClick={() => setReportsPage(prev => Math.max(1, prev - 1))}
                      >
                        <span className="material-icons">chevron_left</span>
                      </button>
                      <span className="pagination-info">Page {reportsPage} of {totalPages}</span>
                      <button 
                        className="btn-pagination-arrow" 
                        disabled={reportsPage === totalPages}
                        onClick={() => setReportsPage(prev => Math.min(totalPages, prev + 1))}
                      >
                        <span className="material-icons">chevron_right</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="modal-actions">
            {!isDeactivated ? (
              <button 
                className="btn-danger" 
                onClick={() => {
                  setDeactivateReasonType('spam');
                  setCustomDeactivateReason('');
                  setShowDeactivatePrompt(true);
                }}
              >
                <span className="material-icons">block</span> Deactivate User
              </button>
            ) : (
              <button 
                className="btn-success" 
                onClick={() => activateUser(user._id)}
                disabled={processing}
              >
                <span className="material-icons">check_circle</span> Reactivate User
              </button>
            )}
            <button className="btn-text" onClick={() => setSelectedUserForModal(null)}>
              Close
            </button>
          </div>

          {/* Inner Deactivation Prompt */}
          {showDeactivatePrompt && (
            <div className="deactivate-prompt-overlay" onClick={() => setShowDeactivatePrompt(false)}>
              <div className="deactivate-prompt-content" onClick={(e) => e.stopPropagation()}>
                <h4>Deactivate User</h4>
                <p>Select or enter a reason for suspending <strong>{user.name}</strong>:</p>
                
                <div className="reason-options">
                  <label className="reason-option">
                    <input 
                      type="radio" 
                      name="deactivateReason" 
                      value="spam"
                      checked={deactivateReasonType === 'spam'}
                      onChange={() => setDeactivateReasonType('spam')}
                    />
                    <span>Spamming of reports</span>
                  </label>
                  
                  <label className="reason-option">
                    <input 
                      type="radio" 
                      name="deactivateReason" 
                      value="warning"
                      checked={deactivateReasonType === 'warning'}
                      onChange={() => setDeactivateReasonType('warning')}
                    />
                    <span>Frequent warnings on the forum</span>
                  </label>
                  
                  <label className="reason-option">
                    <input 
                      type="radio" 
                      name="deactivateReason" 
                      value="custom"
                      checked={deactivateReasonType === 'custom'}
                      onChange={() => setDeactivateReasonType('custom')}
                    />
                    <span>Other (Please specify)</span>
                  </label>

                  {deactivateReasonType === 'custom' && (
                    <textarea
                      className="custom-reason-textarea"
                      placeholder="Enter custom deactivation reason..."
                      value={customDeactivateReason}
                      onChange={(e) => setCustomDeactivateReason(e.target.value)}
                      rows={3}
                    />
                  )}
                </div>

                <div className="prompt-actions">
                  <button 
                    className="btn-text" 
                    onClick={() => setShowDeactivatePrompt(false)}
                    disabled={processing}
                  >
                    Cancel
                  </button>
                  <button 
                    className="btn-danger"
                    disabled={processing || (deactivateReasonType === 'custom' && !customDeactivateReason.trim())}
                    onClick={() => {
                      let reasonText = 'Spamming of reports';
                      if (deactivateReasonType === 'warning') {
                        reasonText = 'Frequent warnings on the forum';
                      } else if (deactivateReasonType === 'custom') {
                        reasonText = customDeactivateReason.trim();
                      }
                      deactivateUser(user._id, reasonText);
                    }}
                  >
                    {processing ? 'Processing...' : 'Confirm Deactivation'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner large"></div>
        <div className="loading-text">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="user-management-container">
      {/* Debug info - remove in production */}
      {error && (
        <div className="error-banner">
          <div className="error-content">
            <span className="material-icons error-icon">error</span>
            <span className="error-text">Error: {error}</span>
            <button className="btn-text" onClick={refreshUsers}>
              Retry
            </button>
            <button className="btn-text" onClick={() => console.log('Current users:', users)}>
              Show Users Data
            </button>
          </div>
        </div>
      )}

  {/* Header */}
<div className="user-management-header">
  <div className="header-content">
    <div className="header-top">
      <button onClick={openDrawer} className="header-button">
        <span className="material-icons">menu</span>
      </button>
      <div className="header-title-section">
        <div className="header-title">
          <span className="material-icons header-title-icon">people</span>
          USER MANAGEMENT
        </div>
        <div className="header-subtitle">
          TOTAL USERS: {users.length} | SHOWING: {sortedAndFilteredUsers.length}
          {error && <span className="error-badge">(Connection Error)</span>}
        </div>
      </div>
      <div className="header-right">
        <button
          className="header-button"
          onClick={refreshUsers}
          title="Refresh Users"
        >
          <span className="material-icons">refresh</span>
        </button>
      </div>
    </div>
  </div>
</div>

      {/* Content */}
      <div className="user-management-content">
        <div className="dashboard-container">
          <div className="search-container">
            <div className="search-input-container">
              <span className="material-icons search-icon">search</span>
              <input
                className="search-input"
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  className="clear-search"
                  onClick={() => setSearchTerm('')}
                >
                  <span className="material-icons">clear</span>
                </button>
              )}
            </div>
            
            {/* Sort Button */}
            <button
              className={`sort-button ${sortConfig.key ? 'sort-button-active' : ''}`}
              onClick={() => setShowSortDropdown(true)}
            >
              <span className="material-icons">sort</span>
              <span className="sort-button-text">{getSortLabel()}</span>
            </button>

            {/* Filter Button */}
            <button
              className={`filter-button ${hasActiveFilters ? 'filter-button-active' : ''}`}
              onClick={() => setShowFilterDropdown(true)}
            >
              <span className="material-icons">filter_list</span>
              <span className={`filter-button-text ${hasActiveFilters ? 'filter-button-text-active' : ''}`}>
                Filter
              </span>
              {hasActiveFilters && (
                <div className="filter-count">
                  <span className="filter-count-text">
                    {selectedFilters.userType.length + selectedFilters.status.length}
                  </span>
                </div>
              )}
            </button>
          </div>

          {renderActiveFilters()}

          <div className="users-list">
            {sortedAndFilteredUsers.length === 0 ? (
              renderEmptyState()
            ) : (
              <div className="users-list-content">
                <div className="users-list-header">
                  <div className="header-name">
                    User 
                    <button className="header-sort-btn" onClick={() => handleSort('name')}>
                      <span className="material-icons" style={{ fontSize: 16 }}>{getSortIcon('name')}</span>
                    </button>
                  </div>
                  <div className="header-type">
                    Type
                    <button className="header-sort-btn" onClick={() => handleSort('userType')}>
                      <span className="material-icons" style={{ fontSize: 16 }}>{getSortIcon('userType')}</span>
                    </button>
                  </div>
                  <div className="header-status">
                    Status
                    <button className="header-sort-btn" onClick={() => handleSort('status')}>
                      <span className="material-icons" style={{ fontSize: 16 }}>{getSortIcon('status')}</span>
                    </button>
                  </div>
                  <div className="header-date">
                    Joined
                    <button className="header-sort-btn" onClick={() => handleSort('createdAt')}>
                      <span className="material-icons" style={{ fontSize: 16 }}>{getSortIcon('createdAt')}</span>
                    </button>
                  </div>
                  <div className="header-actions">Actions</div>
                </div>
                {sortedAndFilteredUsers.map(user => renderUserItem(user))}
              </div>
            )}
          </div>
        </div>
      </div>

      {renderFilterModal()}
      {renderSortDropdown()}
      {renderConfirmationModal()}
      {renderUserDetailModal()}

      {/* Custom Drawer */}
      {drawerVisible && (
        <div className="modal-container">
          <div className="overlay" onClick={closeDrawer}></div>
          <div className="drawer-container">
            <CustomDrawer onClose={closeDrawer} />
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;