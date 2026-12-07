import { Router } from "express";
import { requireAuth } from "../middlewares/auth_middleware.js";
import { addReview ,getTripReviews} from "../controlers/reviews_controler.js";


const reviewsRouter = Router()

reviewsRouter.post("/", requireAuth, addReview)
reviewsRouter.get("/:tripId", getTripReviews)

export default reviewsRouter