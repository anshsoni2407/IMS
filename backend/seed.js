const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const mongoose = require("mongoose");

const User = require("./models/User");
const Product = require("./models/Product");
const Supplier = require("./models/Supplier");
const PurchaseOrder = require("./models/PurchaseOrder");
const SalesOrder = require("./models/SalesOrder");
const StockLog = require("./models/StockLog");

const OPENING_STOCK = 500;
const SALES_COUNT = 30;

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected!");

    // 1. CREATE FOUR USERS
    const userData = [
      {
        name: "Admin",
        email: "admin@inventopro.com",
        password: "Admin@123",
        role: "admin",
      },
      {
        name: "Inventory Manager",
        email: "manager@inventopro.com",
        password: "Manager@123",
        role: "inventory_manager",
      },
      {
        name: "Sales Executive",
        email: "sales@inventopro.com",
        password: "Sales@123",
        role: "sales team",
      },
      {
        name: "Staff Member",
        email: "staff@inventopro.com",
        password: "Staff@123",
        role: "staff",
      },
    ];

    const users = {};

    for (const data of userData) {
      let user = await User.findOne({ email: data.email });

      if (!user) {
        user = await User.create(data);
      }

      users[data.role] = user;
    }

    console.log("4 Demo Users Created!");

    // 2. CREATE SUPPLIER
    let supplier = await Supplier.findOne({
      email: "supplier@gheebusiness.com",
    });

    if (!supplier) {
      supplier = await Supplier.create({
        name: "Shree Dairy Suppliers",
        email: "supplier@gheebusiness.com",
        phone: "9876543210",
        address: "Dehradun, Uttarakhand",
      });
    }

    // 3. CREATE GHEE AND BUTTERMILK PRODUCTS
    const productData = [
      {
        name: "Pure Desi Ghee 1 KG",
        sku: "GHEE-1KG",
        category: "Ghee",
        price: 650,
        costPrice: 520,
        carbonFootprint: 4.5,
      },
      {
        name: "Pure Desi Ghee 500 GM",
        sku: "GHEE-500G",
        category: "Ghee",
        price: 340,
        costPrice: 270,
        carbonFootprint: 2.3,
      },
      {
        name: "Pure Desi Ghee 250 GM",
        sku: "GHEE-250G",
        category: "Ghee",
        price: 180,
        costPrice: 140,
        carbonFootprint: 1.2,
      },
      {
        name: "Pure Desi Ghee 200 GM",
        sku: "GHEE-200G",
        category: "Ghee",
        price: 150,
        costPrice: 120,
        carbonFootprint: 1.0,
      },
      {
        name: "Fresh Buttermilk 500 ML",
        sku: "BUTTER-500ML",
        category: "Buttermilk",
        price: 30,
        costPrice: 18,
        carbonFootprint: 0.3,
      },
      {
        name: "Fresh Buttermilk 200 ML",
        sku: "BUTTER-200ML",
        category: "Buttermilk",
        price: 15,
        costPrice: 9,
        carbonFootprint: 0.15,
      },
    ];

    const products = [];

    for (const item of productData) {
      let product = await Product.findOne({ sku: item.sku });

      const productFields = {
        name: item.name,
        category: item.category,
        price: item.price,
        minStockLevel: 50,
        supplier: supplier._id,
        ecoConfig: {
          carbonFootprint: item.carbonFootprint,
          recyclable: true,
        },
      };

      if (!product) {
        product = await Product.create({
          ...productFields,
          sku: item.sku,
          quantity: 0,
        });
      } else {
        await Product.updateOne({ _id: product._id }, { $set: productFields });
      }

      products.push({
        ...(await Product.findById(product._id)).toObject(),
        costPrice: item.costPrice,
      });
    }

    console.log("6 Ghee & Buttermilk Products Ready!");

    // 4. REMOVE PREVIOUS DEMO SALES AND STOCK LOGS
    await SalesOrder.deleteMany({
      customerName: /^Demo Customer /,
    });

    await StockLog.deleteMany({
      reason: /^Demo Seed/,
    });

    // 5. CREATE PURCHASE ORDER
    let purchase = await PurchaseOrder.findOne({
      supplier: supplier._id,
      createdBy: users.inventory_manager._id,
      "products.product": products[0]._id,
    });

    if (!purchase) {
      const purchaseProducts = products.map((product) => ({
        product: product._id,
        quantity: OPENING_STOCK,
        costPrice: product.costPrice,
      }));

      const purchaseTotal = purchaseProducts.reduce(
        (sum, item) => sum + item.quantity * item.costPrice,
        0,
      );

      purchase = await PurchaseOrder.create({
        supplier: supplier._id,
        products: purchaseProducts,
        totalAmount: purchaseTotal,
        status: "completed",
        createdBy: users.inventory_manager._id,
      });
    }

    // 6. GENERATE 30 SALES ORDERS
    const totalSold = Array(products.length).fill(0);
    const salesOrders = [];

    const customers = [
      "Rahul Sharma",
      "Amit Verma",
      "Priya Enterprises",
      "Sharma General Store",
      "Gupta Dairy",
      "Ankit Traders",
      "Royal Mart",
      "Fresh Basket",
      "Vikas Store",
      "City Supermarket",
    ];

    for (let i = 0; i < SALES_COUNT; i++) {
      const orderProducts = [];

      for (let j = 0; j < products.length; j++) {
        const product = products[j];

        // Different quantities for each sale
        const quantity = ((i + j) % 3) + 1;

        totalSold[j] += quantity;

        orderProducts.push({
          product: product._id,
          quantity,
          sellingPrice: product.price,
        });
      }

      const totalAmount = orderProducts.reduce(
        (sum, item) => sum + item.quantity * item.sellingPrice,
        0,
      );

      salesOrders.push({
        customerName: `Demo Customer ${String(i + 1).padStart(2, "0")} - ${
          customers[i % customers.length]
        }`,
        products: orderProducts,
        totalAmount,
        status: "completed",
        createdBy: users["sales team"]._id,
      });
    }

    await SalesOrder.insertMany(salesOrders);

    // 7. UPDATE ACTUAL STOCK
    for (let i = 0; i < products.length; i++) {
      const remainingStock = OPENING_STOCK - totalSold[i];

      await Product.findByIdAndUpdate(products[i]._id, {
        quantity: remainingStock,
      });

      // Stock IN
      await StockLog.create({
        product: products[i]._id,
        type: "IN",
        quantity: OPENING_STOCK,
        reason: "Demo Seed - Initial Purchase",
        performedBy: users.inventory_manager._id,
      });

      // Stock OUT
      await StockLog.create({
        product: products[i]._id,
        type: "OUT",
        quantity: totalSold[i],
        reason: "Demo Seed - Sales",
        performedBy: users["sales team"]._id,
      });
    }

    // 8. UPDATE SUPPLIER PRODUCTS
    await Supplier.findByIdAndUpdate(supplier._id, {
      $addToSet: {
        suppliedProducts: {
          $each: products.map((product) => product._id),
        },
      },
    });

    // 9. FINAL SUMMARY
    const revenue = salesOrders.reduce(
      (sum, order) => sum + order.totalAmount,
      0,
    );

    console.log("\n========== SEED SUCCESS ==========");
    console.log("Users: 4");
    console.log("Products: 6");
    console.log("Purchase Orders: 1 (if not already seeded)");
    console.log("Sales Orders:", SALES_COUNT);
    console.log("Total Revenue: Rs.", revenue);

    console.log("\n========== LOGIN DETAILS ==========");

    userData.forEach((user) => {
      console.log(`${user.role}: ${user.email} / ${user.password}`);
    });

    console.log("\nAll demo data inserted successfully!");

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("SEED ERROR:", error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedData();
