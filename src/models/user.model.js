
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please enter a valid email address",
      ],
      set: (value) => value?.trim(),
      unique: true,
    },

    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    mobileNumber: {
      type: String,
      required: [true, "Mobile number is required"],
      trim: true,
      match: [
        /^\+[1-9]\d{7,14}$/,
        "Mobile number must include country code, for example +919876543210",
      ],
      unique: true,
    },

    mobileVerified: {
      type: Boolean,
      default: false,
    },

    passwordResetOtpHash: {
      type: String,
      select: false,
      default: null,
    },

    passwordResetOtpExpires: {
      type: Date,
      select: false,
      default: null,
    },

    dateOfBirth: {
      type: Date,
      default: null,
    },

    profilePhoto: {
      type: String,
      default: "",
      trim: true,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    emailVerificationTokenHash: {
      type: String,
      select: false,
      default: null,
    },

    emailVerificationExpires: {
      type: Date,
      select: false,
      default: null,
    },

    passwordResetTokenHash: {
      type: String,
      select: false,
      default: null,
    },

    passwordResetExpires: {
      type: Date,
      select: false,
      default: null,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    systemUser:{
      type: Boolean,
      default: false,
      imuutable: true,
      select: false
    }
  },
  {
    timestamps: true,
  }
);

// Password hashing
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 10);
});

// Password comparison
userSchema.methods.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

// Create Model
const userModel = mongoose.model("User", userSchema);

// Export Model
module.exports = userModel;
