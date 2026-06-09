import { useState, useEffect, useRef, useCallback } from 'react';
import './DeviceManagement.css';
import CustomDrawer from './CustomDrawer';
import API_BASE_URL from '../utils/api';

// ── Load Leaflet from CDN (same pattern as Heatmap.js) ────────────────────────
function loadLeaflet() {
  return new Promise((resolve, reject) => {
    if (window.L) { resolve(window.L); return; }
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => resolve(window.L);
      script.onerror = () => reject(new Error('Failed to load Leaflet'));
      document.head.appendChild(script);
    } else {
      const poll = setInterval(() => {
        if (window.L) { clearInterval(poll); resolve(window.L); }
      }, 50);
    }
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function isOnline(lastSeen, currentDbUpdated) {
  if (!lastSeen) return false;
  
  const lastSeenTime = new Date(lastSeen).getTime();
  const timeSinceLastSeen = Date.now() - lastSeenTime;
  
  // Must have sent heartbeat within 60 seconds AND be sending dB readings
  if (timeSinceLastSeen > 60 * 1000) return false; // 60 sec threshold for heartbeat
  
  // Also check if dB readings are coming in (within last 2 minutes)
  if (currentDbUpdated) {
    const dbUpdateTime = new Date(currentDbUpdated).getTime();
    const timeSinceDbUpdate = Date.now() - dbUpdateTime;
    if (timeSinceDbUpdate > 2 * 60 * 1000) return false; // 2 min threshold for dB readings
  }
  
  return true;
}

function formatRelative(date) {
  if (!date) return 'Never';
  const diff = Date.now() - new Date(date).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function getNoiseLevelColor(dB) {
  if (dB >= 85) return '#B71C1C';
  if (dB >= 70) return '#E65100';
  if (dB >= 55) return '#F9A825';
  return '#2E7D32';
}

// ─────────────────────────────────────────────────────────────────────────────
export default function DeviceManagement() {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mapReady, setMapReady] = useState(false);

  // Register modal
  const [showRegister, setShowRegister] = useState(false);
  const [regForm, setRegForm] = useState({ deviceId: '', name: '', description: '', decibelThreshold: '70' });
  const [registering, setRegistering] = useState(false);
  const [newApiKey, setNewApiKey] = useState(null); // shown once after register

  // Threshold editing
  const [editingThreshold, setEditingThreshold] = useState(null); // deviceId being edited
  const [thresholdValue, setThresholdValue] = useState('');
  const [savingThreshold, setSavingThreshold] = useState(false);

  // Deactivate confirm
  const [confirmDeactivate, setConfirmDeactivate] = useState(null); // device object
  const [confirmDelete, setConfirmDelete] = useState(null); // device object for hard delete

  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersLayer = useRef(null);

  const token = localStorage.getItem('userToken');

  // ── Fetch devices ─────────────────────────────────────────────────────────
  const fetchDevices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_BASE_URL}/devices/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch devices');
      const data = await res.json();
      setDevices(data.devices || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDevices();
    // Auto-refresh every 10 seconds for live dB monitoring
    const interval = setInterval(() => {
      fetch(`${API_BASE_URL}/devices/all`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(r => r.ok ? r.json() : null)
        .then(data => { if (data) setDevices(data.devices || []); })
        .catch(() => { });
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchDevices, token]);

  // ── Init Leaflet map ──────────────────────────────────────────────────────
  useEffect(() => {
    let destroyed = false;
    loadLeaflet().then((L) => {
      if (destroyed || !mapRef.current) return;
      if (mapInstance.current) return; // already init'd

      const map = L.map(mapRef.current, { zoomControl: true }).setView([14.5995, 120.9842], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstance.current = map;
      markersLayer.current = L.layerGroup().addTo(map);
      setMapReady(true);
    }).catch(console.error);

    return () => {
      destroyed = true;
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
        markersLayer.current = null;
        setMapReady(false);
      }
    };
  }, []);

  // ── Draw device markers when devices or map changes ───────────────────────
  useEffect(() => {
    if (!mapReady || !mapInstance.current || !markersLayer.current) return;
    const L = window.L;
    markersLayer.current.clearLayers();

    const positioned = devices.filter(d => d.location && d.location.latitude && d.location.longitude);

    positioned.forEach(device => {
      const { latitude: lat, longitude: lng } = device.location;
      const online = isOnline(device.lastSeen, device.currentDbUpdated);
      const color = online ? '#2E7D32' : '#9E9E9E';
      const label = device.name.slice(0, 2).toUpperCase();

      const icon = L.divIcon({
        className: '',
        html: `<div class="dm-pin ${online ? 'online' : 'offline'}">
                 <div class="dm-pin-circle" style="background:${color}">
                   <span>${label}</span>
                 </div>
                 <div class="dm-pin-tip" style="border-top-color:${color}"></div>
               </div>`,
        iconSize: [36, 48],
        iconAnchor: [18, 48],
        popupAnchor: [0, -50],
      });

      const gpsTime = device.location.lastUpdated
        ? new Date(device.location.lastUpdated).toLocaleString()
        : 'Unknown';

      const marker = L.marker([lat, lng], { icon });
      marker.bindPopup(`
        <div class="dm-popup">
          <div class="dm-popup-name">${device.name}</div>
          <div class="dm-popup-id">ID: ${device.deviceId}</div>
          <div class="dm-popup-row"><span class="dm-popup-dot" style="background:${color}"></span> ${online ? 'Online' : 'Offline'}</div>
          <div class="dm-popup-row">🎚️ Threshold: <strong>${device.decibelThreshold} dB</strong></div>
          <div class="dm-popup-row">📍 ${device.location.address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}</div>
          <div class="dm-popup-row">🕒 GPS updated: ${gpsTime}</div>
        </div>
      `);
      markersLayer.current.addLayer(marker);
    });

    // Fit bounds if any positioned devices
    if (positioned.length > 0) {
      const bounds = positioned.map(d => [d.location.latitude, d.location.longitude]);
      try { mapInstance.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 }); }
      catch (_) { /* ignore */ }
    }
  }, [devices, mapReady]);

  // ── Register device ───────────────────────────────────────────────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regForm.deviceId.trim() || !regForm.name.trim()) return;
    try {
      setRegistering(true);
      const res = await fetch(`${API_BASE_URL}/devices/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          deviceId: regForm.deviceId.trim(),
          name: regForm.name.trim(),
          description: regForm.description.trim(),
          decibelThreshold: parseInt(regForm.decibelThreshold, 10) || 70,
        }),
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message || 'Registration failed'); return; }
      setNewApiKey(data.rawApiKey);
      setRegForm({ deviceId: '', name: '', description: '', decibelThreshold: '70' });
      await fetchDevices();
    } catch (err) {
      alert('Network error: ' + err.message);
    } finally {
      setRegistering(false);
    }
  };

  // ── Update threshold ──────────────────────────────────────────────────────
  const handleSaveThreshold = async (deviceId) => {
    const val = parseInt(thresholdValue, 10);
    if (isNaN(val) || val < 30 || val > 130) {
      alert('Threshold must be between 30 and 130 dB');
      return;
    }
    try {
      setSavingThreshold(true);
      const res = await fetch(`${API_BASE_URL}/devices/threshold/${deviceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ threshold: val }),
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message || 'Update failed'); return; }
      setEditingThreshold(null);
      await fetchDevices();
    } catch (err) {
      alert('Network error: ' + err.message);
    } finally {
      setSavingThreshold(false);
    }
  };

  // ── Deactivate device ─────────────────────────────────────────────────────
  const handleDeactivate = async (device) => {
    try {
      const res = await fetch(`${API_BASE_URL}/devices/${device.deviceId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const d = await res.json(); alert(d.message || 'Failed'); return; }
      setConfirmDeactivate(null);
      await fetchDevices();
    } catch (err) {
      alert('Network error: ' + err.message);
    }
  };

  // ── Activate device ───────────────────────────────────────────────────────
  const handleActivate = async (device) => {
    try {
      const res = await fetch(`${API_BASE_URL}/devices/activate/${device.deviceId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const d = await res.json(); alert(d.message || 'Failed'); return; }
      await fetchDevices();
    } catch (err) {
      alert('Network error: ' + err.message);
    }
  };

  // ── Hard delete device ────────────────────────────────────────────────────
  const handleDelete = async (device) => {
    try {
      const res = await fetch(`${API_BASE_URL}/devices/permanent/${device.deviceId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const d = await res.json(); alert(d.message || 'Failed'); return; }
      setConfirmDelete(null);
      await fetchDevices();
    } catch (err) {
      alert('Network error: ' + err.message);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="dm-container">
      {/* ── Drawer ── */}
      {drawerVisible && (
        <div className="dm-drawer-overlay" onClick={() => setDrawerVisible(false)}>
          <div className="dm-drawer-wrap" onClick={e => e.stopPropagation()}>
            <CustomDrawer onClose={() => setDrawerVisible(false)} />
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <div className="dm-header">
        <div className="dm-header-inner">
          <button className="dm-icon-btn" onClick={() => setDrawerVisible(true)} aria-label="Menu">
            <span className="material-icons">menu</span>
          </button>
          <div className="dm-header-title">
            <span className="material-icons dm-header-icon">devices</span>
            <div>
              <h1 className="dm-title">Device Management</h1>
              <p className="dm-subtitle">Hardware Noise Monitoring Device</p>
            </div>
          </div>
          <button className="dm-register-btn" onClick={() => { setShowRegister(true); setNewApiKey(null); }}>
            <span className="material-icons">add</span>
            Register Device
          </button>
        </div>
      </div>

      <div className="dm-body">
        {/* ── Stats cards ── */}
        <div className="dm-stats-row">
          <div className="dm-stat-card">
            <span className="material-icons dm-stat-icon" style={{ color: '#DAA520' }}>devices</span>
            <div>
              <div className="dm-stat-value">{devices.length}</div>
              <div className="dm-stat-label">Total Devices</div>
            </div>
          </div>
          <div className="dm-stat-card">
            <span className="material-icons dm-stat-icon" style={{ color: '#2E7D32' }}>wifi</span>
            <div>
              <div className="dm-stat-value">{devices.filter(d => isOnline(d.lastSeen, d.currentDbUpdated)).length}</div>
              <div className="dm-stat-label">Online Now</div>
            </div>
          </div>
          <div className="dm-stat-card">
            <span className="material-icons dm-stat-icon" style={{ color: '#1565C0' }}>location_on</span>
            <div>
              <div className="dm-stat-value">
                {devices.filter(d => d.location && d.location.latitude).length}
              </div>
              <div className="dm-stat-label">GPS Active</div>
            </div>
          </div>
          <div className="dm-stat-card">
            <span className="material-icons dm-stat-icon" style={{ color: '#E65100' }}>graphic_eq</span>
            <div>
              <div className="dm-stat-value">
                {devices.length > 0
                  ? Math.round(devices.reduce((s, d) => s + (d.decibelThreshold || 70), 0) / devices.length)
                  : '—'}
                {devices.length > 0 ? ' dB' : ''}
              </div>
              <div className="dm-stat-label">Avg Threshold</div>
            </div>
          </div>
        </div>

        {/* ── Map ── */}
        <div className="dm-map-card">
          <div className="dm-card-header">
            <span className="material-icons">map</span>
            Live Device Map
          </div>
          <div className="dm-map-wrap">
            <div ref={mapRef} className="dm-map" />
            {!mapReady && (
              <div className="dm-map-placeholder">
                <span className="material-icons">map</span>
                <p>Loading map…</p>
              </div>
            )}
          </div>
        </div>

        {/* ── Device table ── */}
        <div className="dm-table-card">
          <div className="dm-card-header">
            <span className="material-icons">list</span>
            All Devices
            <button className="dm-refresh-btn" onClick={fetchDevices} title="Refresh">
              <span className="material-icons">refresh</span>
            </button>
          </div>

          {loading && (
            <div className="dm-loading">
              <span className="material-icons dm-spin">autorenew</span>
              Loading devices…
            </div>
          )}

          {error && !loading && (
            <div className="dm-error">
              <span className="material-icons">error_outline</span>
              {error}
              <button onClick={fetchDevices}>Retry</button>
            </div>
          )}

          {!loading && !error && devices.length === 0 && (
            <div className="dm-empty">
              <span className="material-icons">devices_other</span>
              <p>No devices registered yet.</p>
              <button className="dm-register-btn" onClick={() => setShowRegister(true)}>
                <span className="material-icons">add</span> Register First Device
              </button>
            </div>
          )}

          {!loading && devices.length > 0 && (
            <div className="dm-table-scroll">
              <table className="dm-table">
                <thead>
                  <tr>
                    <th>Device</th>
                    <th>Status</th>
                    <th>Live dB</th>
                    <th>Last Seen</th>
                    <th>GPS</th>
                    <th>Threshold</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map(device => {
                    const online = isOnline(device.lastSeen, device.currentDbUpdated);
                    const hasGPS = !!(device.location && device.location.latitude);
                    const isEditing = editingThreshold === device.deviceId;

                    return (
                      <tr key={device._id} className={device.isActive ? '' : 'dm-row-inactive'}>
                        <td className="dm-cell-device">
                          <div className="dm-device-name">{device.name}</div>
                          <div className="dm-device-id">ID: {device.deviceId}</div>
                          {device.firmwareVersion && (
                            <div className="dm-device-fw">v{device.firmwareVersion}</div>
                          )}
                        </td>
                        <td>
                          <span className={`dm-badge ${online ? 'dm-badge-online' : 'dm-badge-offline'}`}>
                            <span className={`dm-dot ${online ? 'dm-dot-online' : 'dm-dot-offline'}`} />
                            {online ? 'Online' : 'Offline'}
                          </span>
                          {!device.isActive && (
                            <span className="dm-badge dm-badge-inactive">Deactivated</span>
                          )}
                        </td>
                        <td className="dm-cell-db">
                          {device.currentDb != null ? (
                            <div className="dm-db-monitor">
                              <div className="dm-db-bar-wrap">
                                <div
                                  className="dm-db-bar"
                                  style={{
                                    width: `${Math.min(100, (device.currentDb / 120) * 100)}%`,
                                    background: getNoiseLevelColor(device.currentDb),
                                  }}
                                />
                              </div>
                              <span
                                className="dm-db-value"
                                style={{ color: getNoiseLevelColor(device.currentDb) }}
                              >
                                {device.currentDb.toFixed(1)} dB
                              </span>
                              {device.currentDb >= (device.decibelThreshold || 70) && (
                                <span className="dm-db-alert" title="Above threshold!">&#x26A0;</span>
                              )}
                            </div>
                          ) : (
                            <span className="dm-badge dm-badge-nogps">No data</span>
                          )}
                        </td>
                        <td className="dm-cell-time">{formatRelative(device.lastSeen)}</td>
                        <td>
                          {hasGPS ? (
                            <span className="dm-badge dm-badge-gps">
                              <span className="material-icons" style={{ fontSize: 12 }}>location_on</span>
                              {device.location.latitude.toFixed(4)}, {device.location.longitude.toFixed(4)}
                            </span>
                          ) : (
                            <span className="dm-badge dm-badge-nogps">No Fix</span>
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <div className="dm-threshold-edit">
                              <input
                                type="number"
                                min="30"
                                max="130"
                                value={thresholdValue}
                                onChange={e => setThresholdValue(e.target.value)}
                                className="dm-threshold-input"
                              />
                              <span className="dm-threshold-unit">dB</span>
                              <button
                                className="dm-btn dm-btn-save"
                                onClick={() => handleSaveThreshold(device.deviceId)}
                                disabled={savingThreshold}
                              >
                                {savingThreshold ? '…' : 'Save'}
                              </button>
                              <button
                                className="dm-btn dm-btn-cancel"
                                onClick={() => setEditingThreshold(null)}
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <div className="dm-threshold-display">
                              <span
                                className="dm-threshold-value"
                                style={{ color: getNoiseLevelColor(device.decibelThreshold) }}
                              >
                                {device.decibelThreshold} dB
                              </span>
                              <button
                                className="dm-btn dm-btn-edit"
                                onClick={() => {
                                  setEditingThreshold(device.deviceId);
                                  setThresholdValue(String(device.decibelThreshold));
                                }}
                                title="Edit threshold"
                              >
                                <span className="material-icons" style={{ fontSize: 16 }}>edit</span>
                              </button>
                            </div>
                          )}
                        </td>
                        <td>
                          <div className="dm-actions">
                            {device.isActive ? (
                              <>
                                <button
                                  className="dm-btn dm-btn-deactivate"
                                  onClick={() => setConfirmDeactivate(device)}
                                  title="Deactivate device"
                                >
                                  <span className="material-icons" style={{ fontSize: 16 }}>block</span>
                                </button>
                                <button
                                  className="dm-btn dm-btn-delete"
                                  onClick={() => setConfirmDelete(device)}
                                  title="Delete device"
                                  style={{ color: '#D32F2F' }}
                                >
                                  <span className="material-icons" style={{ fontSize: 16 }}>delete</span>
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  className="dm-btn dm-btn-activate"
                                  onClick={() => handleActivate(device)}
                                  title="Activate device"
                                  style={{ color: '#2E7D32' }}
                                >
                                  <span className="material-icons" style={{ fontSize: 16 }}>check_circle</span>
                                </button>
                                <button
                                  className="dm-btn dm-btn-delete"
                                  onClick={() => setConfirmDelete(device)}
                                  title="Delete device"
                                  style={{ color: '#D32F2F' }}
                                >
                                  <span className="material-icons" style={{ fontSize: 16 }}>delete</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Register Device Modal ── */}
      {showRegister && (
        <div className="dm-modal-overlay" onClick={() => { if (!registering) { setShowRegister(false); setNewApiKey(null); } }}>
          <div className="dm-modal" onClick={e => e.stopPropagation()}>
            {newApiKey ? (
              /* API key reveal panel */
              <>
                <div className="dm-modal-header">
                  <span className="material-icons" style={{ color: '#2E7D32' }}>check_circle</span>
                  Device Registered!
                </div>
                <div className="dm-modal-body">
                  <div className="dm-apikey-warn">
                    <span className="material-icons">warning</span>
                    Save this API key now — it will <strong>never be shown again</strong>.
                  </div>
                  <div className="dm-apikey-box">
                    <code>{newApiKey}</code>
                    <button
                      className="dm-btn dm-btn-copy"
                      onClick={() => { navigator.clipboard.writeText(newApiKey); }}
                      title="Copy to clipboard"
                    >
                      <span className="material-icons" style={{ fontSize: 16 }}>content_copy</span>
                    </button>
                  </div>
                  <p className="dm-apikey-hint">
                    Add this to the Pi's <code>.env</code> file as <code>DEVICE_API_KEY=…</code>
                  </p>
                </div>
                <div className="dm-modal-footer">
                  <button className="dm-btn dm-btn-primary" onClick={() => { setShowRegister(false); setNewApiKey(null); }}>
                    Done
                  </button>
                </div>
              </>
            ) : (
              /* Register form */
              <>
                <div className="dm-modal-header">
                  <span className="material-icons">add_circle</span>
                  Register New Device
                </div>
                <form onSubmit={handleRegister}>
                  <div className="dm-modal-body">
                    <div className="dm-field">
                      <label>Device ID <span className="dm-required">*</span></label>
                      <input
                        type="text"
                        placeholder="e.g. nw-node-001"
                        value={regForm.deviceId}
                        onChange={e => setRegForm(f => ({ ...f, deviceId: e.target.value }))}
                        required
                      />
                      <small>Unique identifier — must match DEVICE_ID in the Pi's .env</small>
                    </div>
                    <div className="dm-field">
                      <label>Display Name <span className="dm-required">*</span></label>
                      <input
                        type="text"
                        placeholder="e.g. Brgy. Node #1"
                        value={regForm.name}
                        onChange={e => setRegForm(f => ({ ...f, name: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="dm-field">
                      <label>Description</label>
                      <input
                        type="text"
                        placeholder="Location description (optional)"
                        value={regForm.description}
                        onChange={e => setRegForm(f => ({ ...f, description: e.target.value }))}
                      />
                    </div>
                    <div className="dm-field">
                      <label>dB Threshold</label>
                      <div className="dm-threshold-row">
                        <input
                          type="range"
                          min="30"
                          max="130"
                          value={regForm.decibelThreshold}
                          onChange={e => setRegForm(f => ({ ...f, decibelThreshold: e.target.value }))}
                          className="dm-slider"
                        />
                        <span
                          className="dm-slider-val"
                          style={{ color: getNoiseLevelColor(parseInt(regForm.decibelThreshold)) }}
                        >
                          {regForm.decibelThreshold} dB
                        </span>
                      </div>
                      <small>Pi will start recording when ambient noise exceeds this threshold.</small>
                    </div>
                  </div>
                  <div className="dm-modal-footer">
                    <button type="button" className="dm-btn dm-btn-cancel-lg" onClick={() => setShowRegister(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="dm-btn dm-btn-primary" disabled={registering}>
                      {registering ? 'Registering…' : 'Register Device'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Deactivate Confirm Modal ── */}
      {confirmDeactivate && (
        <div className="dm-modal-overlay" onClick={() => setConfirmDeactivate(null)}>
          <div className="dm-modal dm-modal-sm" onClick={e => e.stopPropagation()}>
            <div className="dm-modal-header">
              <span className="material-icons" style={{ color: '#C62828' }}>warning</span>
              Deactivate Device
            </div>
            <div className="dm-modal-body">
              <p>
                Are you sure you want to deactivate <strong>{confirmDeactivate.name}</strong>?
                The Pi will stop recording at its next heartbeat.
              </p>
            </div>
            <div className="dm-modal-footer">
              <button className="dm-btn dm-btn-cancel-lg" onClick={() => setConfirmDeactivate(null)}>
                Cancel
              </button>
              <button
                className="dm-btn dm-btn-danger"
                onClick={() => handleDeactivate(confirmDeactivate)}
              >
                Deactivate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal ── */}
      {confirmDelete && (
        <div className="dm-modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="dm-modal dm-modal-sm" onClick={e => e.stopPropagation()}>
            <div className="dm-modal-header">
              <span className="material-icons" style={{ color: '#D32F2F' }}>delete_forever</span>
              Delete Device
            </div>
            <div className="dm-modal-body">
              <p style={{ color: '#D32F2F', fontWeight: 'bold' }}>
                ⚠️ This action cannot be undone!
              </p>
              <p>
                Are you sure you want to permanently delete <strong>{confirmDelete.name}</strong>?
                All data associated with this device will be removed.
              </p>
            </div>
            <div className="dm-modal-footer">
              <button className="dm-btn dm-btn-cancel-lg" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button
                className="dm-btn dm-btn-danger"
                onClick={() => handleDelete(confirmDelete)}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
