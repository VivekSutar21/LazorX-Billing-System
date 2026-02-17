import axios from "axios";

const API_BASE = "http://localhost:8080/api/v1.0";

const getAuthHeader = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
});

export const addItem = (item) => {
    return axios.post(
        `${API_BASE}/admin/items`,
        item,
        {
            headers: {
                ...getAuthHeader(),
                "Content-Type": "application/json"
            }
        }
    );
};

export const deleteItem = (itemId) => {
    return axios.delete(
        `${API_BASE}/admin/items/${itemId}`,
        {
            headers: getAuthHeader()
        }
    );
};

export const fetchItems = () => {
    return axios.get(
        `${API_BASE}/items`,
        {
            headers: getAuthHeader()
        }
    );
};
