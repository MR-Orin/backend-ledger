const express = require("express");
const authMiddleware = require("../middlewares/auth.middleware")
const accountController = require("../controllers/account.controller")
const router = express.Router();


/**
 * - Post /api/accounts/
 * - Create a account for the user
 * - Protected Route
 */
router.post("/", authMiddleware.authMiddleware, accountController.userAccountCreate);

/**
 * - GET /api/accounts/
 * - Get all accounts of the logged-in user
 * - Protected Route
 */
router.get("/", authMiddleware.authMiddleware, accountController.userAccounts)

/**
 * - GET /api/accounts/:balance
 * - Gets the balance of the user Account
 */
router.get("/:userId", authMiddleware.authMiddleware, accountController.getUserBalance)


module.exports = router;