import { Router } from "express";
import { checkUserBody } from "../middlewares/auth_middleware";
import { signup, login } from "../controlers/auth_controler";

const router = Router()

router.get("/signup", (req, res, next) => {
  try {
    checkUserBody(req.body, ["nickname", "username", "email", "password"])
    next()
  } catch (error) {
    res.status(400).send({ message: error.message })
  }
}, signup)


router.post("/login", (req, res, next) => {
  try {
    checkUserBody(req.body, ["username", "password"])
    next()
  } catch (error) {
    res.status(400).send({ message: error.message })
  }
}, login)


export default router 