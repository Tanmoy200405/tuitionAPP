import express from "express";
import { loginteacher,registerStudentEmail,updateStudentEmail,postResult,postNotes,createclassController, createSubjectController } from "../controllers/teacherController.js";
import protect from "../middleware/authMiddleware.js";
import uploadPdf from "../config/multer.js";
const teacherRouter = express.Router();

teacherRouter.post("/login", loginteacher);
teacherRouter.post("/registerStudentEmail", protect, registerStudentEmail);
teacherRouter.put("/updateStudentEmail", protect, updateStudentEmail);
teacherRouter.post("/result", protect, uploadPdf.single("pdf"), postResult);
teacherRouter.post("/notes",protect,uploadPdf.single("pdf"),postNotes);


teacherRouter.post("create-class",protect,createclassController);
teacherRouter.post("create-subject",protect,createSubjectController);

export default teacherRouter;