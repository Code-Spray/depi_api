import "dotenv/config"
import cors from "cors"
import express from "express"

import bc from "bcrypt"
import jwt from "jsonwebtoken"
import { testDatabase } from "./db"
import { con } from "./db"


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

app.post("/auth/signup", async (req, res) => {
  console.log(req.body)
  let user_info = {}

  try {
    user_info = checkUserBody(req.body, ["nickname", "username", "email", "password"])
  } catch (error) {
    console.log("Error in request body : ", error.message)
    res.status(400).send({ message: error.message })
    return
  }

  let { nickname, username, email, password } = user_info

  try {
    password = await bc.hash(password, 5)
  } catch (error) {
    console.log("Error from the server that the hashing faild exists: ", error)
    res.status(500).send({ message: "Error from the server " })
    return
  }

  try {
    const selectq = `SELECT * FROM users_data 
                        WHERE username = $1 OR email = $2
        `
    let values = [username, email]
    const selectResult = await con.query(selectq, values)
    if (selectResult.rowCount > 0) {
      console.log("The username or email already exists")
      res.status(409).send({ message: "The username or email already exists" })
      return
    }
  } catch (error) {
    console.log("Error frome the Database while checking if the user already exists: ", error)
    res.status(500).send({ message: "Error frome the Database while checking if the user already exists: " })
    return
  }

  try {
    const insertq = `INSERT INTO users_data (username , email , password , nickname) 
        VALUES ($1,$2,$3,$4)
        RETURNING id , username, email, nickname
        `
    let values = [username, email, password, nickname]
    const addingResult = await con.query(insertq, values)
    try {
      const newUserId = addingResult.rows[0].id
      let token = jwt.sign({ id: newUserId, roll: "normalUser" }, process.env.secret, { expiresIn: "2h" })
      console.log({
        "what's added": addingResult.rows,
        "JWT": token
      })
      res.status(201).send({
        "what's added": addingResult.rows,
        "JWT": token
      })
      return
    } catch (error) {
      console.log("Error frome the Database while making the JWT: ", error)
      res.status(500).send({ message: "Error frome the Database while adding the user: " })
      return
    }
  } catch (error) {
    console.log("Error frome the Database while adding the user: ", error)
    res.status(500).send({ message: "Error frome the Database while adding the user: " })
    return
  }

})

app.post("auth/login", async (req, res) => {
  console.log(req.body)

  let user_info = {}
  let id
  try {
    user_info = checkUserBody(req.body, ["username", "password"])
  } catch (error) {
    console.log("Error in request body : ", error.message)
    res.status(400).send({ message: error.message })
    return
  }

  let { username, password } = user_info

  try {
    const usernameCheckq = `SELECT * FROM users_data WHERE username = $1`
    const usernameCheckResult = await con.query(usernameCheckq, [username])
    if (usernameCheckResult.rowCount <= 0) {
      console.log("the username Incorrect")
      res.status(401).send({ message: "the username or password is Incorrect" })
      return
    }
    id = usernameCheckResult.rows[0].id
  } catch (error) {
    console.log("Error frome the Database while checking the user existing: ", error)
    res.status(500).send({ message: "Error frome the Database while checking the user existing" })
    return
  }

  try {
    const passwordnameCheckq = `SELECT password FROM users_data WHERE username = $1`
    const passwordCheckResult = await con.query(passwordnameCheckq, [username])
    const compareing = await bc.compare(password, passwordCheckResult.rows[0].password)
    if (passwordCheckResult.rowCount <= 0 || compareing === false) {
      console.log("the password Incorrect")
      res.status(401).send({ message: "the username or password is Incorrect" })
      return
    }
  } catch (error) {
    console.log("Error frome the Database while checking the password correction: ", error)
    res.status(500).send({ message: "Error frome the Database while checking the password correction" })
    return
  }

  try {
    let token = jwt.sign({ "id": id, "roll": "normalUser" }, process.env.secret, { expiresIn: "2h" })
    console.log({
      "message": "welcome to your Budget Tracker",
      "JWT": token
    })
    res.status(201).send({
      "message": "welcome to your Budget Tracker",
      "JWT": token
    })
    return
  } catch (error) {
    console.log("Error frome the Database while making the JWT: ", error)
    res.status(500).send({ message: "Error frome the Database while adding the user: " })
    return
  }

})


app.use((req, res, next) => {
  res.status(404).send({ message: "the endpoin-t doesn't exist" })
})


const port = process.env.port || 3100

app.listen(port, () => { console.log("Server is running") })
