import jwt from "jsonwebtoken";
import crypto from "crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import User from "../models/userModel.js";
import TestResult from "../models/testResultModel.js";
import Notes from "../models/notesModel.js";
import { s3Client } from "../config/s3config.js";
import { json } from "stream/consumers";

const loginteacher = async (req, res) => {
    const { email, password } = req.body;
    try{
        if(email === process.env.teacheremail && password === process.env.teacherpassword){
            const token = jwt.sign({
                email: email,
            }, process.env.JWT_SECRET, { expiresIn: "60d" });
            res.json({ message: "Login successful", 
                token });
        }

    }catch(error){
        res.status(500).json({ message: "Login failed", error: error.message });
    }
};

const registerStudentEmail = async (req, res) => {
    const studentEmail = req.body.studentEmail || req.body.email;
    const studentName = req.body.studentName;
    const studentClass = req.body.studentClass;
    const studentSubjects = req.body.studentSubjects;

    if (!studentEmail) {
        return res.status(400).json({ message: "Please provide studentEmail" });
    }

    const email = String(studentEmail).trim().toLowerCase();

    if (!email) {
        return res.status(400).json({ message: "Please provide studentEmail" });
    }

    try {
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: "A user with this email already exists",
                email,
            });
        }

        const newStudentEmail = new User({
            email,
            role: "student",
            status: "active",
            name:studentName,
            class: studentClass,
            subjects: Array.isArray(studentSubjects)
                ? studentSubjects
                : typeof studentSubjects === "string"
                    ? studentSubjects.split(",").map((subject) => subject.trim()).filter(Boolean)
                    : [],
        });
        await newStudentEmail.save();

        return res.status(201).json({
            message: "Student email registered successfully",
            studentEmail: newStudentEmail,
        });
    } catch (error) {
        return res.status(500).json({ message: "Registration failed", error: error.message });
    }
};


const updateStudentEmail =  async(req,res)=>{
    const email = String(req.body.email || "").trim().toLowerCase();
    const newEmail = String(req.body.newEmail || "").trim().toLowerCase();
    const studentName = req.body.studentName;
    const studentClass = req.body.studentClass;
    const studentSubjects = req.body.studentSubjects;
    const status = req.body.status;

    if (!email) {
        return res.status(400).json({ message: "Please provide email" });
    }

    try {
       const existingStudent = await User.findOne({
        email,
        role: "student",
       });

        if (!existingStudent) {
            return res.status(404).json({
                message: "No student found with this email",
                email,
            });
        }

        if (newEmail && newEmail !== email) {
            const duplicateEmail = await User.findOne({
                email: newEmail,
                _id: { $ne: existingStudent._id },
            });

            if (duplicateEmail) {
                return res.status(409).json({
                    message: "The new email is already registered",
                    email: newEmail,
                });
            }
        }

        if (newEmail) existingStudent.email = newEmail;
        if (studentName) existingStudent.name = studentName;
        if (studentClass) existingStudent.class = studentClass;
        if (studentSubjects !== undefined) {
            existingStudent.subjects = Array.isArray(studentSubjects)
                ? studentSubjects
                : String(studentSubjects).split(",").map((subject) => subject.trim()).filter(Boolean);
        }
        if (status) existingStudent.status = status;

        

        const updatedStudent = await User.findByIdAndUpdate(
            existingStudent._id,
            existingStudent,
            { returnDocument: "after", runValidators: true }
        );

        
        return res.status(200).json({
            message: "Student updated successfully",
            student: updatedStudent,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Student update failed",
            error: error.message,
        });
    }
}

const postResult = async (req, res) => {
    const {
        studentEmail,
        resultData,
        totalMarks,
        testTitle,
        status,
    } = req.body;
    const resultPdf = req.file?.buffer;

    if (!studentEmail) {
        return res.status(400).json({ message: "Please provide studentEmail" });
    }

    if (resultData === undefined) {
        return res.status(400).json({ message: "Please provide resultData" });
    }

    if (totalMarks === undefined) {
        return res.status(400).json({ message: "Please provide totalMarks" });
    }

    if (!testTitle) {
        return res.status(400).json({ message: "Please provide testTitle" });
    }

    if (!resultPdf) {
        return res.status(400).json({ message: "Please upload a PDF result" });
    }

    const email = String(studentEmail).trim().toLowerCase();
    const score = Number(resultData);
    const marks = Number(totalMarks);
    

    if (!Number.isFinite(score) || score < 0) {
        return res.status(400).json({ message: "resultData must be a valid score" });
    }

    if (!Number.isFinite(marks) || marks < 1) {
        return res.status(400).json({ message: "totalMarks must be at least 1" });
    }

    if (score > marks) {
        return res.status(400).json({ message: "resultData cannot exceed totalMarks" });
    }

    try {
        const student = await User.findOne({
            email,
            role: "student",
        });

        if (!student) {
        return res.status(404).json({ message: "No student found with this email" });
        }

        const pdfKey = `results/${crypto.randomUUID()}.pdf`;
        await s3Client.send(
            new PutObjectCommand({
                Bucket: process.env.AWS_S3_BUCKET,
                Key: pdfKey,
                Body: resultPdf,
                ContentType: "application/pdf",
            })
        );

        

        const result = await TestResult.create({
            student: student._id,
            testTitle: String(testTitle).trim(),
            score,
            totalMarks: marks,
            status: status,
            pdfKey,
            pdfFileName: req.file.originalname,
        });

        return res.status(201).json({
            message: `Result posted successfully for student ${student.name || email}`,
            result,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to post result",
            error: error.message,
        });
    }
}

const postNotes = async(req,res) =>{
    const classId = req.body.classId || req.body.classID;
    const title = req.body.title;
    const subject = req.body.subject;
    const content = req.body.content;
    const pdf = req.file?.buffer;

    if(!classId) return res.status(400).json({ message: "Class ID is required" });
    if(!title) return res.status(400).json({ message: "Title is required" });
    if(!subject) return res.status(400).json({ message: "Subject is required" });
    if(!pdf) return res.status(400).json({ message: "Upload the PDF notes" });

    try {
        const pdfKey = `notes/${crypto.randomUUID()}.pdf`;
        await s3Client.send(
            new PutObjectCommand({
                Bucket: process.env.AWS_S3_BUCKET,
                Key: pdfKey,
                Body: pdf,
                ContentType: "application/pdf",
            })
        );

        const subjectNotes = await Notes.create({
            classId,
            title,
            content,
            subject,
            pdfKey,
            pdfFileName: req.file.originalname,
        });

        return res.status(201).json({
            message: "Notes posted successfully",
            notes: subjectNotes,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to post notes",
            error: error.message,
        });
    }

}
const createclassController = async(req,res)=>{
    const createClass = req.body.class;
    if(!createClass) return json.message("Class is required");

    const createNewClass = User.create({class:createClass});

    return json.status(200).message(`class created successfully ${createNewClass}`);

}
const createSubjectController = async(req,res)=>{
    const subj = req.body.subject;
    if(!subj) return json.message("Subject field is empty");

    const newSubj = Notes.create({
        subject:subj
    })
}


export { loginteacher, registerStudentEmail, updateStudentEmail, postResult, postNotes, createclassController,createSubjectController };