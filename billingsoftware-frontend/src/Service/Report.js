import axios from "axios";

export const downloadSalesReport = async () => {
    return await axios.get(
        "/api/v1.0/reports/sales",
        {
            responseType: "blob",
            headers: {
                Authorization: `Bearer ${localStorage.getItem("token")}`
            }
        }
    );
};
