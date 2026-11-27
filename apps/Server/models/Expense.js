import mongoose from "mongoose";

export const EXPENSE_CATEGORIES = [
  "Inventory purchase",
  "Rent",
  "Utilities",
  "Salaries",
  "Transport",
  "Marketing",
  "Maintenance",
  "Other",
];

export const EXPENSE_PAYMENT_METHODS = [
  "Cash",
  "Card",
  "Bank transfer",
  "Mobile money",
];

const ExpenseSchema = new mongoose.Schema(
  {
    Title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    Description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    Category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: true,
    },
    Amount: {
      type: Number,
      min: 0.01,
      required: true,
    },
    Date: {
      type: String,
      required: true,
    },
    PaymentMethod: {
      type: String,
      enum: EXPENSE_PAYMENT_METHODS,
      required: true,
    },
    Reference: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },
    CreatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AlmalikUser",
      required: true,
    },
  },
  { timestamps: true }
);

ExpenseSchema.index({ Date: -1, createdAt: -1 });

export default mongoose.model("AlmalikExpense", ExpenseSchema);
