import "dotenv/config"
import bc from "bcrypt"
import jwt from "jsonwebtoken"
import { con } from "../db.js"
import { logger } from "../utils/logger.js"

export async function signup(req, res) {
  let { nickname, username, email, password } = req.body

  try {
    password = await bc.hash(password, 5)
  } catch (error) {
    logger.error("Password hashing failed during signup", error)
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
      logger.warn(`Signup failed: username '${username}' or email '${email}' already exists`)
      res.status(409).send({ message: "The username or email already exists" })
      return
    }
  } catch (error) {
    logger.error("Database error while checking existing user during signup", error)
    res.status(500).send({ message: "Error from the Database while checking if the user already exists: " })
    return
  }

  try {
    const insertq = `INSERT INTO users_data (username , email , password , nickname) 
        VALUES ($1,$2,$3,$4)
        RETURNING id, role
        `
    let values = [username, email, password, nickname]
    const addingResult = await con.query(insertq, values)
    try {
      const newUser = addingResult.rows[0]
      let token = jwt.sign({ id: newUser.id, role: newUser.role }, process.env.secret, { expiresIn: "2h" })
      logger.info(`New user registered: ID ${newUser.id}, username '${username}', role '${newUser.role}'`)
      res.status(201).send({
        status: "success",
        message: "User registered successfully",
        data: {
          token: token,
          userId: newUser.id,
          role: newUser.role
        },
        meta: null
      })
      return
    } catch (error) {
      logger.error("JWT generation failed during signup", error)
      res.status(500).send({ message: "Error from the Database while adding the user: " })
      return
    }
  } catch (error) {
    logger.error("Database error while adding new user", error)
    res.status(500).send({ message: "Error from the Database while adding the user: " })
    return
  }

}

export async function login(req, res) {
  const { username, password } = req.body

  try {
    const userQuery = `SELECT id, password, role FROM users_data WHERE username = $1`
    const userResult = await con.query(userQuery, [username])

    if (userResult.rowCount <= 0) {
      logger.warn(`Login failed: username '${username}' not found`)
      res.status(401).send({ message: "the username or password is Incorrect" })
      return
    }

    const user = userResult.rows[0]
    const isPasswordValid = await bc.compare(password, user.password)
    if (!isPasswordValid) {
      logger.warn(`Login failed: incorrect password for username '${username}'`)
      res.status(401).send({ message: "the username or password is Incorrect" })
      return
    }

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.secret, { expiresIn: "2h" })
    logger.info(`User logged in: ID ${user.id}, username '${username}', role '${user.role}'`)
    res.status(200).send({
      status: "success",
      message: "Login successful",
      data: {
        token: token,
        userId: user.id,
        role: user.role
      },
      meta: null
    })
    return
  } catch (error) {
    logger.error("Database error during login", error)
    res.status(500).send({ message: "Error from the Database while logging in" })
    return
  }
}