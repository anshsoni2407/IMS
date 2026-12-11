import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { Plus, FileText, ShoppingCart, Check, X, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import DataLoading from '../components/DataLoading';

const Purchases = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        supplier: '',
        products: [{ product: '', quantity: 1, costPrice: 0 }],
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [ordersRes, suppliersRes, productsRes] = await Promise.all([
                API.get('/orders/purchase'),
                API.get('/suppliers'),
                API.get('/products')
            ]);
            setOrders(ordersRes.data);
            setSuppliers(suppliersRes.data);
            setProducts(productsRes.data);
        } catch (error) {
            console.error("Failed to fetch data", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateOrder = async (e) => {
        e.preventDefault();
        try {
            const validProducts = formData.products.filter(p => p.product && p.quantity > 0);
            if (validProducts.length === 0) {
                alert('Please add at least one product');
                return;
            }

            const totalAmount = validProducts.reduce((acc, item) => acc + (item.quantity * item.costPrice), 0);
            await API.post('/orders/purchase', { ...formData, products: validProducts, totalAmount });
            setIsModalOpen(false);
            fetchData();
            setFormData({ supplier: '', products: [{ product: '', quantity: 1, costPrice: 0 }] });
        } catch (error) {
            alert('Failed to create order');
        }
    };

    const addProductRow = () => {
        setFormData({
            ...formData,
            products: [...formData.products, { product: '', quantity: 1, costPrice: 0 }]
        });
    };

    const removeProductRow = (index) => {
        if (formData.products.length > 1) {
            const newProducts = formData.products.filter((_, i) => i !== index);
            setFormData({ ...formData, products: newProducts });
        }
    };

    const handleActivateOrder = async (id) => {
        if (!window.confirm('Mark this order as received and update stock?')) return;
        try {
            await API.put(`/orders/purchase/status/${id}`, { status: 'completed' });
            alert('Order activated successfully! Stock has been updated.');
            navigate('/dashboard'); // Take user to dashboard to see the updated stats
        } catch (error) {
            console.error("Activation failed:", error);
            const errorMsg = error.response?.data?.message || error.message || 'Failed to activate order';
            alert(errorMsg);
        }
    };

    const handleDeleteOrder = async (id) => {
        if (!window.confirm('Are you sure you want to delete this purchase order?')) return;
        try {
            await API.delete(`/orders/purchase/${id}`);
            alert('Purchase order deleted successfully');
            fetchData();
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to delete purchase order');
        }
    };

    const handleProductChange = (index, field, value) => {
        const newProducts = [...formData.products];
        newProducts[index][field] = value;

        // Auto-set cost price if product selected
        if (field === 'product') {
            const prod = products.find(p => p._id === value);
            if (prod) newProducts[index].costPrice = prod.price;
        }

        setFormData({ ...formData, products: newProducts });
    };

    const downloadInvoice = async (id) => {
        try {
            const response = await API.get(`/orders/invoice/purchase/${id}`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `invoice-${id}.pdf`);
            document.body.appendChild(link);
            link.click();
        } catch (error) {
            console.error("Failed to download invoice", error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Purchase Orders</h1>
                    <p className="text-gray-500 dark:text-gray-400">Manage stock replenishment</p>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
                >
                    <Plus size={20} />
                    <span>New Order</span>
                </button>
            </div>

            <div className="min-w-0 bg-white dark:bg-dark-card rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600 dark:text-gray-300">
                    <thead className="bg-gray-50 dark:bg-gray-800 text-xs uppercase font-medium">
                        <tr>
                            <th className="px-6 py-4">Order ID</th>
                            <th className="px-6 py-4">Supplier</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Total</th>
                            <th className="px-6 py-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {isLoading ? (
                            <tr><td colSpan="5"><DataLoading message="Loading purchase orders..." /></td></tr>
                        ) : orders.length === 0 ? (
                            <tr><td colSpan="5" className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">No purchase orders yet. Create one to get started.</td></tr>
                        ) : null}
                        {orders.map((order) => (
                            <tr key={order._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                <td className="px-6 py-4 font-mono text-xs">{order._id.substring(0, 8)}...</td>
                                <td className="px-6 py-4">{order.supplier?.name}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${order.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                                        order.status === 'pending' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                            'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                        }`}>
                                        {order.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4">₹{order.totalAmount.toLocaleString()}</td>
                                <td className="px-6 py-4">
                                    <div className="flex space-x-3">
                                        <button onClick={() => downloadInvoice(order._id)} className="text-primary-600 hover:text-primary-800 dark:text-primary-400" title="Download Invoice">
                                            <FileText size={18} />
                                        </button>
                                        {['admin', 'inventory_manager', 'inventory_managerr', 'manager'].includes(user?.role?.toLowerCase()?.trim()) && order.status === 'pending' && (
                                            <button
                                                onClick={() => handleActivateOrder(order._id)}
                                                className="text-green-600 hover:text-green-800 dark:text-green-400"
                                                title="Activate Order (Update Stock)"
                                            >
                                                <Check size={18} />
                                            </button>
                                        )}
                                        {['admin', 'inventory_manager', 'inventory_managerr', 'manager'].includes(user?.role?.toLowerCase()?.trim()) && (
                                            <button
                                                onClick={() => handleDeleteOrder(order._id)}
                                                className="text-red-600 hover:text-red-800 dark:text-red-400"
                                                title="Delete Purchase Order"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        )}
                                    </div>

                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                </div>
            </div>

            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 backdrop-blur-sm sm:p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="max-h-[calc(100dvh-1rem)] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6 dark:bg-dark-card"
                        >
                            <h3 className="text-xl font-bold mb-6 dark:text-white">Create Purchase Order</h3>
                            <form onSubmit={handleCreateOrder} className="space-y-4">
                                <select
                                    className="w-full p-3 rounded-lg border dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                                    value={formData.supplier}
                                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                                    required
                                >
                                    <option value="">Select Supplier</option>
                                    {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                </select>

                                <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                                    <div className="flex justify-between items-center mb-2">
                                        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">Items</h4>
                                        <button
                                            type="button"
                                            onClick={addProductRow}
                                            className="text-xs bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 px-2 py-1 rounded hover:bg-primary-100 transition"
                                        >
                                            + Add Item
                                        </button>
                                    </div>
                                    {formData.products.map((item, index) => (
                                        <div key={index} className="grid grid-cols-2 items-start gap-2 rounded-lg bg-gray-50 p-2 dark:bg-gray-800/50 sm:grid-cols-[minmax(0,1fr)_5rem_6rem_auto]">
                                            <div className="col-span-2 min-w-0 sm:col-span-1">
                                                <select
                                                    className="w-full p-2 text-sm rounded-lg border dark:bg-gray-800 dark:text-white"
                                                    value={item.product}
                                                    onChange={(e) => handleProductChange(index, 'product', e.target.value)}
                                                    required
                                                >
                                                    <option value="">Select Product</option>
                                                    {products.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                                                </select>
                                            </div>
                                            <div className="w-full sm:w-20">
                                                <input
                                                    type="number"
                                                    className="w-full p-2 text-sm rounded-lg border dark:bg-gray-800 dark:text-white"
                                                    placeholder="Qty"
                                                    value={item.quantity}
                                                    onChange={(e) => handleProductChange(index, 'quantity', parseInt(e.target.value))}
                                                    required
                                                    min="1"
                                                />
                                            </div>
                                            <div className="w-full sm:w-24">
                                                <input
                                                    type="number"
                                                    className="w-full p-2 text-sm rounded-lg border dark:bg-gray-800 dark:text-white"
                                                    placeholder="Cost"
                                                    value={item.costPrice}
                                                    onChange={(e) => handleProductChange(index, 'costPrice', parseFloat(e.target.value))}
                                                    required
                                                />
                                            </div>
                                            {formData.products.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeProductRow(index)}
                                                    className="col-span-2 justify-self-end rounded-lg p-2 text-red-500 transition hover:bg-red-50 dark:hover:bg-red-900/20 sm:col-span-1 sm:justify-self-auto"
                                                >
                                                    <X size={16} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <div className="border-t dark:border-gray-700 pt-4 mt-4">
                                    <div className="flex justify-between items-center text-lg font-bold dark:text-white">
                                        <span>Total Amount:</span>
                                        <span>₹{formData.products.reduce((acc, item) => acc + (item.quantity * (item.costPrice || 0)), 0).toLocaleString()}</span>
                                    </div>
                                </div>

                                <div className="flex justify-end space-x-3 pt-4">
                                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg dark:text-gray-300">Cancel</button>
                                    <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg">Create Order</button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Purchases;
