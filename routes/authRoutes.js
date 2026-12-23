const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");

const {
    register,
    login,
    refresh,
    logout,
    getProfile,
    updateProfile
} = require("../controllers/authController");

// Register
router.post("/register", register);

// Login
router.post("/login", login);

// Refresh Token
router.post("/refresh", refresh);

// Logout
router.post("/logout", logout);

// Get Profile
router.get("/profile", verifyToken, getProfile);

// Update Profile
router.put("/profile", verifyToken, updateProfile);

module.exports = router;