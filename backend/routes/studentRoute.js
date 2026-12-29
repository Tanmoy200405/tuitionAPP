import express from "express";
import protect from "../middleware/authMiddleware.js";
import { getResult, getNotes } from "../controllers/studentController.js";

const studentRouter = express.Router();

studentRouter.get("/result", protect, getResult);
studentRouter.get("/notes", protect, getNotes);

export default studentRouter;