import mongoose from "mongoose";

const testResultSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    testTitle: {
      type: String,
      required: true,
      trim: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    totalMarks: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ["passed", "failed", "pending"],
      default: "pending",
    },
    pdfKey: {
      type: String,
      required: true,
      trim: true,
    },
    pdfFileName: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

testResultSchema.index({ student: 1, teacher: 1, testTitle: 1 });

const TestResult =
  mongoose.models.TestResult ||
  mongoose.model("TestResult", testResultSchema);

export default TestResult;
