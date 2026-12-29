import mongoose from "mongoose";

const notesSchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      trim: true,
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
    subject: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

notesSchema.index({ classId: 1, createdAt: -1 });

const Notes = mongoose.models.Notes || mongoose.model("Notes", notesSchema);

export default Notes;
