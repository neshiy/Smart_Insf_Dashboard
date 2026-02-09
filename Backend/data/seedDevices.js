const Device = require("../models/device")

const seedDevices = async () => {
  await Device.deleteMany()

  await Device.insertMany([
    {
      name: "Street Light - Colombo 07",
      type: "LIGHT_BOARD",
      region: "Colombo",
      status: "online",
      temperature: 36,
      battery: 80,
      energyUsage: 120,
      uptimeSeconds: 0,
      agentStatus: "connected",
      maintenanceStatus: "none"
    }
  ])

  console.log("Devices seeded")
}

module.exports = seedDevices
