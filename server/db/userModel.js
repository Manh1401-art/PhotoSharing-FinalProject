import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  login_name: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
    trim: true,
  },
  password: { type: String, required: true, select: false },
  first_name: { type: String },
  last_name: { type: String },
  location: { type: String },
  description: { type: String },
  occupation: { type: String },
});

export default mongoose.models.Users || mongoose.model("Users", userSchema);
