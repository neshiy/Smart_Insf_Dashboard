const mongoose = require("mongoose")

const AlertSchema = new mongoose.Schema({
  deviceId: mongoose.Schema.Types.ObjectId,
  type: String,
  message: String,
  timestamp: Date,
  resolved: Boolean
})

module.exports = mongoose.model("Alert", AlertSchema)
