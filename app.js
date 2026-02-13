const MAPS_API_URL = 'https://maps.googleapis.com/maps/api/js?key=AIzaSyAOVYRIgupAurZup5y1PRh8Ismb1A3lLao&libraries=places&callback=initMap';

const intersections = [
  { id: 'Connaught Place Circle', corridor: 'Central Spine', lat: 28.6315, lng: 77.2167 },
  { id: 'India Gate Crossing', corridor: 'Rajpath Corridor', lat: 28.6129, lng: 77.2295 },
  { id: 'Karol Bagh Junction', corridor: 'West Link', lat: 28.6519, lng: 77.1909 },
  { id: 'Chandni Chowk Square', corridor: 'Old Delhi Axis', lat: 28.6506, lng: 77.2303 },
  { id: 'Rajiv Chowk Metro', corridor: 'Central Spine', lat: 28.633, lng: 77.2194 },
  { id: 'ITO Intersection', corridor: 'Yamuna Link', lat: 28.6289, lng: 77.241 }
];

const state = {
  filter: 'all',
  nodes: intersections.map((item) => ({
    ...item,
    queue: 14 + Math.random() * 30,
    avgSpeed: 16 + Math.random() * 28,
    vehicles: 380 + Math.floor(Math.random() * 900),
    phase: Math.random() > 0.5 ? 'Green' : 'Red',
    timeRemaining: 3 + Math.floor(Math.random() * 45)
  })),
  analytics: Array.from({ length: 24 }, () => ({
    vehicles: 2000 + Math.random() * 7000,
    speed: 16 + Math.random() * 32,
    congestion: 15 + Math.random() * 65
  }))
};

const currentTime = document.getElementById('currentTime');
const kpiGrid = document.getElementById('kpiGrid');
const mapMessage = document.getElementById('mapMessage');
const alertsList = document.getElementById('alertsList');
const unresolvedCount = document.getElementById('unresolvedCount');
const signalsGrid = document.getElementById('signalsGrid');
const analyticsKpis = document.getElementById('analyticsKpis');
const signalKpis = document.getElementById('signalKpis');
const predictionKpis = document.getElementById('predictionKpis');
const predictionList = document.getElementById('predictionList');

let map;
let markers = [];

function clamp(num, min, max) {
  return Math.min(Math.max(num, min), max);
}

function scoreNode(node) {
  const queueFactor = node.queue / 60;
  const speedFactor = 1 - node.avgSpeed / 50;
  return clamp((queueFactor * 0.6 + speedFactor * 0.4) * 100, 0, 100);
}

function severity(score) {
  if (score > 70) return ['risk', 'CRITICAL'];
  if (score > 45) return ['warn', 'WARNING'];
  return ['good', 'HEALTHY'];
}

function statusColor(levelClass) {
  if (levelClass === 'risk') return '#f87171';
  if (levelClass === 'warn') return '#fbbf24';
  return '#2dd4a0';
}

function updateClock() {
  currentTime.textContent = new Date().toLocaleString();
}

function updateSimulation() {
  state.nodes = state.nodes.map((n) => {
    const queue = clamp(n.queue + (Math.random() - 0.46) * 7, 4, 78);
    const avgSpeed = clamp(n.avgSpeed + (Math.random() - 0.5) * 3 - queue / 160, 8, 52);
    const phase = Math.random() > 0.55 ? 'Green' : 'Red';
    const timeRemaining = clamp(n.timeRemaining + (Math.random() > 0.6 ? -1 : 1), 2, 50);
    const vehicles = clamp(Math.round(n.vehicles + (Math.random() - 0.45) * 70), 120, 1800);
    return { ...n, queue, avgSpeed, phase, timeRemaining, vehicles };
  });

  state.analytics = state.analytics.map((p) => ({
    vehicles: clamp(p.vehicles + (Math.random() - 0.48) * 600, 1300, 9500),
    speed: clamp(p.speed + (Math.random() - 0.5) * 2, 10, 46),
    congestion: clamp(p.congestion + (Math.random() - 0.52) * 7, 8, 95)
  }));
}

function renderKpis(target, entries) {
  target.innerHTML = entries
    .map(([label, value, color]) => `<article class="kpi"><div class="label">${label}</div><div class="value ${color}">${value}</div></article>`)
    .join('');
}

function renderDashboardKpis() {
  const totalSignals = state.nodes.length;
  const criticalSignals = state.nodes.filter((n) => scoreNode(n) > 70).length;
  const activeSignals = totalSignals - criticalSignals;
  const totalVehicles = state.nodes.reduce((sum, n) => sum + n.vehicles, 0);

  renderKpis(kpiGrid, [
    ['TOTAL SIGNALS', totalSignals, 'blue'],
    ['ACTIVE SIGNALS', activeSignals, 'green'],
    ['CRITICAL SIGNALS', criticalSignals, 'red'],
    ['TOTAL VEHICLES', totalVehicles, 'purple']
  ]);
}

function renderAnalyticsKpis() {
  const avgCongestion = Math.round(state.analytics.reduce((a, b) => a + b.congestion, 0) / state.analytics.length);
  const avgSpeed = Math.round(state.analytics.reduce((a, b) => a + b.speed, 0) / state.analytics.length);
  const trend = ((state.analytics[state.analytics.length - 1].vehicles - state.analytics[0].vehicles) / state.analytics[0].vehicles) * 100;

  renderKpis(analyticsKpis, [
    ['AVG CONGESTION', `${avgCongestion}%`, avgCongestion > 70 ? 'red' : 'blue'],
    ['SYSTEM EFFICIENCY', `${Math.max(1, 100 - avgCongestion)}%`, 'green'],
    ['TRAFFIC TREND', `${trend >= 0 ? '+' : ''}${trend.toFixed(1)}%`, 'blue'],
    ['AVG SPEED', `${avgSpeed} km/h`, 'purple']
  ]);
}

function renderSignalKpis() {
  const healthy = state.nodes.filter((n) => scoreNode(n) <= 45).length;
  const warning = state.nodes.filter((n) => scoreNode(n) > 45 && scoreNode(n) <= 70).length;
  const critical = state.nodes.filter((n) => scoreNode(n) > 70).length;

  renderKpis(signalKpis, [
    ['TOTAL SIGNALS', state.nodes.length, 'blue'],
    ['HEALTHY', healthy, 'green'],
    ['WARNING', warning, 'purple'],
    ['CRITICAL', critical, 'red']
  ]);
}

function renderPredictionKpis() {
  const highRisk = state.nodes.filter((n) => scoreNode(n) > 70).length;
  const eta = 18 + highRisk * 3;
  renderKpis(predictionKpis, [
    ['AI MODEL', 'GPT-6.2', 'purple'],
    ['PREDICTIONS RUNNING', state.nodes.length, 'green'],
    ['HIGH RISK ALERTS', highRisk, 'red'],
    ['ETA TO NORMALIZE', `${eta} min`, 'blue']
  ]);
}

function renderAlerts() {
  const badNodes = state.nodes.filter((n) => scoreNode(n) > 45).sort((a, b) => scoreNode(b) - scoreNode(a)).slice(0, 3);
  unresolvedCount.textContent = badNodes.length;

  if (!badNodes.length) {
    alertsList.innerHTML = '<p class="helper">No active alerts.</p>';
    return;
  }

  alertsList.innerHTML = badNodes
    .map((n) => {
      const [levelClass] = severity(scoreNode(n));
      const desc = levelClass === 'risk' ? `Heavy congestion detected, average speed below ${Math.round(n.avgSpeed)} km/h` : 'Signal timing may need adjustment during peak load';
      return `<article class="alert-item ${levelClass === 'risk' ? 'red' : ''}"><div class="alert-title">${n.id}</div><div class="alert-desc">${desc}</div><div class="alert-time">${new Date().toLocaleString()}</div></article>`;
    })
    .join('');
}

function renderSignals() {
  const filtered = state.nodes.filter((n) => {
    const [level] = severity(scoreNode(n));
    return state.filter === 'all' ? true : state.filter === level;
  });

  signalsGrid.innerHTML = filtered
    .map((n) => {
      const [levelClass, label] = severity(scoreNode(n));
      return `<article class="signal-card"><div class="signal-top"><div><div class="signal-name">${n.id}</div><div class="signal-coord">${n.lat.toFixed(4)}, ${n.lng.toFixed(4)}</div></div><span class="badge ${levelClass}">${label}</span></div><div class="metrics-list"><div class="metric-row"><span>Current Phase</span><strong>${n.phase}</strong></div><div class="metric-row"><span>Time Remaining</span><strong>${Math.round(n.timeRemaining)}s</strong></div><div class="metric-row"><span>Vehicles</span><strong>${n.vehicles}</strong></div><div class="metric-row"><span>Avg Speed</span><strong>${n.avgSpeed.toFixed(1)} km/h</strong></div></div></article>`;
    })
    .join('');
}

function drawLine(canvasId, values, color, maxY) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = '#23344f';
  for (let i = 0; i <= 4; i++) {
    const y = (height / 4) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  values.forEach((v, i) => {
    const x = (i / (values.length - 1)) * (width - 16) + 8;
    const y = height - (v / maxY) * (height - 24) - 12;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function drawBars(canvasId, values, color, maxY) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  const barWidth = (width - 30) / values.length;

  values.forEach((v, i) => {
    const h = (v / maxY) * (height - 20);
    const x = 10 + i * barWidth;
    const y = height - h - 8;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, barWidth - 4, h);
  });
}

function renderCharts() {
  drawLine('vehicleChart', state.analytics.map((p) => p.vehicles), '#3b82f6', 10000);
  drawLine('speedChart', state.analytics.map((p) => p.speed), '#34d399', 50);
  drawBars('congestionChart', state.analytics.map((p) => p.congestion), '#f59e0b', 100);
}

function renderPredictions() {
  predictionList.innerHTML = state.nodes
    .map((n) => {
      const [level, label] = severity(scoreNode(n));
      const text =
        level === 'risk'
          ? `Predicted spillback risk in next 10-15 minutes. Increase green split and activate diversion suggestions.`
          : `Stable to moderate flow expected. Maintain adaptive cycle and monitor queue variance.`;
      return `<article class="prediction-item"><div class="signal-top"><h4>${n.id}</h4><span class="badge ${level}">${label}</span></div><p>${text}</p></article>`;
    })
    .join('');
}

function renderMapMarkers() {
  if (!markers.length) return;
  state.nodes.forEach((node, i) => {
    const [levelClass] = severity(scoreNode(node));
    markers[i].setIcon({ path: google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: statusColor(levelClass), fillOpacity: 0.95, strokeColor: '#f8fafc', strokeWeight: 1 });
    markers[i].setTitle(`${node.id} | ${node.phase} | Queue ${Math.round(node.queue)} | Speed ${Math.round(node.avgSpeed)} km/h`);
  });
}

function initMap() {
  map = new google.maps.Map(document.getElementById('googleMap'), {
    center: { lat: 28.628, lng: 77.218 },
    zoom: 12,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true
  });

  markers = state.nodes.map((node) => {
    const marker = new google.maps.Marker({
      position: { lat: node.lat, lng: node.lng },
      map,
      title: node.id,
      icon: { path: google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: '#2dd4a0', fillOpacity: 0.95, strokeColor: '#f8fafc', strokeWeight: 1 }
    });

    const infowindow = new google.maps.InfoWindow({ content: `<strong>${node.id}</strong><br/>${node.corridor}` });
    marker.addListener('click', () => infowindow.open({ anchor: marker, map }));
    return marker;
  });

  renderMapMarkers();
  mapMessage.textContent = 'Google map connected. Marker colors update with live signal health.';
}

window.initMap = initMap;

function injectGoogleMapsScript() {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.maps) return resolve();
    const script = document.createElement('script');
    script.src = MAPS_API_URL;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Script load failed'));
    document.head.appendChild(script);
  });
}

function setupNavigation() {
  const nav = document.getElementById('menuNav');
  const views = document.querySelectorAll('.view');

  nav.addEventListener('click', (e) => {
    const target = e.target.closest('.menu-item');
    if (!target) return;

    nav.querySelectorAll('.menu-item').forEach((btn) => btn.classList.remove('active'));
    target.classList.add('active');

    views.forEach((v) => v.classList.remove('active'));
    document.getElementById(target.dataset.view).classList.add('active');
  });

  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      state.filter = chip.dataset.filter;
      renderSignals();
    });
  });
}

function renderAll() {
  updateClock();
  renderDashboardKpis();
  renderAnalyticsKpis();
  renderSignalKpis();
  renderPredictionKpis();
  renderAlerts();
  renderSignals();
  renderCharts();
  renderPredictions();
  renderMapMarkers();
}

async function init() {
  setupNavigation();
  renderAll();
  try {
    await injectGoogleMapsScript();
    if (!map && window.google && window.google.maps) initMap();
  } catch (error) {
    mapMessage.textContent = 'Map failed to load. Please verify Google Maps key permissions.';
  }

  setInterval(() => {
    updateSimulation();
    renderAll();
  }, 3000);

  setInterval(updateClock, 1000);
}

init();
