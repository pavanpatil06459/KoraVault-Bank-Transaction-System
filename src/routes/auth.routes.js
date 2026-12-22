const express = require("express")
const authController = require("../controllers/auth.controller")
const authMiddleware = require("../middleware/auth.middleware")
const profilePhotoUpload = require("../middleware/profile-photo-upload.middleware")

const router = express.Router()

//POST / api/auth/register
router.post("/register", authController.userRegisterController)

// POST /api/auth/login
router.post("/login", authController.userLoginController)

router.get("/profile", authMiddleware.authMiddleware, authController.getProfileController)
router.patch("/profile", authMiddleware.authMiddleware, authController.updateProfileController)
router.post(
    "/profile/photo",
    authMiddleware.authMiddleware,
    profilePhotoUpload.single("photo"),
    authController.uploadProfilePhotoController
)

module.exports = router