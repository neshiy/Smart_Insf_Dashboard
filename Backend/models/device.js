const mongoose = require("mongoose")

const DeviceSchema = new mongoose.Schema({
  name: String,
  type: String, // LIGHT_BOARD | CCTV | SOLAR
  region: String,
  status: String,
  temperature: Number,
  battery: Number,
  energyUsage: Number,
  uptimeSeconds: Number,
  lastSeen: Date,
  agentStatus: String,
  maintenanceStatus: String
})

module.exports = mongoose.model("Device", DeviceSchema)
