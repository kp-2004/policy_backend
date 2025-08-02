const User = require('../models/User');
const bcrypt = require('bcryptjs');
const sendOTP = require('../utils/sendOTP');

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

exports.signup = async (req, res) => {
  try {
    const { name, email, phone, team, password, repassword } = req.body;
    if (password !== repassword) return res.status(400).json({ error: "Passwords do not match" });

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const otp = generateOtp();

    const user = new User({ name, email, phone, team, password: hashedPassword, otp, isVerified: false });
    await user.save();

    await sendOTP(email, otp);
    res.status(200).json({ message: "OTP sent to email", userId: user._id });
  } catch (err) {
    console.error("Signup Error:", err);
    res.status(500).json({ error: "Server error during signup" });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { userId, otp } = req.body;
    const user = await User.findById(userId);
    if (!user || user.otp !== otp) return res.status(400).json({ error: "Invalid OTP" });

    user.isVerified = true;
    user.otp = null;
    await user.save();

    res.status(200).json({ message: "Email verified, signup complete" });
  } catch (err) {
    console.error("OTP Verification Error:", err);
    res.status(500).json({ error: "Server error during OTP verification" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password, insuranceType } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });
    if (!user.isVerified) return res.status(400).json({ error: "User not verified" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Invalid Password" });

    res.status(200).json({ message: "Login successful", insuranceType });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ error: "Server error during login" });
  }
};
