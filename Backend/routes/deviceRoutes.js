const express = require("express")
const Device = require("../models/Device")
const router = express.Router()

router.get("/", async (req, res) => {
  const devices = await Device.find()
  res.json(devices)
})

module.exports = router
