const accountModel = require("../models/account.model")
const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")
const emailService = require("../services/emailService")
const mongoose = require("mongoose");


async function createTransaction(req, res){
    const {fromAccount, toAccount, amount, idempotencyKey} = req.body;

    // Validating the request 

    if(!fromAccount || !toAccount || !amount || !idempotencyKey){
        return res.status(400).json({
            message:"FromAccount, toAccount, amount and idempotencyKey are required"
        })
    }

    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount
    })

    const toUserAccount = await accountModel.findOne({
        _id: toAccount
    })

    if(!fromUserAccount || !toUserAccount ) {
        return res.status(400).json({
            message:"No From account or To account found"
        })
    }

    //Validate idempotency key

    const isTransActionAlreadyExist = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    });

    if(isTransActionAlreadyExist){
        if(isTransActionAlreadyExist.status === "COMPLETED"){
            return res.status(200).json({
                message:"This transaction has already completed"
            })
        }
        if(isTransActionAlreadyExist.status === "PENDING"){
            return res.status(200).json({
                message:"This transaction is pending"
            })
        }
        if(isTransActionAlreadyExist.status === "FAILED"){
            return res.status(500).json({
                message:"This transaction is failed"
            })
        }
        if(isTransActionAlreadyExist.status === "REVERSED"){
            return res.status(500).json({
                message:"Transaction was reversed, please retry"
            })
        }
    }


    // Validating Account Status 

    if(fromUserAccount.status !== "ACTIVE" || toUserAccount !== "ACTIVE"){
        return res.status(400).json({
            message:"Both from user account and to user account must be active"
        })
    }

    // Checking the balance

    const balance = await fromUserAccount.getBalance();

    if(balance < amount){
        return res.status(400).json({
            message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`
        })
    }


    // creating the transaction 

    let transaction;

    try {
        const session = await mongoose.startSession();
        session.startTransaction()


        transaction = (await transactionModel.create([{
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING"
        }],{session}))[0]

        const debitLedgerEntry = await ledgerModel.create({
            account: fromAccount,
            amount: amount,
            transaction: transaction._id,
            type: "DEBIT"
        }, {session})

        await (() => {
            return new Promise((resolve) => setTimeout(resolve, 15 * 1000));
        })()

        const creditLedgerEntry = await ledgerModel.create({
            account: toAccount,
            amount: amount,
            transaction: transaction._id,
            type:"CREDIT"
        }, {session})

        await transactionModel.findOneAndUpdate({_id:transaction._id}, {status: "COMPLETED"}, { session });

        await session.commitTransaction()
        session.endSession();


    } catch (error) {
        return res.status(400).json({
            message: "Transaction is Pending due to some issue, please retry after sometime",
        })
    }

     /**
     * 10. Send email notification
     */

    await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, toAccount)

    return res.status(201).json({
        message: "Transaction completed successfully",
        transaction: transaction
    });

}

async function createInitialFundsTransaction(req, res){
    const { toAccount, amount, idempotencyKey } = req.body;

    if(!toAccount || !amount || !idempotencyKey ){
        return res.status(400).json({
            message:"To account, amount and idempotencykey is required"
        })
    }

    const toUserAccount = await accountModel.findOne({
        _id: toAccount
    })
    if (!toUserAccount) {
        return res.status(400).json({
            message: "Invalid toAccount"
        })
    }
    const fromUserAccount = await accountModel.findOne({
        _id: req.user._id
    })
    if (!fromUserAccount) {
        return res.status(400).json({
            message: "System user account not found"
        })
    }

    const session = await mongoose.startSession()
    session.startTransaction()

    const transaction = new transactionModel({
        fromAccount: fromUserAccount._id,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING"
    })

    const debitLedgerEntry = await ledgerModel.create([ {
        account: fromUserAccount._id,
        amount: amount,
        transaction: transaction._id,
        type: "DEBIT"
    } ], { session })

    const creditLedgerEntry = await ledgerModel.create([ {
        account: toAccount,
        amount: amount,
        transaction: transaction._id,
        type: "CREDIT"
    } ], { session })

    transaction.status = "COMPLETED"
    await transaction.save({ session })

    await session.commitTransaction()
    session.endSession()

    return res.status(201).json({
        message: "Initial funds transaction completed successfully",
        transaction: transaction
    });


}



module.exports = {
    createTransaction,
    createInitialFundsTransaction
}