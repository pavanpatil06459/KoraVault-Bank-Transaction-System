const express = require("express")
const authController = require("../controllers/auth.controller")
const authMiddleware = require("../middleware/auth.middleware")
const profilePhotoUpload = require("../middleware/profile-photo-upload.middleware")
const { rateLimit } = require("express-rate-limit")

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false
})

const router = express.Router()

//POST / api/auth/register
router.post("/register", authLimiter, authController.userRegisterController)

// POST /api/auth/login
router.post("/login", authLimiter, authController.userLoginController)
router.post("/refresh", authController.refreshController)
router.post("/logout", authController.logoutController)
router.post("/forgot-password", authLimiter, authController.forgotPasswordController)
router.post("/forgot-password/mobile", authLimiter, authController.requestMobileOtpController)
router.post("/forgot-password/mobile/verify", authLimiter, authController.verifyMobileOtpController)
router.post("/resend-verification", authLimiter, authController.resendVerificationController)
router.post("/reset-password/:token", authLimiter, authController.resetPasswordController)
router.get("/verify-email/:token", authController.verifyEmailController)

router.get("/profile", authMiddleware.authMiddleware, authController.getProfileController)
router.patch("/profile", authMiddleware.authMiddleware, authController.updateProfileController)
router.post(
    "/profile/photo",
    authMiddleware.authMiddleware,
    profilePhotoUpload.single("photo"),
    authController.uploadProfilePhotoController
)

module.exports = router