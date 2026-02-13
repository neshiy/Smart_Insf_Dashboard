const fs = require("fs");

const TOTAL_DEVICES = 200;
const REGIONS = ["North Zone", "South Zone", "East Zone", "West Zone", "Central Zone"];
const DEVICE_TYPES = ["light", "cctv", "solar"];
const STATUS = ["online", "offline", "maintenance"];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max) {
  return +(Math.random() * (max - min) + min).toFixed(2);
}

function randomStatus() {
  const r = Math.random();
  if (r < 0.8) return "online";
  if (r < 0.9) return "maintenance";
  return "offline";
}

function generateDevice(id) {
  const type = DEVICE_TYPES[randomInt(0, DEVICE_TYPES.length - 1)];
  const region = REGIONS[randomInt(0, REGIONS.length - 1)];
  const status = randomStatus();

  return {
    id: `device-${id}`,
    name: `${type.toUpperCase()}-${id}`,
    type,
    region,
    status,
    uptime: randomFloat(85, 100),
    temperature: randomFloat(20, 75),
    lastPing: new Date().toISOString(),
    metrics: {
      energyUsage: randomFloat(0.5, 8),
      batteryLevel: randomInt(20, 100),
      powerOutput: type === "solar" ? randomFloat(2, 12) : null,
      motionEvents: type === "cctv" ? randomInt(0, 50) : null,
      brightness: type === "light" ? randomInt(0, 100) : null
    }
  };
}

function generateAlerts(devices) {
  return devices
    .filter(d => d.status === "offline" || (d.temperature > 65))
    .map(d => ({
      id: `alert-${d.id}`,
      deviceId: d.id,
      severity: d.status === "offline" ? "critical" : "warning",
      message: d.status === "offline" ? "Device is offline" : "High temperature detected",
      timestamp: new Date().toISOString()
    }));
}

function generateDashboard() {
  const devices = Array.from({ length: TOTAL_DEVICES }, (_, i) => generateDevice(i + 1));
  const alerts = generateAlerts(devices);

  const analytics = {
    totalDevices: devices.length,
    online: devices.filter(d => d.status === "online").length,
    offline: devices.filter(d => d.status === "offline").length,
    maintenance: devices.filter(d => d.status === "maintenance").length,
    totalEnergy: +devices.reduce((sum, d) => sum + (d.metrics.energyUsage || 0), 0).toFixed(2),
    avgUptime: +(
      devices.reduce((sum, d) => sum + d.uptime, 0) / devices.length
    ).toFixed(2)
  };

  return {
    lastUpdated: new Date().toISOString(),
    regions: REGIONS.map((name, i) => ({ id: `region-${i + 1}`, name })),
    devices,
    alerts,
    analytics
  };
}

// Write JSON file
const dashboard = generateDashboard();
fs.writeFileSync("dashboard-devices.json", JSON.stringify(dashboard, null, 2));
console.log("✅ dashboard-devices.json created with 200 devices!");
