import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    workspace: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true, optimisticConcurrency: true },
);
export const User = mongoose.model("User", schema);
