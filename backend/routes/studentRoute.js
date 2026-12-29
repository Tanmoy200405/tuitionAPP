import express from "express";
import protect from "../middleware/authMiddleware";


const studentRouter = express.Router();

studentRouter.get("/result/:id",protect,getResult);
studentRouter.get("/notes",protect,getNotes);



export default studentRouter;