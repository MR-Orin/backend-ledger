const blackListModel = require("../models/blacklist.model")
const userModel = require("../models/user.model")
const jwt = require("jsonwebtoken")
const config = require("../config/config")



async function authMiddleware(req, res, next) {

    const token = req.cookies.token || req.headers.authorization?.split(" ")[ 1 ]

    if (!token) {
        return res.status(401).json({
            message: "Unauthorized access, token is missing"
        })
    }

    const isBlacklisted = await blackListModel.findOne({ token })

    if (isBlacklisted) {
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        })
    }

    try {

        const decoded = jwt.verify(token, config.JWT_TOKEN)

        const user = await userModel.findById(decoded.userId)
        req.user = user

        return next()

    } catch (err) {
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        })
    }
}

async function authSystemUserMiddleware(req, res, next){
    const token = req.cookies.token || req.headers.authorization?.split(" ")[ 1 ]

    if (!token) {
        return res.status(401).json({
            message: "Unauthorized access, token is missing"
        })
    }

    const isBlacklisted = await blackListModel.findOne({ token })

    if (isBlacklisted) {
        return res.status(401).json({
            message: "Unauthorized access, token is invalid"
        })
    }

    try {
        const decoded = jwt.verify(token, config.JWT_TOKEN);
        const userIdser = await userModel.findById(decoded._id).select("+systemUser");
        if(!user.systemUser){
            res.status(404).json({
                message:"Forbidden"
            })
        }

        req.user = user;

        next()
    } catch (error) {
       return res.status(401).json({
        message:"Unauthorized access"
       })
    }
}

module.exports = {
    authMiddleware,
    authSystemUserMiddleware
}