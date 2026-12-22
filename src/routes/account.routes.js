const express = require("express")
const authMiddleware = require("../middleware/auth.middleware")
const accountController = require("../controllers/account.controller")



const router = express.Router()


// - POST /api/accounts/
// create a new account
// protect routes

router.post("/", authMiddleware.authMiddleware, accountController.createAccountController)
router.get("/", authMiddleware.authMiddleware, accountController.getAccountsController)
router.get("/:accountId/balance", authMiddleware.authMiddleware, accountController.getAccountBalanceController)
router.post("/:accountId/deactivate", authMiddleware.authMiddleware, accountController.deactivateAccountController)
router.delete("/:accountId", authMiddleware.authMiddleware, accountController.deleteAccountController)
router.post("/:accountId/deposit", authMiddleware.authMiddleware, accountController.depositToAccountController)




module.exports = router