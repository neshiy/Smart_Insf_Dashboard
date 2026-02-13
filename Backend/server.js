require("dotenv").config()
const express = require("express")
const cors = require("cors")
const connectDB = require("./config/db")
const updateDevices = require("./services/dataEngine")

connectDB()

const app = express()
app.use(cors())
app.use(express.json())

app.use("/api/devices", require("./routes/deviceRoutes"))
app.use("/api/seed", require("./routes/seedRoutes"))

setInterval(updateDevices, 5000)

app.listen(5000, () => console.log("Server running on 5000"))
