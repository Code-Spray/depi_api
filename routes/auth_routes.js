import { Router } from "express";
import { checkUserBody } from "../middlewares/auth_middleware.js";
import { signup, login } from "../controlers/auth_controler.js";

const authRouter = Router()

authRouter.post("/signup", (req, res, next) => {
  try {
    checkUserBody(req.body, ["nickname", "username", "email", "password"])
    next()
  } catch (error) {
    res.status(400).send({ message: error.message })
  }
}, signup)


authRouter.post("/login", (req, res, next) => {
  try {
    checkUserBody(req.body, ["username", "password"])
    next()
  } catch (error) {
    res.status(400).send({ message: error.message })
  }
}, login)


export default authRouter 