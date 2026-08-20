const accountModel = require("../models/account.model")

async function userAccountCreate(req, res){
    const user = req.user;


    const account = await accountModel.create({
        user: user._id
    });

    res.status(200).json({
        message:"Successfully created the account!",
        account
    })

}

async function userAccounts(req, res){
    const user = req.user

    const accounts = await accountModel.find({
        user: user._id
    });

    res.status(200).json({
        accounts
    })
}   

async function getUserBalance(req, res){
    const userId = req.params.userId;
    const user = req.user;
    

    const account = await accountModel.findOne({
        _id: userId,
        user: user._id
    });

    if(!account){
        return res.status(404).json({
            message:"No account found"
        })
    }

    const balance = await account.getBalance();

    res.status(200).json({
        user: user._id,
        name: user.name,
        balance: balance
    })
}



















module.exports = {
    userAccountCreate,
    userAccounts,
    getUserBalance
}