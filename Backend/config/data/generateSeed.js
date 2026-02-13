const fs = require("fs")
const path = require("path")

const DEVICE_COUNT = 200
const REGION_COUNT = 5
const OUTPUT_PATH = path.join(__dirname, "dashboard-seed.json")

const deviceTypes = ["light", "cctv", "solar"]
const regionNames = ["Colombo", "Kandy", "Galle", "Jaffna", "Matara"]

const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min

const randomFloat = (min, max) =>
  Number((Math.random() * (max - min) + min).toFixed(2))

const randomStatus = () => {
  const statuses = ["online", "offline", "maintenance"]
  return statuses[randomInt(0, statuses.length - 1)]
}

const regions = Array.from({ length: REGION_COUNT }, (_, i) => ({
  id: `region-${i + 1}`,
  name: regionNames[i % regionNames.length],
  healthScore: randomInt(70, 100)
}))

const generateDevice = (i) => {
  const type = deviceTypes[randomInt(0, deviceTypes.length - 1)]
  const status = randomStatus()

  return {
    id: `device-${i + 1}`,
    name: `${type.toUpperCase()}-${i + 1}`,
    type,
    regionId: regions[randomInt(0, regions.length - 1)].id,
    status,
    uptime: randomFloat(85, 100),
    temperature: randomFloat(20, 80),
    lastPing: new Date().toISOString(),
    metrics: {
      powerOutput: type === "solar" ? randomFloat(1, 10) : null,
      energyUsage: randomFloat(0.5, 5),
      batteryLevel: randomInt(20, 100),
      motionEvents: type === "cctv" ? randomInt(0, 50) : null,
      brightness: type === "light" ? randomInt(0, 100) : null
    }
  }
}

const generateAlert = (device) => {
  if (device.status === "offline") {
    return {
      id: `alert-${device.id}`,
      deviceId: device.id,
      severity: "critical",
      message: "Device is offline",
      createdAt: new Date().toISOString()
    }
  }
  return null
}

const devices = Array.from({ length: DEVICE_COUNT }, (_, i) => generateDevice(i))
const alerts = devices.map(generateAlert).filter(Boolean)

const dashboard = {
  generatedAt: new Date().toISOString(),
  regions,
  devices,
  alerts,
  users: [],
  analytics: {
    totalDevices: devices.length,
    onlineDevices: devices.filter((d) => d.status === "online").length,
    offlineDevices: devices.filter((d) => d.status === "offline").length,
    maintenanceDevices: devices.filter((d) => d.status === "maintenance").length,
    totalEnergyGenerated: Number(
      devices
        .filter((d) => d.type === "solar")
        .reduce((sum, d) => sum + (d.metrics.powerOutput || 0), 0)
        .toFixed(2)
    )
  }
}

fs.writeFileSync(OUTPUT_PATH, JSON.stringify(dashboard, null, 2))

console.log("✅ Massive dashboard-seed.json created with 200 devices")
