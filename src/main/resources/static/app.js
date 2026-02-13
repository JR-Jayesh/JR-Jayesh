const MAPS_API_URL = 'https://maps.googleapis.com/maps/api/js?key=AIzaSyAOVYRIgupAurZup5y1PRh8Ismb1A3lLao&libraries=places&callback=initMap';

const currentTime = document.getElementById('currentTime');
const dashboardKpis = document.getElementById('dashboardKpis');
const analyticsKpis = document.getElementById('analyticsKpis');
const signalKpis = document.getElementById('signalKpis');
const predictionKpis = document.getElementById('predictionKpis');
const alertsList = document.getElementById('alertsList');
const signalsGrid = document.getElementById('signalsGrid');
const predictionList = document.getElementById('predictionList');
const mapMessage = document.getElementById('mapMessage');

let map;
let markers = [];
let latestSignals = [];

function setClock() {
  currentTime.textContent = new Date().toLocaleString();
}

function kpiTemplate(items) {
  return items.map(item => `<article class="kpi"><div class="label">${item.label}</div><div class="value">${item.value}</div></article>`).join('');
}

function drawBarChart(canvasId, values, color, maxValue) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);

  const leftPadding = 20;
  const bottomPadding = 24;
  const usableHeight = height - bottomPadding - 20;
  const barWidth = (width - leftPadding * 2) / values.length;

  ctx.font = '11px Inter';
  ctx.textAlign = 'center';

  values.forEach((value, i) => {
    const barHeight = (value / maxValue) * usableHeight;
    const x = leftPadding + i * barWidth;
    const y = height - bottomPadding - barHeight;
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y, barWidth - 4, barHeight);

    ctx.fillStyle = '#d5e4ff';
    ctx.fillText(Math.round(value).toString(), x + barWidth / 2, y - 4);
  });
}

function renderSignals(signals) {
  signalsGrid.innerHTML = signals.map(signal => `
    <article class="signal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <strong>${signal.id}</strong>
        <span class="badge ${signal.status}">${signal.status}</span>
      </div>
      <div style="margin-top:6px;color:#9eb0d1;font-size:13px;">${signal.corridor}</div>
      <div style="margin-top:8px;font-size:13px;line-height:1.5;">
        <div>Phase: <b>${signal.phase}</b></div>
        <div>Time Remaining: <b>${signal.timeRemaining}s</b></div>
        <div>Vehicles: <b>${signal.vehicles}</b></div>
        <div>Avg Speed: <b>${signal.avgSpeed} km/h</b></div>
        <div>Queue: <b>${signal.queue}</b></div>
      </div>
    </article>
  `).join('');
}

function renderPredictions(predictions) {
  predictionList.innerHTML = predictions.map(p => `
    <article class="prediction-item">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong>${p.signal}</strong>
        <span class="badge ${p.severity}">${p.severity}</span>
      </div>
      <p>${p.recommendation}</p>
      <small>Expected delay: ${p.expectedDelaySeconds}s</small>
    </article>
  `).join('');
}

function renderAlerts(signals) {
  const alerts = signals.filter(s => s.status !== 'HEALTHY').slice(0, 5);
  if (!alerts.length) {
    alertsList.innerHTML = '<p>No active alerts</p>';
    return;
  }

  alertsList.innerHTML = alerts.map(a => `
    <article class="alert-item ${a.status === 'CRITICAL' ? 'critical' : ''}">
      <div><strong>${a.id}</strong></div>
      <div style="font-size:13px;opacity:0.9;">Queue ${a.queue}, speed ${a.avgSpeed} km/h</div>
    </article>
  `).join('');
}

function updateMapMarkers(signals) {
  latestSignals = signals;
  if (!map || markers.length === 0) return;

  signals.forEach((signal, idx) => {
    if (!markers[idx]) return;
    const color = signal.status === 'CRITICAL' ? '#f87171' : signal.status === 'WARNING' ? '#fbbf24' : '#2dd4a0';
    markers[idx].setIcon({
      path: google.maps.SymbolPath.CIRCLE,
      scale: 9,
      fillColor: color,
      fillOpacity: 0.95,
      strokeColor: '#fff',
      strokeWeight: 1
    });
    markers[idx].setTitle(`${signal.id} | ${signal.status}`);
  });
}

async function loadData() {
  const [summary, signals, points, predictions] = await Promise.all([
    fetch('/servlet/summary').then(r => r.json()),
    fetch('/servlet/signals').then(r => r.json()),
    fetch('/servlet/timeseries').then(r => r.json()),
    fetch('/servlet/predictions').then(r => r.json())
  ]);

  dashboardKpis.innerHTML = kpiTemplate([
    { label: 'TOTAL SIGNALS', value: summary.totalSignals },
    { label: 'ACTIVE SIGNALS', value: summary.activeSignals },
    { label: 'CRITICAL SIGNALS', value: summary.criticalSignals },
    { label: 'TOTAL VEHICLES', value: summary.totalVehicles }
  ]);

  analyticsKpis.innerHTML = kpiTemplate([
    { label: 'AVG CONGESTION', value: `${summary.avgCongestion}%` },
    { label: 'UNRESOLVED ALERTS', value: summary.unresolvedAlerts },
    { label: 'DATA RECORDS', value: points.length },
    { label: 'LIVE MODE', value: 'ON' }
  ]);

  signalKpis.innerHTML = dashboardKpis.innerHTML;
  predictionKpis.innerHTML = kpiTemplate([
    { label: 'PREDICTIONS RUNNING', value: predictions.length },
    { label: 'HIGH RISK', value: predictions.filter(p => p.severity === 'CRITICAL').length },
    { label: 'MODEL', value: 'JAVA-AI v1' },
    { label: 'STATUS', value: 'ACTIVE' }
  ]);

  drawBarChart('vehicleChart', points.map(p => p.vehicles), '#4f8cff', 10000);
  drawBarChart('speedChart', points.map(p => p.speed), '#38d39f', 60);
  drawBarChart('congestionChart', points.map(p => p.congestion), '#f7b731', 100);

  renderSignals(signals);
  renderPredictions(predictions);
  renderAlerts(signals);
  updateMapMarkers(signals);
}

function setupNavigation() {
  const nav = document.getElementById('menuNav');
  const views = document.querySelectorAll('.view');

  nav.addEventListener('click', (e) => {
    const target = e.target.closest('.menu-item');
    if (!target) return;
    document.querySelectorAll('.menu-item').forEach(btn => btn.classList.remove('active'));
    target.classList.add('active');
    views.forEach(v => v.classList.remove('active'));
    document.getElementById(target.dataset.view).classList.add('active');
  });
}

function injectMapScript() {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.maps) return resolve();
    const script = document.createElement('script');
    script.src = MAPS_API_URL;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Google map load failed'));
    document.head.appendChild(script);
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

  markers = latestSignals.map(signal => {
    const marker = new google.maps.Marker({
      position: { lat: signal.lat, lng: signal.lng },
      map,
      title: signal.id
    });
    return marker;
  });

  mapMessage.textContent = 'Live map connected to Java backend data.';
  updateMapMarkers(latestSignals);
}

window.initMap = initMap;

async function boot() {
  setupNavigation();
  setClock();
  await loadData();
  try {
    await injectMapScript();
    if (!map && latestSignals.length) initMap();
  } catch (e) {
    mapMessage.textContent = 'Map not available in this environment.';
  }

  setInterval(setClock, 1000);
  setInterval(loadData, 4000);
}

boot();
