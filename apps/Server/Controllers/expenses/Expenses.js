import asyncHandler from "express-async-handler";
import Expense, {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
} from "../../models/Expense.js";
import Product from "../../models/Product.js";
import Sales from "../../models/Sales.js";
import { getStockThreshold } from "../products/GetProducts.js";

const normalizeDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : value;
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const currentMonthStart = () => {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
};

const inventorySummary = async (userId) => {
  const threshold = await getStockThreshold(userId);
  const [totals = {}, categories] = await Promise.all([
    Product.aggregate([
      {
        $group: {
          _id: null,
          productCount: { $sum: 1 },
          stockUnits: { $sum: { $ifNull: ["$Quantity", 0] } },
          costValue: {
            $sum: {
              $multiply: [
                { $ifNull: ["$Quantity", 0] },
                { $ifNull: ["$ActualPrice", 0] },
              ],
            },
          },
          retailValue: {
            $sum: {
              $multiply: [
                { $ifNull: ["$Quantity", 0] },
                { $ifNull: ["$SalePrice", 0] },
              ],
            },
          },
          lowStockCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: [{ $ifNull: ["$Quantity", 0] }, 0] },
                    { $lte: [{ $ifNull: ["$Quantity", 0] }, threshold] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          outOfStockCount: {
            $sum: {
              $cond: [{ $lte: [{ $ifNull: ["$Quantity", 0] }, 0] }, 1, 0],
            },
          },
        },
      },
    ]),
    Product.aggregate([
      {
        $group: {
          _id: { $ifNull: ["$Category", "Uncategorized"] },
          productCount: { $sum: 1 },
          stockUnits: { $sum: { $ifNull: ["$Quantity", 0] } },
          costValue: {
            $sum: {
              $multiply: [
                { $ifNull: ["$Quantity", 0] },
                { $ifNull: ["$ActualPrice", 0] },
              ],
            },
          },
          retailValue: {
            $sum: {
              $multiply: [
                { $ifNull: ["$Quantity", 0] },
                { $ifNull: ["$SalePrice", 0] },
              ],
            },
          },
        },
      },
      { $sort: { costValue: -1, _id: 1 } },
    ]),
  ]);

  const costValue = Number(totals.costValue) || 0;
  const retailValue = Number(totals.retailValue) || 0;

  return {
    productCount: Number(totals.productCount) || 0,
    stockUnits: Number(totals.stockUnits) || 0,
    lowStockThreshold: threshold,
    costValue,
    retailValue,
    potentialProfit: retailValue - costValue,
    lowStockCount: Number(totals.lowStockCount) || 0,
    outOfStockCount: Number(totals.outOfStockCount) || 0,
    categories: categories.map((category) => ({
      category: category._id || "Uncategorized",
      productCount: Number(category.productCount) || 0,
      stockUnits: Number(category.stockUnits) || 0,
      costValue: Number(category.costValue) || 0,
      retailValue: Number(category.retailValue) || 0,
      potentialProfit:
        (Number(category.retailValue) || 0) - (Number(category.costValue) || 0),
    })),
  };
};

export const GetExpenses = asyncHandler(async (req, res) => {
  const requestedPage = Number(req.query.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const query = {};
  const startDate = req.query.startDate ? normalizeDate(req.query.startDate) : null;
  const endDate = req.query.endDate ? normalizeDate(req.query.endDate) : null;
  const includeDailySummary = req.query.includeDailySummary === "true";
  const dailyExpenseMatch = {};

  if (req.query.startDate && !startDate) {
    return res.status(400).json({ success: false, message: "Enter a valid start date." });
  }
  if (req.query.endDate && !endDate) {
    return res.status(400).json({ success: false, message: "Enter a valid end date." });
  }
  if (startDate && endDate && startDate > endDate) {
    return res.status(400).json({ success: false, message: "Start date must be before end date." });
  }
  if (startDate || endDate) {
    query.Date = {};
    dailyExpenseMatch.Date = {};
    if (startDate) query.Date.$gte = startDate;
    if (endDate) query.Date.$lte = endDate;
    if (startDate) dailyExpenseMatch.Date.$gte = startDate;
    if (endDate) dailyExpenseMatch.Date.$lte = endDate;
  }

  const category = String(req.query.category || "").trim();
  if (category && category !== "All") {
    if (!EXPENSE_CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: "Choose a valid expense category." });
    }
    query.Category = category;
  }

  const search = String(req.query.search || "").trim();
  if (search) {
    const safeSearch = new RegExp(escapeRegExp(search.slice(0, 100)), "i");
    query.$or = [
      { Title: safeSearch },
      { Description: safeSearch },
      { Reference: safeSearch },
    ];
  }

  const thisMonthStart = currentMonthStart();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setUTCDate(1);
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);
  const trendStart = sixMonthsAgo.toISOString().slice(0, 10);

  const [
    expenses,
    totalCount,
    expenseTotals = {},
    expenseCategories,
    monthlyExpenses,
    salesPerformance = {},
    inventory,
    dailyExpenses = [],
  ] =
    await Promise.all([
      Expense.find(query)
        .populate("CreatedBy", "Username FirstName LastName")
        .sort({ Date: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      Expense.countDocuments(query),
      Expense.aggregate([
        {
          $group: {
            _id: null,
            totalSpent: { $sum: "$Amount" },
            expenseCount: { $sum: 1 },
            monthSpent: {
              $sum: {
                $cond: [{ $gte: ["$Date", thisMonthStart] }, "$Amount", 0],
              },
            },
            monthCount: {
              $sum: {
                $cond: [{ $gte: ["$Date", thisMonthStart] }, 1, 0],
              },
            },
          },
        },
      ]).then((result) => result[0] || {}),
      Expense.aggregate([
        {
          $group: {
            _id: "$Category",
            total: { $sum: "$Amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1, _id: 1 } },
      ]),
      Expense.aggregate([
        { $match: { Date: { $gte: trendStart } } },
        {
          $group: {
            _id: { $substr: ["$Date", 0, 7] },
            total: { $sum: "$Amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Sales.aggregate([
        { $match: { TransactionType: { $ne: "loan_repayment" } } },
        {
          $set: {
            _netRevenue: {
              $let: {
                vars: {
                  net: {
                    $subtract: [
                      {
                        $multiply: [
                          { $ifNull: ["$SalePrice", 0] },
                          { $ifNull: ["$Quantity", 1] },
                        ],
                      },
                      { $ifNull: ["$Discount", 0] },
                    ],
                  },
                },
                in: { $cond: [{ $gt: ["$$net", 0] }, "$$net", 0] },
              },
            },
            _costOfGoods: {
              $multiply: [
                { $ifNull: ["$ActualPrice", 0] },
                { $ifNull: ["$Quantity", 1] },
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$_netRevenue" },
            costOfGoodsSold: { $sum: "$_costOfGoods" },
            saleCount: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            totalRevenue: 1,
            costOfGoodsSold: 1,
            saleCount: 1,
            grossProfit: { $subtract: ["$totalRevenue", "$costOfGoodsSold"] },
          },
        },
      ]).then((result) => result[0] || {}),
      inventorySummary(req.id),
      includeDailySummary
        ? Expense.aggregate([
          { $match: dailyExpenseMatch },
          {
            $group: {
              _id: "$Date",
              total: { $sum: "$Amount" },
            },
          },
          { $sort: { _id: 1 } },
        ])
        : Promise.resolve([]),
    ]);

  res.status(200).json({
    success: true,
    expenses,
    page,
    limit,
    totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / limit)),
    summary: {
      totalSpent: Number(expenseTotals.totalSpent) || 0,
      expenseCount: Number(expenseTotals.expenseCount) || 0,
      monthSpent: Number(expenseTotals.monthSpent) || 0,
      monthCount: Number(expenseTotals.monthCount) || 0,
      categories: expenseCategories.map((item) => ({
        category: item._id || "Other",
        total: Number(item.total) || 0,
        count: Number(item.count) || 0,
      })),
      monthlyExpenses: monthlyExpenses.map((item) => ({
        month: item._id,
        total: Number(item.total) || 0,
        count: Number(item.count) || 0,
      })),
    },
    dailyExpenses: dailyExpenses.map((item) => ({
      date: item._id,
      total: Number(item.total) || 0,
    })),
    salesPerformance: {
      totalRevenue: Number(salesPerformance.totalRevenue) || 0,
      costOfGoodsSold: Number(salesPerformance.costOfGoodsSold) || 0,
      grossProfit: Number(salesPerformance.grossProfit) || 0,
      saleCount: Number(salesPerformance.saleCount) || 0,
    },
    inventory,
  });
});

export const CreateExpense = asyncHandler(async (req, res) => {
  const {
    title,
    description = "",
    category,
    amount,
    date,
    paymentMethod,
    reference = "",
  } = req.body || {};
  const normalizedDate = normalizeDate(date);
  const normalizedAmount = Number(amount);

  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ success: false, message: "Expense title is required." });
  }
  if (title.trim().length > 120) {
    return res.status(400).json({ success: false, message: "Expense title must be 120 characters or fewer." });
  }
  if (typeof description !== "string" || description.length > 500) {
    return res.status(400).json({ success: false, message: "Description must be 500 characters or fewer." });
  }
  if (!EXPENSE_CATEGORIES.includes(category)) {
    return res.status(400).json({ success: false, message: "Choose a valid expense category." });
  }
  if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
    return res.status(400).json({ success: false, message: "Enter an amount greater than zero." });
  }
  if (!normalizedDate) {
    return res.status(400).json({ success: false, message: "Enter a valid expense date." });
  }
  if (!EXPENSE_PAYMENT_METHODS.includes(paymentMethod)) {
    return res.status(400).json({ success: false, message: "Choose a valid payment method." });
  }
  if (typeof reference !== "string" || reference.length > 100) {
    return res.status(400).json({ success: false, message: "Reference must be 100 characters or fewer." });
  }

  const expense = await Expense.create({
    Title: title.trim(),
    Description: description.trim(),
    Category: category,
    Amount: Math.round((normalizedAmount + Number.EPSILON) * 100) / 100,
    Date: normalizedDate,
    PaymentMethod: paymentMethod,
    Reference: reference.trim(),
    CreatedBy: req.id,
  });

  res.status(201).json({ success: true, message: "Expense recorded successfully.", expense });
});
