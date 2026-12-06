import "dotenv/config"
import cors from "cors"
import express from "express"
import { testDatabase } from "./db"
import { con } from "./db"
import authRouter from "./routes/auth_routes"

const app = express()

testDatabase()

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




app.use((req, res, next) => {
  res.status(404).send({ message: "the endpoin-t doesn't exist" })
})


const port = process.env.port || 3100

app.listen(port, () => { console.log("Server is running") })
