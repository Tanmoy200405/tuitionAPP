
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import User from "../models/userModel.js";
import TestResult from "../models/testResultModel.js";
import Notes from "../models/notesModel.js";
import { s3Client } from "../config/s3config.js";

const getResult = async (req, res) => {
    try {
        const student = await User.findOne({
            _id: req.user.id,
            role: "student",
        });

        if (!student) {
            return res.status(403).json({ message: "Student access required" });
        }

        const results = await TestResult.find({ student: student._id })
            .sort({ createdAt: -1 });

        const files = await Promise.all(
            results.map(async (result) => {
                let pdfUrl = null;

                if (result.pdfKey) {
                    pdfUrl = await getSignedUrl(
                        s3Client,
                        new GetObjectCommand({
                            Bucket: process.env.AWS_S3_BUCKET,
                            Key: result.pdfKey,
                        }),
                        { expiresIn: 300 }
                    );
                }

                return {
                    ...result.toObject(),
                    pdfUrl,
                };
            })
        );

        return res.status(200).json({ results: files });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch results",
            error: error.message,
        });
    }
};

const getNotes = async (req, res) => {
    try {
        const student = await User.findOne({
            _id: req.user.id,
            role: "student",
            status: "active",
        });

        if (!student) {
            return res.status(403).json({ message: "Active student access required" });
        }

        if (!student.class) {
            return res.status(200).json({ notes: [] });
        }

        const requestedClassId = req.query.classId;
        const requestedSubject = req.query.subject?.trim();

        if (requestedClassId && String(requestedClassId) !== String(student.class)) {
            return res.status(403).json({
                message: "You do not belong to this class",
            });
        }

        const allowedSubjects = (student.subjects || [])
            .map((subject) => String(subject).trim())
            .filter(Boolean);

        if (requestedSubject && !allowedSubjects.includes(requestedSubject)) {
            return res.status(403).json({
                message: "You are not enrolled in this subject",
            });
        }

        const noteFilter = {};

        if (requestedSubject) {
            noteFilter.subject = requestedSubject;
        } else if (allowedSubjects.length > 0) {
            noteFilter.subject = { $in: allowedSubjects };
        } else {
            return res.status(200).json({ notes: [] });
        }

        const matchingNotes = await Notes.find(noteFilter).sort({ createdAt: -1 });
        const classNotes = matchingNotes.filter(
            (note) => String(note.classId) === String(requestedClassId || student.class)
        );

        const files = await Promise.all(
            classNotes.map(async (note) => {
                const pdfUrl = await getSignedUrl(
                    s3Client,
                    new GetObjectCommand({
                        Bucket: process.env.AWS_S3_BUCKET,
                        Key: note.pdfKey,
                    }),
                    { expiresIn: 300 }
                );

                return {
                    ...note.toObject(),
                    pdfUrl,
                };
            })
        );

        return res.status(200).json({ notes: files });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch notes",
            error: error.message,
        });
    }
};

export { getResult, getNotes };