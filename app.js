import "dotenv/config"
import cors from "cors"
import express from "express"
import { testDatabaseConection, con } from "./db.js"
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


app.use((req, res, next) => {
  console.log(req.url)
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

app.listen(port, () => { console.log("Server is running") })
