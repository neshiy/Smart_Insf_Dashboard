const Device = require("../models/Device")

const random = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min

const updateDevices = async () => {
  const devices = await Device.find()

  for (let d of devices) {
    if (d.status === "online") d.uptimeSeconds += 5

    d.temperature += random(-1, 2)
    d.battery -= random(0, 2)
    d.energyUsage = d.status === "online" ? random(60, 200) : 0

    if (Math.random() < 0.03)
      d.status = d.status === "online" ? "offline" : "online"

    d.agentStatus = d.status === "online" ? "connected" : "disconnected"
    d.maintenanceStatus =
      d.temperature > 70 || d.battery < 20 ? "required" : "none"

    d.lastSeen = new Date()
    await d.save()
  }

  console.log("🔄 Device data updated")
}

module.exports = updateDevices
