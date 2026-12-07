import { Router } from "express";
import { requireAuth } from "../middlewares/auth_middleware.js";
import { getUserData } from "../controlers/user_controler.js";
const userRouter = Router()

userRouter.get("/:id", requireAuth, getUserData)


export default userRouter