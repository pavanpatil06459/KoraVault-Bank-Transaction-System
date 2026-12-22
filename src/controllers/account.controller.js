const mongoose = require("mongoose")
const accountModel = require("../models/account.model")
const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")
const emailService = require("../services/email.service")


async function getAccountBalance(accountId) {
    const result = await ledgerModel.aggregate([
        {
            $match: {
                account: new mongoose.Types.ObjectId(accountId)
            }
        },
        {
            $group: {
                _id: null,
                balance: {
                    $sum: {
                        $cond: [
                            { $eq: ["$type", "CREDIT"] },
                            "$ammount",
                            { $multiply: ["$ammount", -1] }
                        ]
                    }
                }
            }
        }
    ])

    return result[0]?.balance || 0
}

async function createAccountController(req, res) {
    const account = await accountModel.create({
        user: req.user._id
    })

    await emailService.sendAccountCreatedEmail(
        req.user.email,
        req.user.name,
        account
    )

    return res.status(201).json({
        account
    })
}

async function getAccountsController(req, res) {
    const accounts = await accountModel.find(
        { user: req.user._id }
    ).sort({ createdAt: -1 }).lean()

    const accountsWithBalances = await Promise.all(
        accounts.map(async (account) => ({
            ...account,
            balance: await getAccountBalance(account._id)
        }))
    )

    return res.status(200).json({
        accounts: accountsWithBalances
    })
}

async function getAccountBalanceController(req, res) {
    const account = await accountModel.findOne({
        _id: req.params.accountId,
        user: req.user._id
    }).lean()

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        })
    }

    return res.status(200).json({
        accountId: account._id,
        currency: account.currency,
        balance: await getAccountBalance(account._id)
    })
}

async function deactivateAccountController(req, res) {
    if (!mongoose.isValidObjectId(req.params.accountId)) {
        return res.status(400).json({
            message: "Invalid account ID"
        })
    }

    const account = await accountModel.findOne({
        _id: req.params.accountId,
        user: req.user._id
    })

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        })
    }

    if (account.status === "FROZEN") {
        return res.status(200).json({
            message: "Account is already deactivated",
            account
        })
    }

    if (account.status === "CLOSED") {
        return res.status(400).json({
            message: "A closed account cannot be deactivated"
        })
    }

    account.status = "FROZEN"
    await account.save()

    return res.status(200).json({
        message: "Account deactivated successfully",
        account
    })
}

async function deleteAccountController(req, res) {
    if (!mongoose.isValidObjectId(req.params.accountId)) {
        return res.status(400).json({
            message: "Invalid account ID"
        })
    }

    const account = await accountModel.findOne({
        _id: req.params.accountId,
        user: req.user._id
    })

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        })
    }

    if (account.status === "CLOSED") {
        return res.status(200).json({
            message: "Account is already deleted",
            account
        })
    }

    const balance = await getAccountBalance(account._id)

    if (balance !== 0) {
        return res.status(400).json({
            message: "Account balance must be zero before deletion",
            balance
        })
    }

    account.status = "CLOSED"
    await account.save()

    return res.status(200).json({
        message: "Account deleted successfully",
        account
    })
}

async function depositToAccountController(req, res) {
    const { ammount, idempotencyKey } = req.body
    const amount = Number(ammount)

    if (!ammount || !idempotencyKey) {
        return res.status(400).json({
            message: "ammount and idempotencyKey are required"
        })
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
            message: "Deposit amount must be greater than zero"
        })
    }

    const existingTransaction = await transactionModel.findOne({
        idempotencyKey
    })

    if (existingTransaction) {
        return res.status(200).json({
            message: "Deposit already processed",
            transaction: existingTransaction
        })
    }

    const account = await accountModel.findOne({
        _id: req.params.accountId,
        user: req.user._id
    })

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        })
    }

    if (account.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Account must be active"
        })
    }

    const session = await mongoose.startSession()

    try {
        session.startTransaction()

        const [transaction] = await transactionModel.create([{
            toAccount: account._id,
            ammount: amount,
            idempotencyKey,
            type: "DEPOSIT"
        }], { session })

        await ledgerModel.create([{
            account: account._id,
            ammount: amount,
            transaction: transaction._id,
            type: "CREDIT"
        }], {
            session,
            ordered: true
        })

        transaction.status = "COMPLETED"
        await transaction.save({ session })
        await session.commitTransaction()

        await emailService.sendDepositCompletedEmail(
            req.user.email,
            req.user.name,
            {
                ...transaction.toObject(),
                currency: account.currency
            }
        )

        return res.status(201).json({
            message: "Deposit completed successfully",
            transaction
        })
    } catch (error) {
        await session.abortTransaction()

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Idempotency key has already been used"
            })
        }

        console.error("Deposit failed:", error)
        return res.status(500).json({
            message: "Deposit could not be completed"
        })
    } finally {
        await session.endSession()
    }
}


module.exports = {
    createAccountController,
    getAccountsController,
    getAccountBalanceController,
    deactivateAccountController,
    deleteAccountController,
    depositToAccountController
}
