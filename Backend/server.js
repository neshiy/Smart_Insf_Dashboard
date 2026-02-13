require("dotenv").config()
const express = require("express")
const cors = require("cors")
const fs = require("fs")
const path = require("path")

const app = express()
app.use(cors())
app.use(express.json())

// Serve generated device data (no MongoDB required)
const devicesJsonPath = path.join(__dirname, "dashboard-devices.json")

app.get("/api/devices", (req, res) => {
  if (!fs.existsSync(devicesJsonPath)) {
    return res.status(404).json({ error: "dashboard-devices.json not found. Run: node generateDevices.js" })
  }
  const raw = fs.readFileSync(devicesJsonPath, "utf8")
  const data = JSON.parse(raw)
  res.json(data)
})

// Keep /api/seed as alias
app.get("/api/seed", (req, res) => {
  if (!fs.existsSync(devicesJsonPath)) {
    return res.status(404).json({ error: "dashboard-devices.json not found. Run: node generateDevices.js" })
  }
  const raw = fs.readFileSync(devicesJsonPath, "utf8")
  const data = JSON.parse(raw)
  res.json(data)
})

app.listen(5000, () => console.log("Server running on 5000"))
