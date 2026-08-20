const userModel = require("../models/user.model")
const bcrypt = require("bcryptjs")
const emailService = require("../services/emailService")
const blackListModel = require("../models/blacklist.model");
const jwt = require("jsonwebtoken")
const config = require("../config/config")

async function userRegister(req, res){
    const { email, password, name } = req.body;

    const isUserAlreadyExists = await userModel.findOne({email: email});
    if(isUserAlreadyExists){
        return res.status(401).json({
            message: 'User already exists with this email'
        })
    };
    
    const user = await userModel.create({
        email,
        name,
        password
    });
    
    const token = jwt.sign({userId: user._id}, config.JWT_TOKEN, { expiresIn: "3d" })

    res.cookie("token", token);

    emailService.sendRegistrationEmail(email, name);

    res.status(200).json({
        message: "Successfully created the user",
        user: user,
        token: token
    })

}


async function userLogin(req, res){
    const { email, password } = req.body;

    const user = await userModel.findOne({
        email: email
    }).select("+password")

    if(!user){
        return res.status(401).json({
            message:"Incorrect email or password"
        })
    }

    const isValidPassword = await user.comparePassword(password);

    if(!isValidPassword){
    return res.status(404).json({
        message:"Invalid password"
    })
}

const token = jwt.sign({ userId: user._id }, config.JWT_TOKEN, { expiresIn: "3d" })
res.cookie("token", token)

res.status(200).json({
    message:"sucessfully logged in",
    user: {
        id: user._id,
        email: user.email,
        name: user.name
    },
    token
})
}


async function logout(req, res){
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1]

    
    if(!token){
    return res.status(200).json({
        message:"User logged out successfully"
    })
}

 await blackListModel.create({
        token: token
    })

    res.clearCookie("token")

    res.status(200).json({
        message: "User logged out successfully"
    })

}





module.exports = {
    userRegister,
    userLogin,
    logout
}