const { Router } = require('express');
const authMidlleware = require("../middleware/auth.middleware")
const transactionController = require("../controllers/transaction.controller")


const transactionRoutes = Router();

// - POST /api/transanctions/
//  Create a new transaction
// 


transactionRoutes.post(
    "/",
    authMidlleware.authMiddleware,
    transactionController.createTransaction
)

transactionRoutes.get(
    "/",
    authMidlleware.authMiddleware,
    transactionController.getTransactions
)

transactionRoutes.post(
    "/:transactionId/reverse",
    authMidlleware.authMiddleware,
    transactionController.reverseTransaction
)


module.exports = transactionRoutes;