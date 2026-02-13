const fs = require("fs")
const path = require("path")

const SEED_PATH = path.join(__dirname, "dashboard-seed.json")

const updateMetrics = (data) => {
  data.devices.forEach((device) => {
    device.temperature = Number((Math.random() * 60 + 20).toFixed(2))
    device.metrics.batteryLevel = Math.floor(Math.random() * 100)
    device.metrics.energyUsage = Number((Math.random() * 5).toFixed(2))
    device.lastPing = new Date().toISOString()
  })

  data.generatedAt = new Date().toISOString()
  return data
}

setInterval(() => {
  if (!fs.existsSync(SEED_PATH)) {
    console.log("⚠️ dashboard-seed.json not found. Run generateSeed.js first.")
    return
  }

  const raw = fs.readFileSync(SEED_PATH, "utf8")
  const data = JSON.parse(raw)

  const updated = updateMetrics(data)

  fs.writeFileSync(SEED_PATH, JSON.stringify(updated, null, 2))

  console.log("🔄 Dashboard data auto-updated")
}, 5000)
