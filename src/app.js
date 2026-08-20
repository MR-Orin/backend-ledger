const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors")
const app = express();

/**
 * - Middlewares
 */
app.use(express.json());
app.use(cookieParser());
app.use(cors());

/**
 * - Routes related
 */
const authRoute = require("./routes/auth.route")
const accountRoute = require("./routes/account.route")
const transactionRoute = require("./routes/transaction.route")

/**
 * - Use Routes
 */

app.use("/api/auth", authRoute)
app.use("/api/account", accountRoute)
app.use("/api/transaction", transactionRoute)


module.exports = app;