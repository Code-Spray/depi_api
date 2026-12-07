import { Router } from "express";
import { auth } from "../middlewares/auth_middleware.js";
import { getUserData } from "../controlers/user_controler.js";
const userRouter = Router()

userRouter.get("/:id", (req, res, next) => {
  try {
    const user = auth(req.headers)
    req.user = user
    next()
  } catch (error) {
    console.log(error.message)
    res.status(403).send({
      message: error.message
    })
  }
},getUserData)


export default userRouter