const mongoose = require("mongoose");
const bcrypt = require("bcryptjs")

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [ true, "Email is required" ],
        trim: true,
        lowercase: true,
        match: [ /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, "Invalid Email address" ],
        unique: [true, "An user already exists with this email"]
    },
    name: {
        type: String,
        required: [true, "An username is required"]
    },
    password: {
        type: String,
        required: [true, "A password is required"],
        minlength: [4, 'Passwords length must be greater than 4 characters'],
        select: false
    },
    systemUser: {
        type: Boolean,
        default: false,
        immutable: false,
        select: false
    }
}, 
{
    timestamps: true
})


userSchema.pre("save", async function(){
    if(!this.isModified("password")){
        return
    }

    const hash = await bcrypt.hash(this.password, 10)
    this.password = hash

    return
});

userSchema.methods.comparePassword = async function(password){
    return await bcrypt.compare(password, this.password);
}

const userModel = mongoose.model("user", userSchema)

module.exports = userModel