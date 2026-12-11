const PurchaseOrder = require('../models/PurchaseOrder');
const SalesOrder = require('../models/SalesOrder');
const Product = require('../models/Product');
const StockLog = require('../models/StockLog');
const { generateInvoicePDF } = require('../utils/generatePDF');

const validateOrderItems = async (items, priceField) => {
    if (!Array.isArray(items) || items.length === 0) return { error: 'Add at least one product' };
    const normalized = [];
    for (const item of items) {
        const quantity = Number(item.quantity);
        const price = Number(item[priceField]);
        if (!item.product || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(price) || price < 0) {
            return { error: 'Each item needs a product, positive whole-number quantity, and valid price' };
        }
        const product = await Product.findById(item.product);
        if (!product) return { error: `Product not found: ${item.product}` };
        normalized.push({ product: product._id, quantity, [priceField]: price });
    }
    return { items: normalized, total: normalized.reduce((sum, item) => sum + item.quantity * item[priceField], 0) };
};

// Purchase Order (Stock IN)
const createPurchaseOrder = async (req, res) => {
    const { supplier, products } = req.body;

    try {
        const supplierExists = await require('../models/Supplier').exists({ _id: supplier });
        if (!supplierExists) return res.status(400).json({ message: 'Select a valid supplier' });
        const validated = await validateOrderItems(products, 'costPrice');
        if (validated.error) return res.status(400).json({ message: validated.error });
        const order = await PurchaseOrder.create({
            supplier,
            products: validated.items,
            totalAmount: validated.total,
            createdBy: req.user._id,
            status: 'pending' // Explictly set to pending
        });

        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getPurchaseOrders = async (req, res) => {
    try {
        const orders = await PurchaseOrder.find({})
            .populate('supplier', 'name')
            .populate('products.product', 'name')
            .populate('createdBy', 'name');
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Sales Order (Stock OUT)
const createSalesOrder = async (req, res) => {
    const { customerName, products } = req.body;

    try {
        if (!customerName?.trim()) return res.status(400).json({ message: 'Customer name is required' });
        const validated = await validateOrderItems(products, 'sellingPrice');
        if (validated.error) return res.status(400).json({ message: validated.error });

        const order = await SalesOrder.create({
            customerName: customerName.trim(),
            products: validated.items,
            totalAmount: validated.total,
            createdBy: req.user._id,
            status: 'pending' // Explicitly set to pending
        });

        // NOTE: Stock reduction and logs are now handled in updateSalesStatus
        res.status(201).json(order);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getSalesOrders = async (req, res) => {
    try {
        const orders = await SalesOrder.find({})
            .populate('products.product', 'name')
            .populate('createdBy', 'name');
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update Purchase Order Status (Activation)
const updatePurchaseStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!['completed', 'cancelled'].includes(status)) return res.status(400).json({ message: 'Status must be completed or cancelled' });

        const order = await PurchaseOrder.findById(id);
        if (!order) return res.status(404).json({ message: 'Order not found' });

        if (order.status !== 'pending') {
            return res.status(400).json({ message: `Order is already ${order.status}` });
        }

        if (status === 'completed') {
            // Update Stock & Create Logs
            for (const item of order.products) {
                const product = await Product.findById(item.product);
                if (!product) return res.status(400).json({ message: 'A product on this order no longer exists' });
                product.quantity += item.quantity;
                await product.save();

                await StockLog.create({
                    product: item.product,
                    type: 'IN',
                    quantity: item.quantity,
                    reason: `Purchase Order Activation #${order._id}`,
                    performedBy: req.user._id
                });
            }
        }

        order.status = status;
        await order.save();
        res.json({ message: `Order marked as ${status}`, order });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update Sales Order Status (Verification)
const updateSalesStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!['completed', 'cancelled'].includes(status)) return res.status(400).json({ message: 'Status must be completed or cancelled' });

        const order = await SalesOrder.findById(id);
        if (!order) return res.status(404).json({ message: 'Sales order not found' });

        if (order.status !== 'pending') {
            return res.status(400).json({ message: `Order is already ${order.status}` });
        }

        if (status === 'completed') {
            const quantities = new Map();
            for (const item of order.products) {
                const id = item.product.toString();
                quantities.set(id, (quantities.get(id) || 0) + item.quantity);
            }
            const products = await Product.find({ _id: { $in: [...quantities.keys()] } });
            if (products.length !== quantities.size) return res.status(400).json({ message: 'A product on this order no longer exists' });
            for (const product of products) {
                const requested = quantities.get(product._id.toString());
                if (product.quantity < requested) {
                    return res.status(400).json({ message: `Insufficient stock for ${product.name}. Available: ${product.quantity}, requested: ${requested}` });
                }
            }
            for (const product of products) {
                const quantity = quantities.get(product._id.toString());
                product.quantity -= quantity;
                await product.save();
                await StockLog.create({
                    product: product._id,
                    type: 'OUT',
                    quantity,
                    reason: `Sales Order Completion #${order._id}`,
                    performedBy: req.user._id
                });
            }
        }

        order.status = status;
        await order.save();
        res.json({ message: `Sale marked as ${status}`, order });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Generate Invoice PDF
const getInvoice = async (req, res) => {
    try {
        const { type, id } = req.params; // type: 'sales' or 'purchase'
        if (!['sales', 'purchase'].includes(type)) return res.status(400).json({ message: 'Invoice type must be sales or purchase' });
        let order;

        if (type === 'sales') {
            order = await SalesOrder.findById(id).populate('products.product', 'name price');
        } else {
            order = await PurchaseOrder.findById(id).populate('products.product', 'name price');
        }

        if (!order) return res.status(404).json({ message: 'Order not found' });

        const pdfBuffer = generateInvoicePDF(order, type === 'sales' ? 'Sales' : 'Purchase');

        res.set({
            'Content-Type': 'application/pdf',
            'Content-Length': pdfBuffer.byteLength,
        });
        res.send(Buffer.from(pdfBuffer));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Delete Purchase Order
const deletePurchaseOrder = async (req, res) => {
    try {
        const order = await PurchaseOrder.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Purchase order not found' });
        if (order.status === 'completed') return res.status(400).json({ message: 'Completed purchase orders cannot be deleted because they affect stock history' });
        await order.deleteOne();
        res.json({ message: 'Purchase order deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Delete Sales Order
const deleteSalesOrder = async (req, res) => {
    try {
        const order = await SalesOrder.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Sales order not found' });
        if (order.status === 'completed') return res.status(400).json({ message: 'Completed sales orders cannot be deleted because they affect stock history' });
        await order.deleteOne();
        res.json({ message: 'Sales order deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createPurchaseOrder,
    getPurchaseOrders,
    updatePurchaseStatus,
    updateSalesStatus,
    createSalesOrder,
    getSalesOrders,
    getInvoice,
    deletePurchaseOrder,
    deleteSalesOrder
};

