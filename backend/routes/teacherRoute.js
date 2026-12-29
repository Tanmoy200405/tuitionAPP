import express from "express";
import { loginteacher,registerStudentEmail,updateStudentEmail,postResult } from "../controllers/teacherController.js";
import protect from "../middleware/authMiddleware.js";
const teacherRouter = express.Router();

teacherRouter.post("/login", loginteacher);
teacherRouter.post("/registerStudentEmail", protect, registerStudentEmail);
teacherRouter.put("/updateStudentEmail", protect, updateStudentEmail);
teacherRouter.post("/result", protect, postResult);
export default teacherRouter;