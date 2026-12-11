const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const SalesOrder = require('../models/SalesOrder');
const StockLog = require('../models/StockLog');
const { generateBarcode } = require('../utils/barcodeGenerator');

// @desc    Get all products
// @route   GET /api/products
// @access  Private
const getProducts = async (req, res) => {
    try {
        const products = await Product.find({}).populate('supplier', 'name');
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Private
const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id).populate('supplier', 'name');
        if (product) {
            res.json(product);
        } else {
            res.status(404).json({ message: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a product
// @route   POST /api/products
// @access  Private/Admin/Manager
const createProduct = async (req, res) => {
    const { name, sku, category, price, supplier, minStockLevel, ecoConfig } = req.body;

    try {
        const normalizedSku = typeof sku === 'string' ? sku.trim() : '';
        if (!normalizedSku) {
            return res.status(400).json({ message: 'SKU is required to generate a barcode' });
        }
        if (normalizedSku.length > 80 || !/^[\x20-\x7E]+$/.test(normalizedSku)) {
            return res.status(400).json({ message: 'SKU must be 80 characters or fewer and use standard letters, numbers, or symbols' });
        }

        const barcode = await generateBarcode(normalizedSku);

        const product = new Product({
            name,
            sku: normalizedSku,
            category,
            price,
            supplier,
            minStockLevel,
            ecoConfig,
            barcode,
            quantity: 0 // Initial stock is 0, use Purchase Order to add stock
        });

        const createdProduct = await product.save();
        res.status(201).json(createdProduct);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Product with this SKU already exists' });
        }
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin/Manager
const updateProduct = async (req, res) => {
    const { name, category, price, minStockLevel, ecoConfig } = req.body;

    try {
        const product = await Product.findById(req.params.id);

        if (product) {
            product.name = name || product.name;
            product.category = category || product.category;
            if (price !== undefined) product.price = price;
            if (minStockLevel !== undefined) product.minStockLevel = minStockLevel;
            // Note: Quantity is not updated here, strictly through orders
            // Note: SKU not updated to maintain data integrity
            if (ecoConfig) product.ecoConfig = ecoConfig;

            const updatedProduct = await product.save();
            res.json(updatedProduct);
        } else {
            res.status(404).json({ message: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (product) {
            const [usedInPurchases, usedInSales, hasStockHistory] = await Promise.all([
                PurchaseOrder.exists({ 'products.product': product._id }),
                SalesOrder.exists({ 'products.product': product._id }),
                StockLog.exists({ product: product._id }),
            ]);
            if (usedInPurchases || usedInSales || hasStockHistory) {
                return res.status(400).json({ message: 'Products with order or stock history cannot be deleted' });
            }
            await product.deleteOne(); // Use deleteOne() for newer Mongoose
            res.json({ message: 'Product removed' });
        } else {
            res.status(404).json({ message: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
