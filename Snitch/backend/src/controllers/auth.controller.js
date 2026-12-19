import usermodel from "../models/user.model.js";
import jwt from "jsonwebtoken";
import redis from "../config/cache.js";
import { config } from "../config/config.js";

const isProduction = config.NODE_ENV === "production";
const authCookieOptions = {
  httpOnly: true,
  sameSite: isProduction ? "none" : "lax",
  secure: isProduction,
  path: "/",
};

async function tokenResponse(user, res, message) {
  const token = jwt.sign({ id: user._id }, config.JWT_SECRET, {
    expiresIn: "3d",
  });

  res.cookie("token", token, {
    ...authCookieOptions,
    maxAge: 3 * 24 * 60 * 60 * 1000,
  });

  res.status(201).json({
    message,
    success: true,
    user: {
      id: user._id,
      fullname: user.fullname,
      email: user.email,
      contact: user.contact,
      role: user.role,
    },
  });
}

export const register = async (req, res) => {
  try {
    const fullname = req.body.fullname.trim();
    const email = req.body.email.toLowerCase();
    const { password, contact, isSeller } = req.body;

    const existingEmail = await usermodel.exists({ email });
    if (existingEmail) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    const existingContact = await usermodel.exists({ contact });
    if (existingContact) {
      return res.status(400).json({ message: "An account with this contact number already exists" });
    }

    const newUser = await usermodel.create({
      fullname,
      email,
      password,
      contact,
      role: isSeller ? "seller" : "buyer",
    });

    await tokenResponse(newUser, res, "User registered successfully");
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ message: "An account with these details already exists" });
    }
    console.error("register failed:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const Login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await usermodel.findOne({ email });
    // Google-only accounts have no password, so they cannot sign in this way.
    if (!user || !user.password) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    await tokenResponse(user, res, "User login successfully");
  } catch (error) {
    console.error("Login failed:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const googleCallBack = async (req, res) => {
  try {
    const { id, displayName, emails } = req.user;
    const primaryEmail = emails?.[0];
    if (!primaryEmail?.value || primaryEmail.verified === false) {
      return res.redirect(`${config.FRONTEND_URL}/login?error=google`);
    }
    const email = primaryEmail.value.toLowerCase();

    let user = await usermodel.findOne({ email });

    if (!user) {
      user = await usermodel.create({
        fullname: displayName || email.split("@")[0],
        email,
        googleId: id,
      });
    }

    const token = jwt.sign({ id: user._id }, config.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.cookie("token", token, {
      ...authCookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.redirect(config.FRONTEND_URL);
  } catch (error) {
    console.error("googleCallBack failed:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const logout = async (req, res) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(400).json({ message: "No token provided" });
  }

  if (redis) {
    await redis.set(`bl:${token}`, "1", "EX", 60 * 60 * 24 * 3);
  }

  res.clearCookie("token", authCookieOptions);

  return res.status(200).json({ message: "User logged out successfully" });
};

export const getme = async (req, res) => {
  try {
    const user = req.user;

    return res.status(200).json({
      message: "User retrieved successfully",
      success: true,
      user: {
        id: user._id,
        fullname: user.fullname,
        email: user.email,
        contact: user.contact,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: "Internal Server error" });
  }
};
