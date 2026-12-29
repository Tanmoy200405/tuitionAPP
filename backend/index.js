import "dotenv/config";
import express from "express";
import dbConnect from "./config/dbConnect.js";
import userRouter from "./routes/userRoute.js";
import teacherRouter from "./routes/teacherRoute.js";
import studentRouter from "./routes/studentRoute.js";

const app = express();

app.use(express.json());
dbConnect();

app.get("/", (req, res) => {
  res.send("Hello, World!");
});

app.use("/api/v1/user", userRouter);
app.use("/teacher", teacherRouter);
app.use("/api/v1/student", studentRouter);

export default app;

