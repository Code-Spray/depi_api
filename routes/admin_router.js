import { Router } from "express";
import { addTrip, getAllTrips, updateTrip, updateTripVisibility, deleteTrip } from "../controlers/admin/admin_trips_controler.js";
import { getAllHotels, addHotel, updateHotel, deleteHotel } from "../controlers/admin/admin_hotels_controler.js";
import { requireAuth, requireAdmin } from "../middlewares/auth_middleware.js";
import { getAllReviews, updateReviewVisibility, deleteReview } from "../controlers/admin/admin_reviwes_controler.js";
const adminRouter = Router()

//trips
adminRouter.get("/trips", requireAuth, requireAdmin, getAllTrips)
adminRouter.post("/trips", requireAuth, requireAdmin, addTrip)
adminRouter.put("/trips/:id", requireAuth, requireAdmin, updateTrip)
adminRouter.patch("/trips/:id/visibility", requireAuth, requireAdmin, updateTripVisibility)
adminRouter.delete("/trips/:id", requireAuth, requireAdmin, deleteTrip)

//hotels
adminRouter.get("/hotels", requireAuth, requireAdmin, getAllHotels)
adminRouter.post("/hotels", requireAuth, requireAdmin, addHotel)
adminRouter.put("/hotels/:id", requireAuth, requireAdmin, updateHotel)
adminRouter.delete("/hotels/:id", requireAuth, requireAdmin, deleteHotel)


//reviews
adminRouter.get("/reviews", requireAuth, requireAdmin, getAllReviews)
adminRouter.patch("/reviews/:id/visibility", requireAuth, requireAdmin, updateReviewVisibility)
adminRouter.delete("/reviews/:id", requireAuth, requireAdmin, deleteReview)


export default adminRouter

