import { useState, useEffect, useRef, useCallback } from 'react';
import './Heatmap.css';
import CustomDrawer from './CustomDrawer';
import API_BASE_URL from '../utils/api';

// Helper to get speaker/waves SVG icon based on noise level
function getSpeakerWavesSvg(label, isNew = false) {
  const strokeColor = isNew ? '#000000' : 'white';
  const fillColor = isNew ? '#000000' : 'white';

  let waves = '';
  if (label === 'Low') {
    // 1 wave
    waves = `<path d="M14.5 8.5 a 5 5 0 0 1 0 7" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" fill="none" />`;
  } else if (label === 'Medium') {
    // 2 waves
    waves = `
      <path d="M14.5 8.5 a 5 5 0 0 1 0 7" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" fill="none" />
      <path d="M17.5 6 a 8.5 8.5 0 0 1 0 12" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" fill="none" />
    `;
  } else {
    // High / Critical: 3 waves
    const pulseClass = label === 'Critical' ? 'class="hm-pulse-wave"' : '';
    waves = `
      <path d="M14.5 8.5 a 5 5 0 0 1 0 7" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" fill="none" />
      <path d="M17.5 6 a 8.5 8.5 0 0 1 0 12" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" fill="none" />
      <path d="M20.5 3.5 a 12 12 0 0 1 0 17" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" fill="none" ${pulseClass} />
    `;
  }

  return `
    <svg width="22" height="22" viewBox="0 0 24 24" style="overflow: visible; display: block;">
      <polygon points="10 6 6 9 3 9 3 15 6 15 10 18" fill="${fillColor}" />
      ${waves}
    </svg>
  `;
}

// ── Same marker logic as mobile Map.jsx ──────────────────────────────────────
function getMarkerStyle(count) {
  if (count >= 5) return { color: '#8E24AA', label: 'Critical', radius: 150, opacity: 0.4 }; // Violet
  if (count >= 3) return { color: '#D32F2F', label: 'High',     radius: 120, opacity: 0.35 };
  if (count === 2) return { color: '#FF9800', label: 'Medium',  radius: 90,  opacity: 0.3 };
  return            { color: '#FFC107', label: 'Low',           radius: 60,  opacity: 0.25 };
}

const LEGEND = [
  { color: '#FFC107', label: 'Low',      desc: '< 55 dB'    },
  { color: '#FF9800', label: 'Medium',   desc: '55–69 dB'   },
  { color: '#D32F2F', label: 'High',     desc: '70–84 dB' },
  { color: '#8E24AA', label: 'Critical', desc: '≥ 85 dB'  }, // Violet
];

// ── Load Leaflet CSS + JS from CDN once ───────────────────────────────────────
function loadLeaflet() {
  return new Promise((resolve, reject) => {
    // Already loaded
    if (window.L) { resolve(window.L); return; }

    // CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id   = 'leaflet-css';
      link.rel  = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // JS — only add once
    if (!document.getElementById('leaflet-js')) {
      const script = document.createElement('script');
      script.id  = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => resolve(window.L);
      script.onerror = () => reject(new Error('Failed to load Leaflet'));
      document.head.appendChild(script);
    } else {
      // Script tag exists but may still be loading — poll
      const poll = setInterval(() => {
        if (window.L) { clearInterval(poll); resolve(window.L); }
      }, 50);
    }
  });
}

// ── Reverse geocode via Nominatim (free, no key) ─────────────────────────────
const geocodeCache = {};
async function reverseGeocode(lat, lon) {
  const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  if (geocodeCache[key]) return geocodeCache[key];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`,
      { headers: { 'Accept-Language': 'en', 'User-Agent': 'NOISEWATCH-Admin/1.0' } }
    );
    const data = await res.json();
    const a = data.address || {};
    const street = [
      a.road || a.pedestrian || a.footway || a.path || '',
      a.house_number || '',
    ].filter(Boolean).join(' ');
    const area = [
      a.suburb || a.neighbourhood || a.village || a.town || '',
      a.city || a.municipality || '',
      a.state || '',
    ].filter(Boolean).join(', ');
    const result = { street: street || 'Unknown street', area, display: data.display_name || '' };
    geocodeCache[key] = result;
    return result;
  } catch {
    return { street: 'Address unavailable', area: '', display: '' };
  }
}

// ── Draw all markers onto the map ─────────────────────────────────────────────
function drawMarkers(L, layer, reports, markersMapRef) {
  layer.clearLayers();
  if (markersMapRef) {
    markersMapRef.current = {};
  }

  reports.forEach((item) => {
    if (!item.coordinates || item.coordinates.length !== 2) return;
    const [lon, lat] = item.coordinates;
    if (
      typeof lat !== 'number' || typeof lon !== 'number' ||
      isNaN(lat) || isNaN(lon) ||
      lat < -90 || lat > 90 || lon < -180 || lon > 180
    ) return;

    const count = item.count || 1;
    const style = getMarkerStyle(count);

    // Heatmap circle (same as mobile Circle component)
    L.circle([lat, lon], {
      radius:      style.radius,
      color:       style.color,
      fillColor:   style.color,
      fillOpacity: style.opacity,
      weight:      2,
    }).addTo(layer);

    // Helper to get noise level colors for popup history bullets
    const getNoiseLevelColor = (level) => {
      const colors = { critical: '#9C27B0', red: '#F44336', yellow: '#FFC107', green: '#4CAF50' };
      return colors[level?.toLowerCase()] || '#999';
    };

    const formatEventTime = (ts) => {
      if (!ts) return 'N/A';
      const d = new Date(ts);
      return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    };

    // Make the pinpoint shiny if it has a very new report (last 5 minutes)
    const isNew = item.latestTimestamp && (new Date() - new Date(item.latestTimestamp) < 300000);
    const shinyClass = isNew ? 'hm-pin-shiny' : '';

    // Custom pin: shows a volume/speaker icon with waves depending on noise level
    const icon = L.divIcon({
      className: '',
      html: `<div class="hm-pin ${shinyClass}">
               <div class="hm-pin-circle" style="background:${style.color}; display: flex; align-items: center; justify-content: center;">
                 ${getSpeakerWavesSvg(style.label, isNew)}
               </div>
               <div class="hm-pin-tip" style="border-top-color:${style.color}"></div>
             </div>`,
      iconSize:    [32, 42],
      iconAnchor:  [16, 42],
      popupAnchor: [0, -44],
    });

    const nl = item.noiseLevels || {};
    const deviceBadge = item.deviceCount > 0
      ? `<span class="hm-chip device-source">📟 Device: ${item.deviceCount}</span>`
      : '';
    const chips = [
      nl.critical ? `<span class="hm-chip critical">🔴 Critical: ${nl.critical}</span>` : '',
      nl.red       ? `<span class="hm-chip red">🚨 High: ${nl.red}</span>`               : '',
      nl.yellow    ? `<span class="hm-chip yellow">⚠️ Medium: ${nl.yellow}</span>`       : '',
      nl.green     ? `<span class="hm-chip green">🟢 Low: ${nl.green}</span>`            : '',
      deviceBadge,
    ].filter(Boolean).join('');

    // Format events list html for pinpointed events history
    const eventsHtml = item.events && item.events.length > 0
      ? `<div class="hm-popup-divider"></div>
         <div class="hm-popup-section-title">Report History:</div>
         <div class="hm-popup-events-list">
           ${item.events.slice().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5).map(e => `
             <div class="hm-popup-event-item">
               <span class="hm-popup-event-bullet" style="background: ${getNoiseLevelColor(e.noiseLevel)}"></span>
               <span class="hm-popup-event-reason">
                 ${e.reason || 'Noise'}
                 ${e.averageDecibel ? ` <strong style="color: #8B4513;">(${e.averageDecibel} dB)</strong>` : ''}
               </span>
               <span class="hm-popup-event-time">${formatEventTime(e.createdAt)}</span>
             </div>
           `).join('')}
           ${item.events.length > 5 ? `<div class="hm-popup-event-more">+${item.events.length - 5} more reports</div>` : ''}
         </div>`
      : (item.latestTimestamp ? `<div class="hm-popup-divider"></div><div class="hm-popup-time"><strong>Last Event:</strong> ${formatEventTime(item.latestTimestamp)}</div>` : '');

    const buildPopupHtml = (street, area) => `
      <div class="hm-popup">
        <div class="hm-popup-location">
          <span class="hm-popup-location-icon">📍</span>
          <div>
            <div class="hm-popup-street">${street}</div>
            ${area ? `<div class="hm-popup-area">${area}</div>` : ''}
          </div>
        </div>
        <div class="hm-popup-divider"></div>
        <div class="hm-popup-title">${style.label} Noise Level</div>
        <div class="hm-popup-count">
          ${count} Report${count > 1 ? 's' : ''}
          ${item.averageDecibel ? ` · 🔊 ${item.averageDecibel} dB` : ''}
        </div>
        <div class="hm-popup-body">
          This location has received <strong>${count}</strong>
          noise complaint${count > 1 ? 's' : ''}
          ${item.averageDecibel ? ` with an average noise level of <strong>${item.averageDecibel} dB</strong>` : ''}.
        </div>
        ${chips ? `<div class="hm-popup-levels">${chips}</div>` : ''}
        ${eventsHtml}
        <a
          href="https://www.google.com/maps?q=${lat},${lon}"
          target="_blank"
          rel="noopener noreferrer"
          class="hm-popup-gmaps-btn"
        >
          🗺️ Open in Google Maps
        </a>
      </div>`;

    const marker = L.marker([lat, lon], { icon })
      .bindPopup(buildPopupHtml('<span class="hm-popup-loading">📡 Fetching address...</span>', ''), { maxWidth: 260 })
      .addTo(layer);

    if (markersMapRef) {
      const coordKey = `${lat.toFixed(5)},${lon.toFixed(5)}`;
      markersMapRef.current[coordKey] = marker;
    }

    // Reverse geocode on popup open, update content when ready
    marker.on('popupopen', () => {
      reverseGeocode(lat, lon).then(({ street, area }) => {
        if (marker.isPopupOpen()) marker.setPopupContent(buildPopupHtml(street, area));
      });
    });
  });
}

// ── Component ─────────────────────────────────────────────────────────────────
const Heatmap = () => {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [reports, setReports]             = useState([]);
  const [loading, setLoading]             = useState(true);
  const [mapReady, setMapReady]           = useState(false);   // Leaflet + map initialised
  const [error, setError]                 = useState(null);
  const [lastUpdated, setLastUpdated]     = useState(null);
  const [stats, setStats]                 = useState({ total: 0, critical: 0, high: 0, medium: 0, low: 0 });
  const [mapLayer, setMapLayer]           = useState('street');

  const [newReportAlert, setNewReportAlert]   = useState(null);
  const [dismissedAlerts, setDismissedAlerts] = useState(new Set());
  const markersMapRef                         = useRef({});

  const mapDivRef     = useRef(null);   // <div> DOM node
  const leafletMapRef = useRef(null);   // L.Map instance
  const markersRef    = useRef(null);   // L.LayerGroup
  const streetTilesRef = useRef(null);
  const satelliteTilesRef = useRef(null);

  // ── Track and trigger new report alert ─────────────────────────────────────────
  useEffect(() => {
    if (reports.length === 0) return;

    let newestItem = null;
    reports.forEach(item => {
      if (item.latestTimestamp) {
        const time = new Date(item.latestTimestamp).getTime();
        const now = new Date().getTime();
        // If within 5 minutes (300,000 ms) and not dismissed
        if (now - time < 300000 && !dismissedAlerts.has(item.latestTimestamp)) {
          if (!newestItem || new Date(item.latestTimestamp) > new Date(newestItem.latestTimestamp)) {
            newestItem = item;
          }
        }
      }
    });

    if (newestItem) {
      const [lon, lat] = newestItem.coordinates;
      setNewReportAlert({ lat, lon, timestamp: newestItem.latestTimestamp });
    } else {
      setNewReportAlert(null);
    }
  }, [reports, dismissedAlerts]);

  const handleNavigateNewReport = () => {
    if (!newReportAlert || !leafletMapRef.current) return;
    const { lat, lon, timestamp } = newReportAlert;
    
    // Zoom and pan to coordinates
    leafletMapRef.current.setView([lat, lon], 16);

    // Open Leaflet popup
    const coordKey = `${lat.toFixed(5)},${lon.toFixed(5)}`;
    const marker = markersMapRef.current[coordKey];
    if (marker) {
      marker.openPopup();
    }

    // Dismiss it so it doesn't show again
    setDismissedAlerts(prev => {
      const next = new Set(prev);
      next.add(timestamp);
      return next;
    });
    setNewReportAlert(null);
  };

  const handleDismissNewReport = () => {
    if (!newReportAlert) return;
    const { timestamp } = newReportAlert;
    setDismissedAlerts(prev => {
      const next = new Set(prev);
      next.add(timestamp);
      return next;
    });
    setNewReportAlert(null);
  };

  // ── Fetch map data ──────────────────────────────────────────────────────────
  const fetchMapData = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/reports/map-data`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setReports(data);
      setLastUpdated(new Date());
      setError(null);

      let critical = 0, high = 0, medium = 0, low = 0;
      data.forEach(item => {
        const c = item.count || 1;
        if (c >= 5) critical++;
        else if (c >= 3) high++;
        else if (c === 2) medium++;
        else low++;
      });
      setStats({ total: data.length, critical, high, medium, low });
    } catch (err) {
      console.error('Map data error:', err);
      setError('Could not load noise reports. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMapData();
    const interval = setInterval(fetchMapData, 30000);
    return () => clearInterval(interval);
  }, [fetchMapData]);

  // ── Init Leaflet map (runs once after DOM is ready) ─────────────────────────
  useEffect(() => {
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapDivRef.current || leafletMapRef.current) return;

        const map = L.map(mapDivRef.current, {
          center: [14.5995, 120.9842],
          zoom: 12,
          zoomControl: true,
        });

        const streetTiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        });

        const satelliteTiles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: 'Tiles &copy; Esri',
          maxZoom: 19,
        });

        streetTilesRef.current = streetTiles;
        satelliteTilesRef.current = satelliteTiles;

        // Default to street view
        streetTiles.addTo(map);

        markersRef.current    = L.layerGroup().addTo(map);
        leafletMapRef.current = map;
        setMapReady(true);   // ← triggers marker drawing
      })
      .catch((err) => {
        console.error('Leaflet load error:', err);
        setError('Could not load the map library. Check your internet connection.');
      });

    return () => {
      cancelled = true;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
        markersRef.current    = null;
        streetTilesRef.current = null;
        satelliteTilesRef.current = null;
      }
    };
  }, []);

  // ── Switch map layers ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!leafletMapRef.current || !streetTilesRef.current || !satelliteTilesRef.current) return;
    const map = leafletMapRef.current;

    if (mapLayer === 'satellite') {
      if (map.hasLayer(streetTilesRef.current)) {
        map.removeLayer(streetTilesRef.current);
      }
      satelliteTilesRef.current.addTo(map);
    } else {
      if (map.hasLayer(satelliteTilesRef.current)) {
        map.removeLayer(satelliteTilesRef.current);
      }
      streetTilesRef.current.addTo(map);
    }
  }, [mapLayer]);

  // ── Redraw markers whenever reports OR map readiness changes ─────────────────
  useEffect(() => {
    if (!mapReady || !leafletMapRef.current || !markersRef.current || !window.L) return;
    drawMarkers(window.L, markersRef.current, reports, markersMapRef);
  }, [mapReady, reports]);

  // ── Invalidate map size after drawer transition (300ms) ─────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      if (leafletMapRef.current) leafletMapRef.current.invalidateSize();
    }, 320);
    return () => clearTimeout(timer);
  }, [drawerVisible]);
  const handleRecenter = () => {
    if (!leafletMapRef.current) return;
    navigator.geolocation?.getCurrentPosition(
      (pos) => leafletMapRef.current.setView([pos.coords.latitude, pos.coords.longitude], 14),
      ()    => leafletMapRef.current.setView([14.5995, 120.9842], 12)
    );
  };

  return (
    <div className="hm-root">
      <div
        className={`hm-drawer-overlay${drawerVisible ? ' visible' : ''}`}
        onClick={() => setDrawerVisible(false)}
      />
      <CustomDrawer isOpen={drawerVisible} onClose={() => setDrawerVisible(false)} />

      <div className={`hm-main${drawerVisible ? ' drawer-open' : ' drawer-closed'}`}>
        {/* Header */}
        <div className="hm-header">
          <button className="hm-menu-btn" onClick={() => setDrawerVisible(true)}>☰</button>
          <div style={{ flex: 1 }}>
            <h1 className="hm-title">Noise Heatmap</h1>
            <p className="hm-subtitle">
              {lastUpdated
                ? `Last updated ${lastUpdated.toLocaleTimeString()} · ${reports.length} location${reports.length !== 1 ? 's' : ''}`
                : 'Loading map data...'}
            </p>
          </div>
          <button className="hm-refresh-btn" onClick={fetchMapData} title="Refresh">
            <span className="material-icons">refresh</span>
          </button>
        </div>

        {/* Stats bar */}
        <div className="hm-stats">
          {[
            { label: 'Locations', value: stats.total,    color: '#8B4513' },
            { label: 'Critical',  value: stats.critical, color: '#B71C1C' },
            { label: 'High',      value: stats.high,     color: '#D32F2F' },
            { label: 'Medium',    value: stats.medium,   color: '#FF9800' },
            { label: 'Low',       value: stats.low,      color: '#FFC107' },
          ].map((s, i) => (
            <div key={i} className="hm-stat-card" style={{ borderTopColor: s.color }}>
              <span className="hm-stat-value" style={{ color: s.color }}>{s.value}</span>
              <span className="hm-stat-label">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="hm-error">
            <span className="material-icons">error_outline</span>
            {error}
            <button className="hm-retry-btn" onClick={fetchMapData}>Retry</button>
          </div>
        )}

        {/* Map */}
        <div className="hm-map-wrap">
          {(loading || !mapReady) && (
            <div className="hm-map-loading">
              <div className="hm-spinner" />
              <span>{!mapReady ? 'Initialising map...' : 'Loading report data...'}</span>
            </div>
          )}

          {newReportAlert && (
            <div className="hm-new-report-alert">
              <span className="material-icons" style={{ color: '#DAA520' }}>notifications_active</span>
              <span className="hm-alert-text">New Report has been submitted!</span>
              <button className="hm-alert-btn-nav" onClick={handleNavigateNewReport}>Navigate It</button>
              <button className="hm-alert-btn-close" onClick={handleDismissNewReport}>×</button>
            </div>
          )}

          <div ref={mapDivRef} className="hm-map" />

          {/* Map Layer Toggle (gayahin ang mobile) */}
          <button
            className="hm-layer-toggle"
            onClick={() => setMapLayer(mapLayer === 'street' ? 'satellite' : 'street')}
          >
            {mapLayer === 'street' ? '🛰️ Satellite' : '🗺️ Street View'}
          </button>

          {/* Legend */}
          <div className="hm-legend">
            <div className="hm-legend-title">
              <span className="material-icons hm-legend-icon">bar_chart</span>
              Noise Levels
            </div>
            <div className="hm-legend-list">
              {LEGEND.map((l) => (
                <div key={l.label} className="hm-legend-item">
                  <div className="hm-legend-left">
                    <span className="hm-legend-dot" style={{ background: l.color, boxShadow: `0 0 6px ${l.color}` }} />
                    <span className="hm-legend-label">{l.label}</span>
                  </div>
                  <span className="hm-legend-desc">{l.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* FABs */}
          <div className="hm-fabs">
            <button className="hm-fab" onClick={handleRecenter} title="My location">
              <span className="material-icons">my_location</span>
            </button>
            <button className="hm-fab" onClick={fetchMapData} title="Refresh data">
              <span className="material-icons">refresh</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Heatmap;
