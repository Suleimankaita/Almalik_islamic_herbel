import express from "express";
import { CreateExpense, GetExpenses } from "../Controllers/expenses/Expenses.js";
import RequireRole from "../Middleware/RequireRole.js";
import Verify from "../Middleware/Verify.js";

const router = express.Router();

router
  .route("/expenses")
  .get(Verify, RequireRole("Admin", "Manager"), GetExpenses)
  .post(Verify, RequireRole("Admin", "Manager"), CreateExpense);

export default router;
