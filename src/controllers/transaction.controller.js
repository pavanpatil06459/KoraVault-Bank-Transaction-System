const mongoose = require("mongoose")
const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")
const accountModel = require("../models/account.model")
const emailService = require("../services/email.service")
const { logAudit } = require("../services/audit.service")



// 1.....for validate Request

async function createTransaction(req, res) {
    
    const { fromAccount, toAccount, ammount, idempotencyKey } = req.body

    if (!fromAccount || !toAccount || !ammount || !idempotencyKey) {
        return res.status(400).json({
            message: "FromAccount, ToAccount, ammount and idempotencyKey are required"
        })
    }

    const amount = Number(ammount)

    if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
            message: "Transaction amount must be greater than zero"
        })
    }

    if (fromAccount === toAccount) {
        return res.status(400).json({
            message: "From and to accounts must be different"
        })
    }

    const existingTransaction = await transactionModel.findOne({ idempotencyKey })

    if (existingTransaction) {
        return res.status(200).json({
            message: "Transaction already processed",
            transaction: existingTransaction
        })
    }

    const [fromUserAccount, toUserAccount] = await Promise.all([
        accountModel.findOne({ _id: fromAccount }),
        accountModel.findOne({ _id: toAccount })
    ])

    if (!fromUserAccount || !toUserAccount) {
        return res.status(400).json({
            message: "Invalid fromAccount or toAccount"
        })
    }

    if (fromUserAccount.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({
            message: "You do not own the source account"
        })
    }

    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Both accounts must be active"
        })
    }

    if (fromUserAccount.currency !== toUserAccount.currency) {
        return res.status(400).json({
            message: "Accounts must use the same currency"
        })
    }

    const session = await mongoose.startSession()

    try {
        session.startTransaction()

        const balanceResult = await ledgerModel.aggregate([
            {
                $match: {
                    account: fromUserAccount._id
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
        ]).session(session)

        const balance = balanceResult[0]?.balance || 0

        if (amount > balance) {
            await session.abortTransaction()
            return res.status(400).json({
                message: "Insufficient account balance",
                balance
            })
        }

        const [transaction] = await transactionModel.create([{
            fromAccount,
            toAccount,
            ammount: amount,
            idempotencyKey,
            type: "TRANSFER"
        }], { session })

        await ledgerModel.create([
            {
                account: fromAccount,
                ammount: amount,
                transaction: transaction._id,
                type: "DEBIT"
            },
            {
                account: toAccount,
                ammount: amount,
                transaction: transaction._id,
                type: "CREDIT"
            }
        ], {
            session,
            ordered: true
        })

        transaction.status = "COMPLETED"
        await transaction.save({ session })

        await session.commitTransaction()

        await emailService.sendTransactionCompletedEmail(
            req.user.email,
            req.user.name,
            {
                ...transaction.toObject(),
                currency: fromUserAccount.currency
            }
        )

        return res.status(201).json({
            message: "Transaction completed successfully",
            transaction
        })
    } catch (error) {
        await session.abortTransaction()

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Idempotency key has already been used"
            })
        }

        console.error("Transaction failed:", error)
        return res.status(500).json({
            message: "Transaction could not be completed"
        })
    } finally {
        await session.endSession()
    }
}

async function getTransactions(req, res) {
    const page = Math.max(Number(req.query.page) || 1, 1)
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100)
    const skip = (page - 1) * limit
    const type = req.query.type
    const status = req.query.status
    const search = req.query.search?.trim()
    const from = req.query.from ? new Date(req.query.from) : null
    const to = req.query.to ? new Date(req.query.to) : null

    const accounts = await accountModel.find(
        { user: req.user._id },
        { _id: 1 }
    ).lean()

    const accountIds = accounts.map((account) => account._id)

    const query = {
        $or: [
            { fromAccount: { $in: accountIds } },
            { toAccount: { $in: accountIds } }
        ]
    }

    if (type) {
        query.type = type
    }

    if (status) {
        query.status = status
    }

    if (search) {
        query.idempotencyKey = { $regex: search, $options: "i" }
    }

    if (from || to) {
        query.createdAt = {}

        if (from && !Number.isNaN(from.getTime())) {
            query.createdAt.$gte = from
        }

        if (to && !Number.isNaN(to.getTime())) {
            query.createdAt.$lte = to
        }
    }

    const [transactions, total] = await Promise.all([
        transactionModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
        transactionModel.countDocuments(query)
    ])

    return res.status(200).json({
        transactions,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    })
}

async function reverseTransaction(req, res) {
    const transaction = await transactionModel.findById(req.params.transactionId)

    if (!transaction) {
        return res.status(404).json({ message: "Transaction not found" })
    }

    if (transaction.type !== "TRANSFER" || transaction.status !== "COMPLETED") {
        return res.status(400).json({
            message: "Only completed transfers can be reversed"
        })
    }

    const sourceAccount = await accountModel.findById(transaction.fromAccount)

    if (!sourceAccount || sourceAccount.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({
            message: "You cannot reverse this transaction"
        })
    }

    const existingReversal = await transactionModel.findOne({
        reversedTransaction: transaction._id
    })

    if (existingReversal) {
        return res.status(200).json({
            message: "Transaction already reversed",
            transaction: existingReversal
        })
    }

    const session = await mongoose.startSession()

    try {
        session.startTransaction()

        const [reversal] = await transactionModel.create([{
            fromAccount: transaction.toAccount,
            toAccount: transaction.fromAccount,
            ammount: transaction.ammount,
            idempotencyKey: `reversal-${transaction._id}`,
            type: "REVERSAL",
            status: "COMPLETED",
            reversedTransaction: transaction._id
        }], { session })

        await ledgerModel.create([
            {
                account: transaction.toAccount,
                ammount: transaction.ammount,
                transaction: reversal._id,
                type: "DEBIT"
            },
            {
                account: transaction.fromAccount,
                ammount: transaction.ammount,
                transaction: reversal._id,
                type: "CREDIT"
            }
        ], {
            session,
            ordered: true
        })

        transaction.status = "REVERSED"
        await transaction.save({ session })
        await session.commitTransaction()

        await logAudit(req.user._id, "TRANSACTION_REVERSED", "TRANSACTION", transaction._id, {
            reversalTransactionId: reversal._id
        })

        return res.status(201).json({
            message: "Transaction reversed successfully",
            transaction: reversal
        })
    } catch (error) {
        await session.abortTransaction()

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Transaction reversal already exists"
            })
        }

        throw error
    } finally {
        await session.endSession()
    }
}

module.exports = {
    createTransaction,
    getTransactions,
    reverseTransaction
}