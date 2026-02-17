import { useContext, useState } from "react";
import { AppContext } from "../../context/AppContext.jsx";
import toast from "react-hot-toast";
import { addItem } from "../../Service/ItemService.js";

const ItemForm = () => {

    const { categories, setItemsData, itemsData, setCategories } =
        useContext(AppContext);

    const [loading, setLoading] = useState(false);

    const [data, setData] = useState({
        name: "",
        categoryId: "",
        price: "",
        description: "",
    });

    const onChangeHandler = (e) => {
        const { name, value } = e.target;
        setData(prev => ({ ...prev, [name]: value }));
    };

    const onSubmitHandler = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {

            const response = await addItem(data); // Pure JSON now

            if (response.status === 201) {

                setItemsData([...itemsData, response.data]);

                // Update category item count
                setCategories(prevCategories =>
                    prevCategories.map(category =>
                        category.categoryId === data.categoryId
                            ? { ...category, items: category.items + 1 }
                            : category
                    )
                );

                toast.success("Item added");

                setData({
                    name: "",
                    description: "",
                    price: "",
                    categoryId: "",
                });

            } else {
                toast.error("Unable to add item");
            }

        } catch (error) {
            console.error(error);
            toast.error("Unable to add item");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="item-form-container">

            <div className="form-card">

                <h3 className="form-title">Add Item</h3>

                <form onSubmit={onSubmitHandler}>

                    {/* Name */}
                    <div className="form-group">
                        <label>Name</label>
                        <input
                            type="text"
                            name="name"
                            placeholder="Item Name"
                            value={data.name}
                            onChange={onChangeHandler}
                            required
                        />
                    </div>

                    {/* Category */}
                    <div className="form-group">
                        <label>Category</label>
                        <select
                            name="categoryId"
                            value={data.categoryId}
                            onChange={onChangeHandler}
                            required
                        >
                            <option value="">-- SELECT CATEGORY --</option>
                            {categories.map((category) => (
                                <option
                                    key={category.categoryId}
                                    value={category.categoryId}
                                >
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Price */}
                    <div className="form-group">
                        <label>Price</label>
                        <input
                            type="number"
                            name="price"
                            placeholder="₹200.00"
                            value={data.price}
                            onChange={onChangeHandler}
                            required
                        />
                    </div>

                    {/* Description */}
                    <div className="form-group">
                        <label>Description</label>
                        <textarea
                            rows="4"
                            name="description"
                            placeholder="Write content here..."
                            value={data.description}
                            onChange={onChangeHandler}
                        />
                    </div>

                    <button
                        type="submit"
                        className="primary-btn w-100"
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Save"}
                    </button>

                </form>
            </div>

        </div>
    );
};

export default ItemForm;
