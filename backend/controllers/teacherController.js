import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import TestResult from "../models/testResultModel.js";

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

        

        const result = await TestResult.create({
            student: student._id,
            testTitle: String(testTitle).trim(),
            score,
            totalMarks: marks,
            status: status,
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


export { loginteacher, registerStudentEmail, updateStudentEmail, postResult };