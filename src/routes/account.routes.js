const express = require("express")
const authMiddleware = require("../middleware/auth.middleware")



const router = express.Router()


// - POST /api/accounts/
// create a new account
// protect routes

router.post("/", authMiddleware, async (req, res) => {
    
})




module.exports = router