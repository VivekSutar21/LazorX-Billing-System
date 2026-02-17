import './Dashboard.css';
import { useEffect, useState } from "react";
import { fetchDashboardData } from "../../Service/Dashboard.js";
import toast from "react-hot-toast";
import { downloadSalesReport } from "../../Service/Report";


const Dashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);

    const role = localStorage.getItem("role");

    useEffect(() => {
        const loadData = async () => {
            try {
                const response = await fetchDashboardData();
                setData(response.data);
            } catch (error) {
                console.error(error);
                toast.error("Unable to view the data");
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const downloadReport = async () => {
    try {
        setDownloading(true);

        const response = await downloadSalesReport();

        const url = window.URL.createObjectURL(
            new Blob([response.data], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            })
        );

        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", "sales_report.xlsx");
        document.body.appendChild(link);
        link.click();
        link.remove();

        window.URL.revokeObjectURL(url);

        toast.success("Report downloaded successfully");

    } catch (error) {
        console.error(error);
        toast.error("Failed to download report");
    } finally {
        setDownloading(false);
    }
};


    if (loading) {
        return <div className="dashboard-loading">Loading dashboard...</div>;
    }

    if (!data) {
        return <div className="dashboard-error">Failed to load dashboard data...</div>;
    }

    console.log("User from localStorage:", role);

    return (
        <div className="dashboard-wrapper">
            <div className="dashboard-container">

                {/* ===== HEADER ===== */}
                <div className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">Dashboard Overview</h1>
                        <p className="dashboard-subtitle">
                            recent transactions
                        </p>
                        {/* <p className='text-white'>Role: {role}</p> */}

                    </div>

                    {/* ===== ADMIN REPORT BUTTON ===== */}
                    {role === "ROLE_ADMIN" && (
                        <button
                            className="report-btn"
                            onClick={downloadReport}
                            disabled={downloading}
                        >
                            {downloading ? "Generating..." : "Download Sales Report"}
                        </button>
                    )}
                </div>

                {/* ===== STATS PANEL ===== */}
                <div className="stats-panel">

                    <div className="stat-card">
                        <div className="stat-icon">
                            <i className="bi bi-currency-rupee"></i>
                        </div>
                        <div className="stat-content">
                            <h3>Today's Sales</h3>
                            <p>₹{data.todaySales.toFixed(2)}</p>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon">
                            <i className="bi bi-cart-check"></i>
                        </div>
                        <div className="stat-content">
                            <h3>Today's Orders</h3>
                            <p>{data.todayOrderCount}</p>
                        </div>
                    </div>

                </div>

                {/* ===== RECENT ORDERS ===== */}
                <div className="recent-orders-card">
                    <h3 className="recent-orders-title">
                        <i className="bi bi-clock-history"></i>
                        Recent Orders
                    </h3>

                    <div className="orders-table-container">
                        <table className="orders-table">
                            <thead>
                                <tr>
                                    <th>Order Id</th>
                                    <th>Customer</th>
                                    <th>Amount</th>
                                    <th>Payment</th>
                                    <th>Status</th>
                                    <th>Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.recentOrders.map((order) => (
                                    <tr key={order.orderId}>
                                        <td>{order.orderId.substring(0, 8)}...</td>
                                        <td>{order.customerName}</td>
                                        <td>₹{order.grandTotal.toFixed(2)}</td>
                                        <td>
                                            <span className={`payment-method ${order.paymentMethod.toLowerCase()}`}>
                                                {order.paymentMethod}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`status-badge status-${order.paymentDetails.status.toLowerCase()}`}>
                                                {order.paymentDetails.status}
                                            </span>
                                        </td>
                                        <td>
                                            {new Date(order.createdAt).toLocaleDateString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Dashboard;
