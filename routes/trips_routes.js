import { Router } from "express";
import { allTrips, tripById } from "../controlers/trips_controlers.js";

const tripsRouter = Router()

tripsRouter.get("/", allTrips)
tripsRouter.get("/:id", tripById)

export default tripsRouter