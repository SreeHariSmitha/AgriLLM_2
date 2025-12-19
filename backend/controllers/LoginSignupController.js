const User = require("../models/User");
const { validationResult } = require("express-validator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

require("dotenv").config();
const jwtSecret = process.env.JWT_SECRET;

// ============================
//        SIGNUP
// ============================
const createUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ errors: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await User.create({
      email,
      password: hashedPassword,
    });

    // Create token payload
    const data = {
      user: {
        id: newUser.id,
        email: newUser.email,
      },
    };

    // Generate token
    const authToken = jwt.sign(data, jwtSecret, {
      expiresIn: process.env.JWT_EXPIRES_IN || "30d",
    });

    // SEND SAME RESPONSE FORMAT AS LOGIN
    res.json({
      success: true,
      authToken,
      email: newUser.email,
    });
  } catch (error) {
    console.error("Failed to create User", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

// ============================
//         LOGIN
// ============================
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    let userData = await User.findOne({ email });
    if (!userData) {
      return res.status(400).json({ errors: "Incorrect email address" });
    }

    const isMatch = await bcrypt.compare(password, userData.password);
    if (!isMatch) {
      return res.status(400).json({ errors: "Incorrect password" });
    }

    const data = {
      user: {
        id: userData.id,
        email: userData.email,
      },
    };

    const authToken = jwt.sign(data, jwtSecret, {
      expiresIn: process.env.JWT_EXPIRES_IN || "30d",
    });

    res.json({
      success: true,
      authToken,
      email: userData.email,
    });
  } catch (error) {
    console.error("Failed to login", error);
    res.status(500).json({ success: false, error: "Internal Server Error" });
  }
};

module.exports = { createUser, loginUser };
