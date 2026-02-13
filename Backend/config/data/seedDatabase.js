const fs = require("fs")
const path = require("path")
const mongoose = require("mongoose")

const connectDB = require("../db")
const Device = require("../../models/Device")
const Alert = require("../../models/Alert")

const SEED_PATH = path.join(__dirname, "dashboard-seed.json")

const typeMap = {
  light: "LIGHT_BOARD",
  cctv: "CCTV",
  solar: "SOLAR"
}

const normalizeStatus = (status) =>
  status === "maintenance" ? "offline" : status

const toNumber = (value) => {
  const parsed = Number(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

const loadSeed = () => {
  if (!fs.existsSync(SEED_PATH)) {
    throw new Error("dashboard-seed.json not found. Run generateSeed.js first.")
  }

  return JSON.parse(fs.readFileSync(SEED_PATH, "utf8"))
}

const buildDevices = (seed) => {
  const regionMap = new Map(
    (seed.regions || []).map((region) => [region.id, region.name])
  )

  return (seed.devices || []).map((device) => {
    const temperature = toNumber(device.temperature)
    const battery = toNumber(device.metrics?.batteryLevel)
    const energyUsage = toNumber(device.metrics?.energyUsage)
    const status = normalizeStatus(device.status)

    return {
      name: device.name,
      type: typeMap[device.type] || device.type,
      region: regionMap.get(device.regionId) || device.regionId,
      status,
      temperature,
      battery,
      energyUsage,
      uptimeSeconds: Math.round(toNumber(device.uptime) * 3600),
      lastSeen: device.lastPing ? new Date(device.lastPing) : new Date(),
      agentStatus: status === "online" ? "connected" : "disconnected",
      maintenanceStatus:
        temperature > 70 || battery < 20 ? "required" : "none"
    }
  })
}

const buildAlerts = (seed, deviceIdMap) =>
  (seed.alerts || [])
    .map((alert) => {
      const mappedId = deviceIdMap.get(alert.deviceId)
      if (!mappedId) {
        return null
      }

      return {
        deviceId: mappedId,
        type: alert.severity ? alert.severity.toUpperCase() : "INFO",
        message: alert.message,
        timestamp: alert.createdAt ? new Date(alert.createdAt) : new Date(),
        resolved: false
      }
    })
    .filter(Boolean)

const seedDatabase = async () => {
  await connectDB()

  const seed = loadSeed()
  const devicePayload = buildDevices(seed)

  await Alert.deleteMany({})
  await Device.deleteMany({})

  const insertedDevices = await Device.insertMany(devicePayload)
  const deviceIdMap = new Map(
    (seed.devices || []).map((device, index) => [device.id, insertedDevices[index]._id])
  )

  const alertPayload = buildAlerts(seed, deviceIdMap)
  if (alertPayload.length) {
    await Alert.insertMany(alertPayload)
  }

  console.log(`✅ Seeded ${insertedDevices.length} devices`)
  console.log(`✅ Seeded ${alertPayload.length} alerts`)
}

seedDatabase()
  .catch((error) => {
    console.error("Seeding failed:", error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.connection.close()
  })
