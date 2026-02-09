const Alert = require("../models/Alert")

const generateAlerts = async (device) => {
  if (device.status === "offline") {
    await Alert.create({
      deviceId: device._id,
      type: "CRITICAL",
      message: "Device offline",
      timestamp: new Date(),
      resolved: false
    })
  }
}

module.exports = generateAlerts
