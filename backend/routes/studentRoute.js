import express from "express";


const studentRouter = express.Router();

studentRouter.get("/result",getResult);
studentRouter.get("/notes",getNotes);