require('dotenv').config();

if(!process.env.PORT){
    return console.log("PORT variable is missing the environmental variables!")
}

if(!process.env.DATABASE_URI){
    return console.log("BACKEND_URI variable is missing the environmental variables!")
}

if(!process.env.CLIENT_SECRET){
    return console.log("CLIENT_SECRET variable is missing the environmental variables!")
}

if(!process.env.REFRESH_TOKEN){
    return console.log("REFRESH_TOKEN variable is missing the environmental variables!")
}

if(!process.env.EMAIL_USER){
    return console.log("EMAIL_USER variable is missing the environmental variables!")
}

if(!process.env.JWT_TOKEN){
    return console.log("JWT_TOKEN variable is missing in the environmental variables!")
}

if(!process.env.CLIENT_ID){
    return console.log("CLIENT_ID variable is missing in the environmental variables!")
}

const config = {
    PORT: process.env.PORT,
    BACKEND_URI: process.env.DATABASE_URI,
    CLIENT_SECRET: process.env.CLIENT_SECRET,
    REFRESH_TOKEN: process.env.REFRESH_TOKEN,
    EMAIL: process.env.EMAIL_USER,
    JWT_TOKEN: process.env.JWT_TOKEN,
    CLIENT_ID: process.env.CLIENT_ID
}

module.exports = config;