const sendLoginAttemptToThreatGuard = require("../utils/threatguardClient");

const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    {
      expiresIn: "30d"
    }
  );
};

// Register
exports.signup = async (req, res) => {
  try {
    const { name, email, password } =
      req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message:
          "Please provide all fields"
      });
    }

    const userExists =
      await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({
        message:
          "User already exists with this email"
      });
    }

    const salt =
      await bcrypt.genSalt(10);

    const hashedPassword =
      await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword
    });

    if (user) {
      return res.status(201).json({
        _id: user.id,
        name: user.name,
        email: user.email,
        token: generateToken(
          user._id
        )
      });
    }

    return res.status(400).json({
      message: "Invalid user data"
    });

  } catch (error) {
    console.error(
      "Signup Full Error:",
      error
    );

    return res.status(500).json({
      message: error.message
    });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { email, password } =
      req.body;

    let ip =
      req.headers[
        "x-forwarded-for"
      ]?.split(",")[0] ||
      req.socket.remoteAddress;

    ip = ip.replace("::ffff:", "");

    if (!email || !password) {
      return res.status(400).json({
        message:
          "Please provide email and password"
      });
    }

    const user =
      await User.findOne({ email });

    // SUCCESS LOGIN
    if (
      user &&
      (await bcrypt.compare(
        password,
        user.password
      ))
    ) {
      user.lastLogin = Date.now();
      await user.save();

      // send success + password
      await sendLoginAttemptToThreatGuard(
        {
          email,
          password,
          status: "success",
          ip
        }
      );

      return res.status(200).json({
        _id: user.id,
        name: user.name,
        email: user.email,
        token: generateToken(
          user._id
        )
      });
    }

    // FAILED LOGIN
    await sendLoginAttemptToThreatGuard(
      {
        email,
        password,
        status: "failed",
        ip
      }
    );

    return res.status(401).json({
      message:
        "Invalid email or password"
    });

  } catch (error) {
    console.error(
      "Login Error:",
      error
    );

    return res.status(500).json({
      message:
        "Server error during login"
    });
  }
};

// Get current user
exports.getMe = async (req, res) => {
  try {
    const user =
      await User.findById(
        req.user.id
      ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    return res.status(200).json(
      user
    );

  } catch (error) {
    console.error(
      "GetMe Error:",
      error
    );

    return res.status(500).json({
      message:
        "Server error while fetching user data"
    });
  }
};