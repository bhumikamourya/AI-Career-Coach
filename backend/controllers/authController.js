
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Role = require("../models/Role");
const crypto = require("crypto");
const axios = require("axios");

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

// Generate a 6-digit OTP
const generateOTP = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

// Store only the hash of the OTP
const hashOTP = (otp) => {
  return crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");
};


// Send OTP through Brevo
const sendVerificationEmail = async (email, otp, name) => {
  if (
    !process.env.BREVO_API_KEY ||
    !process.env.BREVO_SENDER_EMAIL
  ) {
    throw new Error("Brevo email service is not configured");
  }

  const response = await axios.post(
    "https://api.brevo.com/v3/smtp/email",
    {
      sender: {
        name: process.env.BREVO_SENDER_NAME || "Arynexa",
        email: process.env.BREVO_SENDER_EMAIL
      },
      to: [
        {
          email,
          name
        }
      ],
      subject: "Verify your Arynexa account",
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 550px; margin: auto; padding: 25px; color: #334155;">
          <h2 style="color: #6366f1;">Welcome to Arclane!</h2>

          <p>Hello ${name},</p>

          <p>Use the following OTP to verify your email address.</p>

          <div style="background: #eef2ff; padding: 20px; text-align: center; border-radius: 10px;">
            <h1 style="letter-spacing: 10px; color: #4f46e5;">
              ${otp}
            </h1>
          </div>

          <p>This OTP expires in 10 minutes.</p>

          <p>If you did not create this account, you can ignore this email.</p>

          <p>Regards,<br/>Arynexa Team</p>
        </div>
      `
    },
    {
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      timeout: 15000
    }
  );

  return response.data;
};


// Create JWT after successful verification/login
const createToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// REGISTER
exports.register = async (req, res) => {
  let createdUser = null;

  try {
    const {
      name,
      email,
      password,
      targetRole,
      skills
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Invalid email format"
      });
    }

    if (!targetRole) {
      return res.status(400).json({
        message: "Target role is required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const userExists = await User.findOne({
      email: normalizedEmail
    });

    if (userExists) {
      if (userExists.isEmailVerified === false) {
        return res.status(400).json({
          message: "Account already exists but email is not verified. Please resend OTP."
        });
      }

      return res.status(400).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let cleanedSkills = [];

    if (skills && Array.isArray(skills)) {
      cleanedSkills = skills
        .filter((s) => s.name && s.name.trim() !== "")
        .map((s) => ({
          name: s.name.trim(),
          level: s.level || "Beginner"
        }));
    }

    const roleData = await Role.findOne({
      name: targetRole
    });

    if (!roleData) {
      return res.status(400).json({
        message: "Invalid role selected"
      });
    }

    const otp = generateOTP();

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      targetRole,
      skills: cleanedSkills,
      roleSkills: roleData.skills,

      isEmailVerified: false,
      emailVerificationOTPHash: hashOTP(otp),
      emailVerificationOTPExpiry: new Date(
        Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
      ),
      emailVerificationAttempts: 0,
      emailVerificationLastSentAt: new Date()
    });

    createdUser = user;

    // Send OTP email
    await sendVerificationEmail(
      normalizedEmail,
      otp,
      user.name
    );

    return res.status(201).json({
      message: "Registration successful. Please check your email for the verification OTP.",
      email: user.email
    });

  } catch (err) {
    console.error(
      "REGISTER ERROR:",
      err.response?.data || err.message
    );

    // If email delivery fails, remove the newly created pending account.
    if (createdUser) {
      await User.findByIdAndDelete(createdUser._id);
    }

    return res.status(500).json({
      message: "Registration failed or verification email could not be sent. Please try again."
    });
  }
};

// VERIFY EMAIL
exports.verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        message: "Email and OTP are required"
      });
    }

    if (!/^\d{6}$/.test(String(otp))) {
      return res.status(400).json({
        message: "Please enter a valid 6-digit OTP"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user) {
      return res.status(404).json({
        message: "Account not found. Please register first."
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        message: "Email is already verified. Please login."
      });
    }

    if (!user.emailVerificationOTPHash ||
        !user.emailVerificationOTPExpiry) {
      return res.status(400).json({
        message: "OTP not found. Please request a new OTP."
      });
    }

    if (user.emailVerificationOTPExpiry.getTime() < Date.now()) {
      user.emailVerificationOTPHash = null;
      user.emailVerificationOTPExpiry = null;
      user.emailVerificationAttempts = 0;

      await user.save();

      return res.status(400).json({
        message: "OTP has expired. Please request a new OTP."
      });
    }

    if (user.emailVerificationAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({
        message: "Maximum OTP attempts reached. Please request a new OTP."
      });
    }

    const submittedHash = hashOTP(String(otp));

    const submittedBuffer = Buffer.from(submittedHash, "hex");
    const storedBuffer = Buffer.from(
      user.emailVerificationOTPHash,
      "hex"
    );

    const isMatch =
      submittedBuffer.length === storedBuffer.length &&
      crypto.timingSafeEqual(submittedBuffer, storedBuffer);

    if (!isMatch) {
      user.emailVerificationAttempts += 1;
      await user.save();

      const remainingAttempts =
        MAX_OTP_ATTEMPTS - user.emailVerificationAttempts;

      return res.status(400).json({
        message: remainingAttempts > 0
          ? `Incorrect OTP. ${remainingAttempts} attempts remaining.`
          : "Maximum OTP attempts reached. Please request a new OTP."
      });
    }

    // Mark email as verified
    user.isEmailVerified = true;
    user.emailVerificationOTPHash = null;
    user.emailVerificationOTPExpiry = null;
    user.emailVerificationAttempts = 0;
    user.emailVerificationLastSentAt = null;

    await user.save();

    // Only now create JWT
    const token = createToken(user._id);

    return res.status(200).json({
      message: "Email verified successfully",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        targetRole: user.targetRole,
        skills: user.skills
      }
    });

  } catch (err) {
    console.error("VERIFY EMAIL ERROR:", err.message);

    return res.status(500).json({
      message: "Email verification failed"
    });
  }
};

// RESEND OTP
exports.resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user) {
      return res.status(404).json({
        message: "Account not found. Please register first."
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        message: "Email is already verified. Please login."
      });
    }

    if (user.emailVerificationLastSentAt) {
      const elapsedSeconds =
        (Date.now() - user.emailVerificationLastSentAt.getTime()) / 1000;

      if (elapsedSeconds < OTP_RESEND_COOLDOWN_SECONDS) {
        const remainingSeconds = Math.ceil(
          OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds
        );

        return res.status(429).json({
          message: `Please wait ${remainingSeconds} seconds before requesting another OTP.`
        });
      }
    }

    const otp = generateOTP();

    user.emailVerificationOTPHash = hashOTP(otp);

    user.emailVerificationOTPExpiry = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );

    user.emailVerificationAttempts = 0;
    user.emailVerificationLastSentAt = new Date();

    await user.save();

    await sendVerificationEmail(
      user.email,
      otp,
      user.name
    );

    return res.status(200).json({
      message: "A new OTP has been sent to your email."
    });

  } catch (err) {
    console.error(
      "RESEND OTP ERROR:",
      err.response?.data || err.message
    );

    return res.status(500).json({
      message: "Unable to send OTP. Please try again later."
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid credentials"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid credentials"
      });
    }

    if (user.isEmailVerified === false) {
      return res.status(403).json({
        message: "Please verify your email before logging in."
      });
    }

    const token = createToken(user._id);

    return res.json({
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        targetRole: user.targetRole,
        skills: user.skills
      }
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err.message);

    return res.status(500).json({
      message: "Login failed"
    });
  }
};
