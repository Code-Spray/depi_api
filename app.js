import "dotenv/config"
import cors from "cors"
import express from "express"
import { testDatabaseConection, con } from "./db.js"
import { optionalAuth } from "./middlewares/auth_middleware.js"
import { logger } from "./utils/logger.js"
import authRouter from "./routes/auth_routes.js"
import userRouter from "./routes/user_router.js"
import tripsRouter from "./routes/trips_routes.js"
import bookingRouter from "./routes/booking_routes.js"
import reviewsRouter from "./routes/reviews_router.js"
import adminRouter from "./routes/admin_router.js"



const app = express()

testDatabaseConection()

app.use(express.json())

app.use(cors())

app.use(express.urlencoded())


app.use(async (req, res, next) => {
  const rawIp = req.headers["x-forwarded-for"]?.split(",")[0] || req.socket?.remoteAddress || req.ip || "unknown"
  const ip = rawIp.replace("::ffff:", "").trim()
  const decoded = optionalAuth(req.headers)

  let authInfo = "Status: Not Registered"

  if (decoded?.id) {
    try {
      const userResult = await con.query(
        "SELECT id, username, nickname, email, role FROM users_data WHERE id = $1",
        [decoded.id]
      )
      if (userResult.rowCount > 0) {
        const user = userResult.rows[0]
        authInfo = `Status: Registered | ID: ${user.id} | Name: ${user.nickname} | Username: ${user.username} | Email: ${user.email} | Role: ${user.role}`
      } else {
        authInfo = `Status: Registered | ID: ${decoded.id} | Role: ${decoded.role || "unknown"}`
      }
    } catch {
      authInfo = `Status: Registered | ID: ${decoded.id} | Role: ${decoded.role || "unknown"}`
    }
  }

  logger.separator()
  logger.info(`[${req.method} ${req.originalUrl}] | IP: ${ip} | ${authInfo}`)
  next()
})

app.get("/", (req, res) => {
  res.status(200).json({ "message": "welcome to my api" })
})

app.use("/auth", authRouter)

app.use("/users", userRouter)

app.use("/trips", tripsRouter)

app.use("/booking", bookingRouter)

app.use("/reviews", reviewsRouter)

app.use("/admin", adminRouter)


app.use((req, res, next) => {
  res.status(404).send({ message: "the endpoint doesn't exist" })
  return
})

const port = process.env.port || 3000

app.listen(port, () => { logger.info(`Server is running on port ${port}`) })
