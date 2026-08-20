const express = require("express");
const router = express.Router();
const transActionController = require("../controllers/transaction.controller")
const authMiddleware = require("../middlewares/auth.middleware")

/**
 * - POST /api/transactions/
 * - Create a new transaction
 */
router.post("/", authMiddleware.authMiddleware, transActionController.createTransaction)

/**
 * - POST /api/transactions/system/initial-funds
 * - Create initial funds transaction from system user
 */

router.post("/system/initial-funds", authMiddleware.authSystemUserMiddleware, transActionController.createInitialFundsTransaction)


module.exports = router;