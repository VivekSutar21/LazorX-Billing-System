import './CartSummary.css';
import { useContext, useState } from "react";
import { AppContext } from "../../context/AppContext.jsx";
import ReceiptPopup from "../ReceiptPopup/ReceiptPopup.jsx";
import { createOrder, deleteOrder } from "../../Service/OrderService.js";
import { createRazorpayOrder, verifyPayment } from "../../Service/PaymentService.js";
import { AppConstants } from "../../util/constants.js";
import toast from "react-hot-toast";

const CartSummary = ({ customerName, mobileNumber, setMobileNumber, setCustomerName }) => {
    const { cartItems, clearCart } = useContext(AppContext);

    const [isProcessing, setIsProcessing] = useState(false);
    const [orderDetails, setOrderDetails] = useState(null);
    const [showPopup, setShowPopup] = useState(false);

    // Calculate totals
    const totalAmount = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
    const tax = totalAmount * 0.01;
    const grandTotal = totalAmount + tax;

    /* -------------------- Helper Functions -------------------- */

    // Clear customer info and cart
    const clearAll = () => {
        setCustomerName("");
        setMobileNumber("");
        clearCart();
    };

    // Show receipt popup
    const placeOrder = () => {
        setShowPopup(true);
        clearAll();
    };

    // Print receipt
    const handlePrintReceipt = () => window.print();

    // Load Razorpay script dynamically
    const loadRazorpayScript = () => new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

    // Delete order on failure
    const deleteOrderOnFailure = async (orderId) => {
        try {
            await deleteOrder(orderId);
        } catch (error) {
            console.error(error);
            toast.error("Something went wrong");
        }
    };

    /* -------------------- Payment Handlers -------------------- */

    const completePayment = async (paymentMode) => {
        // Validate customer info
        if (!customerName || !mobileNumber) {
            toast.error("Please enter customer details");
            return;
        }

        // Validate cart items
        if (cartItems.length === 0) {
            toast.error("Your cart is empty");
            return;
        }

        // Prepare order data
        const orderData = {
            customerName,
            phoneNumber: mobileNumber,
            cartItems,
            subtotal: totalAmount,
            tax,
            grandTotal,
            paymentMethod: paymentMode.toUpperCase()
        };

        setIsProcessing(true);

        try {
            const response = await createOrder(orderData);
            const savedData = response.data;

            if (response.status === 201 && paymentMode === "cash") {
                toast.success("Cash received");
                setOrderDetails(savedData);

            } else if (response.status === 201 && paymentMode === "upi") {
                const razorpayLoaded = await loadRazorpayScript();
                if (!razorpayLoaded) {
                    toast.error("Unable to load Razorpay");
                    await deleteOrderOnFailure(savedData.orderId);
                    return;
                }

                await openRazorpay(savedData);
            }

        } catch (error) {
            console.error(error);
            toast.error("Payment processing failed");
        } finally {
            setIsProcessing(false);
        }
    };

    // Razorpay payment
    const openRazorpay = async (savedOrder) => {
        const razorpayResponse = await createRazorpayOrder({ amount: grandTotal, currency: "INR" });

        const options = {
            key: AppConstants.RAZORPAY_KEY_ID,
            amount: razorpayResponse.data.amount,
            currency: razorpayResponse.data.currency,
            order_id: razorpayResponse.data.id,
            name: "My Retail Shop",
            description: "Order payment",
            handler: async (response) => verifyPaymentHandler(response, savedOrder),
            prefill: { name: customerName, contact: mobileNumber },
            theme: { color: "#3399cc" },
            modal: {
                ondismiss: async () => {
                    await deleteOrderOnFailure(savedOrder.orderId);
                    toast.error("Payment cancelled");
                }
            }
        };

        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", async (response) => {
            await deleteOrderOnFailure(savedOrder.orderId);
            toast.error("Payment failed");
            console.error(response.error.description);
        });

        rzp.open();
    };

    // Verify payment success
    const verifyPaymentHandler = async (response, savedOrder) => {
        const paymentData = {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
            orderId: savedOrder.orderId
        };

        try {
            const paymentResponse = await verifyPayment(paymentData);
            if (paymentResponse.status === 200) {
                toast.success("Payment successful");
                setOrderDetails({
                    ...savedOrder,
                    paymentDetails: {
                        razorpayOrderId: response.razorpay_order_id,
                        razorpayPaymentId: response.razorpay_payment_id,
                        razorpaySignature: response.razorpay_signature
                    }
                });
            } else {
                toast.error("Payment processing failed");
            }
        } catch (error) {
            console.error(error);
            toast.error("Payment failed");
        }
    };

    /* -------------------- JSX -------------------- */

    return (
        <div className="mt-2">
            {/* Summary Details */}
            <div className="cart-summary-details">
                <div className="d-flex justify-content-between mb-2">
                    <span className="text-light">Item:</span>
                    <span className="text-light">₹{totalAmount.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between mb-2">
                    <span className="text-light">Tax (1%):</span>
                    <span className="text-light">₹{tax.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between mb-4">
                    <span className="text-light">Total:</span>
                    <span className="text-light">₹{grandTotal.toFixed(2)}</span>
                </div>
            </div>

            {/* Payment Buttons */}
            <div className="d-flex gap-3">
                <button
                    className="btn btn-success flex-grow-1"
                    onClick={() => completePayment("cash")}
                    disabled={isProcessing}
                >
                    {isProcessing ? "Processing..." : "Cash"}
                </button>

                <button
                    className="btn btn-primary flex-grow-1"
                    onClick={() => completePayment("upi")}
                    disabled={isProcessing}
                >
                    {isProcessing ? "Processing..." : "UPI"}
                </button>
            </div>

            {/* Place Order Button */}
            <div className="d-flex gap-3 mt-3">
                <button
                    className="btn btn-warning flex-grow-1"
                    onClick={placeOrder}
                    disabled={isProcessing || !orderDetails}
                >
                    Place Order
                </button>
            </div>

            {/* Receipt Popup */}
            {showPopup && orderDetails && (
                <ReceiptPopup
                    orderDetails={{
                        ...orderDetails,
                        razorpayOrderId: orderDetails.paymentDetails?.razorpayOrderId,
                        razorpayPaymentId: orderDetails.paymentDetails?.razorpayPaymentId,
                    }}
                    onClose={() => setShowPopup(false)}
                    onPrint={handlePrintReceipt}
                />
            )}
        </div>
    );
};

export default CartSummary;
