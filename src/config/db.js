const mongoose = require("mongoose");
const config = require("./config");




function connectDB(){
        mongoose.connect(config.BACKEND_URI)
        .then(() => {
            console.log("Successfully connected with Database!")
        })
        .catch(err => {
         console.log("Got some error while connecting with database", err)
        })
}

module.exports = connectDB