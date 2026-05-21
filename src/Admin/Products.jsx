import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  doc,
} from "firebase/firestore";
import { toast } from "react-hot-toast";
import { FaEdit, FaTrash, FaArrowRight } from "react-icons/fa";
import imageCompression from "browser-image-compression";
import { Link, useNavigate } from "react-router-dom";

const initialProduct = () => ({
  productId: "",
  name: "",
  category: "",
  images: [],
  rating: 0,
  offer: 0,
  description: "",
  stock: 0,
  health_benefits: [],
  weights: [],
  prices: {},
  combos: [],
  type: "",
});

const categories = [
  "Select Category",
  "Nuts",
  "Dryfruits",
  "Dates",
  "Raisins",
  "Driedfruits",
  "Seeds",
  "Combo",
];

const AddProductList = () => {
  const [mode, setMode] = useState("product");
  const [product, setProduct] = useState(initialProduct());
  const [productList, setProductList] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [movedIds, setMovedIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate()

  const fetchProducts = async () => {
    try {
      const firestoreSnapshot = await getDocs(collection(db, "products"));
      const firestoreProducts = firestoreSnapshot.docs.map((doc) => ({
        id: doc.id,
        source: "firebase",
        ...doc.data(),
      }));

      const response = await fetch("/DryFruitsProductData.json");
      const localProductsRaw = await response.json();
      const localProducts = localProductsRaw.map((p, i) => ({
        ...p,
        id: `json_${i}`,
        source: "json",
      }));

      setProductList(firestoreProducts);
    } catch (error) {
      console.error("Error loading products:", error);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleChange = (e) =>
    setProduct({ ...product, [e.target.name]: e.target.value });

  const handleArrayChange = (e, key) =>
    setProduct({ ...product, [key]: e.target.value.split(",") });

  const handleWeightsAndPrices = (e) => {
    const weights = e.target.value.split(",").map((w) => w.trim());
    const prices = {};
    weights.forEach((w) => (prices[w] = 0));
    setProduct({ ...product, weights, prices });
  };

  const handlePriceChange = (weight, price) => {
    setProduct((prev) => ({
      ...prev,
      prices: { ...prev.prices, [weight]: parseFloat(price) },
    }));
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files).slice(0, 4);

    try {
      const compressedFiles = await Promise.all(
        files.map((file) =>
          imageCompression(file, {
            maxSizeMB: 0.2,
            maxWidthOrHeight: 800,
            useWebWorker: true,
          })
        )
      );

      const base64Images = await Promise.all(
        compressedFiles.map(
          (file) =>
            new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result);
              reader.onerror = reject;
              reader.readAsDataURL(file);
            })
        )
      );

      setProduct((prev) => ({ ...prev, images: base64Images }));
      toast.success("Images uploaded & compressed!");
    } catch (error) {
      console.error("Image upload error:", error);
      toast.error("Failed to compress or upload images.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true); 
    try {
      const formattedStock =
        mode === "combo"
          ? parseInt(product.stock || 0)
          : parseInt(product.stock || 0) * 1000;

      if (editingId) {
        await updateDoc(doc(db, "products", editingId), {
          ...product,
          stock: formattedStock,
        });
        toast.success(`${mode === "combo" ? "Combo" : "Product"} updated!`);
        setEditingId(null);
      } else {
        const snapshot = await getDocs(collection(db, "products"));
        const count = snapshot.size;
        const prefix = mode === "combo" ? "KPC" : "KP";
        const productId = `${prefix}${(count + 1).toString().padStart(3, "0")}`;
        const newProduct = {
          ...product,
          productId,
          stock: formattedStock,
        };
        await addDoc(collection(db, "products"), newProduct);
        toast.success(`${mode === "combo" ? "Combo" : "Product"} added!`);
      }

      setProduct(initialProduct());
      fetchProducts();
    } catch (err) {
      console.error(err);
      toast.error("Failed to submit!");
    }
    setSubmitting(false); // stop loading
  };

  const handleEdit = (product) => {
    const isCombo = product.combos?.length > 0;
    setMode(isCombo ? "combo" : "product");
    setProduct({
      ...product,
      stock: isCombo ? product.stock || 0 : (product.stock || 0) / 1000,
    });
    setEditingId(product.id);
    window.scrollTo(0, 0);
    navigate("#movetop")
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure?")) return;
    try {
      await deleteDoc(doc(db, "products", id));
      toast.success("Deleted!");
      fetchProducts();
    } catch {
      toast.error("Failed to delete!");
    }
  };

  const handleMoveToFirebase = async (productData) => {
    try {
      const { id, source, ...newProduct } = productData;
      const snapshot = await getDocs(collection(db, "products"));
      const firebaseProducts = snapshot.docs.map((doc) => doc.data());

      const isDuplicate = firebaseProducts.some(
        (p) =>
          p.name?.toLowerCase() === newProduct.name.toLowerCase() &&
          p.category?.toLowerCase() === newProduct.category.toLowerCase()
      );
      if (isDuplicate) return toast.error("Already exists in Firebase!");

      const prefix = newProduct.combos?.length > 0 ? "KPC" : "KP";
      const productId = `${prefix}${(snapshot.size + 1)
        .toString()
        .padStart(3, "0")}`;

      await addDoc(collection(db, "products"), {
        ...newProduct,
        stock:
          newProduct.combos?.length > 0
            ? parseInt(newProduct.stock || 0)
            : parseInt(newProduct.stock || 0) * 1000,
        productId,
      });

      toast.success("Moved to Firebase!");
      setMovedIds((prev) => [...prev, id]);
      fetchProducts();
    } catch (err) {
      console.error(err);
      toast.error("Failed to move.");
    }
  };

  return (
    <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="flex flex-wrap gap-4 mb-6">
        <button
          onClick={() => {
            setMode("product");
            setProduct(initialProduct());
            setEditingId(null);
          }}
          className={`px-4 py-2 rounded font-semibold cursor-pointer ${
            mode === "product" ? "bg-green-600 text-white" : "bg-gray-200"
          }`}
        >
          Add Regular Product
        </button>
        <button
          onClick={() => {
            setMode("combo");
            setProduct({ ...initialProduct(), combos: [], type: "" });
            setEditingId(null);
          }}
          className={`px-4 py-2 rounded font-semibold cursor-pointer ${
            mode === "combo" ? "bg-green-600 text-white" : "bg-gray-200"
          }`}
        >
          Add Combo Product
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 bg-white p-6 shadow rounded"
      >
        {/* Product Type Title */}
        <h2 id="movetop" className="text-xl font-semibold border-b pb-2">
          {editingId ? "Edit" : "Add"} {mode === "combo" ? "Combo" : "Product"}
        </h2>

        {/* Product Info */}
        <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <legend className="text-md font-semibold col-span-full mb-1">
            Basic Information
          </legend>

          <input
            name="name"
            value={product.name}
            onChange={handleChange}
            placeholder="Product Name"
            className="border p-3 rounded"
            required
          />

          <select
            name="category"
            value={product.category}
            onChange={handleChange}
            className="border p-3 rounded cursor-pointer"
            required
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <input
            name="stock"
            type="number"
            min="0"
            value={product.stock}
            onChange={handleChange}
            placeholder={
              mode === "combo" ? "Stock Count (pcs)" : "Stock Quantity (kg)"
            }
            className="border p-3 rounded"
          />
          <input
            name="rating"
            type="number"
             min="0"
            step="0.1"
            value={product.rating}
            onChange={handleChange}
            placeholder="Rating"
            className="border p-3 rounded"
          />
          <input
            name="offer"
            type="number"
             min="0"
            value={product.offer}
            onChange={handleChange}
            placeholder="Offer %"
            className="border p-3 rounded"
          />
        </fieldset>

        {/* Description */}
        <div>
          <label className="block font-semibold mb-1">
            Product Description
          </label>
          <textarea
            name="description"
            value={product.description}
            onChange={handleChange}
            placeholder="Description"
            className="border p-3 rounded w-full"
            rows={3}
          />
        </div>

        {/* Image Upload */}
        <div>
          <label className="block font-semibold mb-1">
            Product Images (max 4)
          </label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageUpload}
            className="cursor-pointer border p-2 w-full"
          />
          {product.images.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {product.images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt="preview"
                  className="w-16 h-16 object-cover rounded border"
                />
              ))}
            </div>
          )}
        </div>

        {/* Benefits & Weights */}
        <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <legend className="text-md font-semibold col-span-full mb-1">
            Nutrition & Weights
          </legend>

          <input
            value={product.health_benefits.join(",")}
            onChange={(e) => handleArrayChange(e, "health_benefits")}
            placeholder="Health Benefits (comma separated)"
            className="border p-3 rounded"
          />

          <input
            onChange={handleWeightsAndPrices}
            placeholder="Weights (comma separated)"
            className="border p-3 rounded"
          />
        </fieldset>

        {/* Price Inputs */}
        {product.weights.length > 0 && (
          <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <legend className="text-md font-semibold col-span-full mb-1">
              Set Prices
            </legend>

            {product.weights.map((w, i) => (
              <input
                key={i}
                type="number"
                 min="0"
                value={product.prices[w] || ""}
                onChange={(e) => handlePriceChange(w, e.target.value)}
                placeholder={`Price for ${w}`}
                className="border p-3 rounded"
              />
            ))}
          </fieldset>
        )}

        {/* Combo-specific Inputs */}
        {mode === "combo" && (
          <fieldset className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <legend className="text-md font-semibold col-span-full mb-1">
              Combo Details
            </legend>
            <input
              value={product.combos?.join(",")}
              onChange={(e) => handleArrayChange(e, "combos")}
              placeholder="Combo Items (comma separated)"
              className="border p-3 rounded col-span-1 md:col-span-2"
            />
            <input
              name="type"
              value={product.type}
              onChange={handleChange}
              placeholder="Type (e.g. Festive, Gift)"
              className="border p-3 rounded col-span-1 md:col-span-2"
            />
          </fieldset>
        )}

        {/* Submit Button */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={submitting}
            className={`${
              submitting ? "bg-gray-400 cursor-not-allowed" : "bg-green-600"
            } text-white py-3 px-6 rounded font-semibold w-full flex justify-center items-center gap-2`}
          >
            {submitting ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8z"
                  />
                </svg>
                Processing...
              </>
            ) : editingId ? (
              "Update Product"
            ) : (
              "Add Product"
            )}
          </button>
        </div>
      </form>

      {/* Product Table */}
      <div className="bg-white shadow rounded mt-5 p-4">
        <h2 className="text-xl font-semibold mb-4">All Products</h2>
        {productList.length === 0 ? (
          <p>No products found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-200">
                <tr>
                  <th className="p-2 text-left">ID</th>
                  <th className="p-2 text-left">Name</th>
                  <th className="p-2 text-left">Category</th>
                  <th className="p-2 text-left">Stock</th>
                  <th className="p-2 text-left">Images</th>
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {productList.map((p) => (
                  <tr key={p.id} className="border-t">
                    <td className="p-2">{p.productId || "-"}</td>
                    <td className="p-2">{p.name}</td>
                    <td className="p-2">{p.category}</td>
                    <td className="p-2">
                      {p.combos?.length > 0
                        ? ` ${p.stock || 0} pcs`
                        : `${(p.stock || 0) / 1000} kg`}
                    </td>
                    <td className="p-2">
                      <div className="flex gap-1">
                        {p.images?.slice(0, 2).map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt=""
                            className="w-8 h-8 object-cover rounded"
                          />
                        ))}
                      </div>
                    </td>
                    <td className="p-2 flex gap-2">
                      <button
                        onClick={() => handleEdit(p)}
                        className="bg-yellow-500 text-white px-2 py-1 rounded cursor-pointer"
                      >
                        <FaEdit />
                      </button>
                      {p.source === "firebase" && (
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="bg-red-500 text-white px-2 py-1 rounded cursor-pointer"
                        >
                          <FaTrash />
                        </button>
                      )}
                      {p.source === "json" &&
                        (movedIds.includes(p.id) ? (
                          <span className="text-xs bg-gray-300 px-2 py-1 rounded cursor-pointer">
                            Moved
                          </span>
                        ) : (
                          <button
                            onClick={() => handleMoveToFirebase(p)}
                            className="bg-green-500 text-white px-2 py-1 rounded flex items-center gap-1 cursor-not-allowed"
                          >
                            <FaArrowRight /> Move
                          </button>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AddProductList;
