const express = require("express")
const fs = require("fs")
const path = require("path")

const router = express.Router()

const seedPath = path.join(
  __dirname,
  "..",
  "config",
  "data",
  "dashboard-seed.json"
)

router.get("/", (req, res) => {
  if (!fs.existsSync(seedPath)) {
    return res.status(404).json({
      error: "dashboard-seed.json not found",
      hint: "Run config/data/generateSeed.js first"
    })
  }

  const raw = fs.readFileSync(seedPath, "utf8")
  const data = JSON.parse(raw)

  return res.json(data)
})

module.exports = router
