import asyncHandler from "express-async-handler";
import Sales from "../../models/Sales.js";

const normalizeDateValue = (value) => {
    if (!value) return null;
    const trimmed = String(value).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
    const date = new Date(`${trimmed}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== trimmed ? null : trimmed;
};

const buildDateQuery = (startDate, endDate) => {
    const normalizedStart = normalizeDateValue(startDate);
    const normalizedEnd = normalizeDateValue(endDate);
    const saleDate = {};
    const createdAt = {};

    if (normalizedStart) {
        saleDate.$gte = normalizedStart;
        createdAt.$gte = new Date(`${normalizedStart}T00:00:00.000Z`);
    }

    if (normalizedEnd) {
        saleDate.$lte = normalizedEnd;
        const dayAfterEnd = new Date(`${normalizedEnd}T00:00:00.000Z`);
        dayAfterEnd.setUTCDate(dayAfterEnd.getUTCDate() + 1);
        createdAt.$lt = dayAfterEnd;
    }

    if (!Object.keys(saleDate).length) return {};

    return {
        $or: [
            { Date: saleDate },
            {
                $and: [
                    {
                        $or: [
                            { Date: { $exists: false } },
                            { Date: null },
                            { Date: "" },
                        ],
                    },
                    { createdAt },
                ],
            },
        ],
    };
};

const escapeRegExp = (value) =>
    String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const GetTransactions = asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const queryConditions = [];
    const dateQuery = buildDateQuery(req.query.startDate, req.query.endDate);
    if (Object.keys(dateQuery).length) queryConditions.push(dateQuery);

    const productName = String(req.query.productName || '').trim();
    if (productName) {
        const namePattern = new RegExp(`^${escapeRegExp(productName)}`, 'i');
        queryConditions.push({
            $or: [
                { ProductName: namePattern },
                { CustomerName: namePattern },
            ],
        });
    }

    const query = queryConditions.length > 1
        ? { $and: queryConditions }
        : queryConditions[0] || {};

    const [transactions, totalCount] = await Promise.all([
        Sales.find(query)
            .populate("User", "Username")
            .sort({ Date: -1, createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Sales.countDocuments(query),
    ]);

    res.status(200).json({
        success: true,
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
        count: transactions.length,
        transactions,
    });
});

export const GetTopSales = asyncHandler(async (req, res) => {
    const limit = Number(req.query.limit) || 5;
    const query = buildDateQuery(req.query.startDate, req.query.endDate);

    const topSales = await Sales.aggregate([
        {
            $match: {
                ...query,
                TransactionType: { $ne: "loan_repayment" },
            },
        },
        {
            $group: {
                _id: "$ProductName",
                productName: { $first: "$ProductName" },
                totalSold: { $sum: "$Quantity" },
                totalRevenue: {
                    $sum: {
                        $subtract: [
                            { $multiply: ["$SalePrice", "$Quantity"] },
                            { $ifNull: ["$Discount", 0] },
                        ],
                    },
                },
                transactionCount: { $sum: 1 },
            },
        },
        {
            $sort: {
                totalSold: -1,
                totalRevenue: -1,
            },
        },
        {
            $limit: limit,
        },
    ]);

    res.status(200).json({
        success: true,
        count: topSales.length,
        topSales,
    });
});

export default GetTransactions;
