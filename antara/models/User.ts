import mongoose, { Schema, models } from "mongoose";

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Email is invalid",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },
    trackingGoals: {
      type: [String],
      default: [],
    },
    onboardingExtras: {
      type: Schema.Types.Mixed,
      default: {},
    }
  },
  { timestamps: true }
);

const User = models.User || mongoose.model("User", userSchema);

export default User;
