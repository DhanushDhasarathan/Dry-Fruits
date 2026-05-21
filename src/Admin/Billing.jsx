import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  addDoc,
  runTransaction,
  doc,
} from "firebase/firestore";
import { db } from "../firebase";
import { toast } from "react-hot-toast";
import { ImSpinner8 } from "react-icons/im";
import logo from "/images/Kavi_logo.png";

const Billing = () => {
  const [client, setClient] = useState({
    name: "",
    phone: "",
    gst: "",
    address: "",
  });
  const [selectedProduct, setSelectedProduct] = useState({});
  const [productList, setProductList] = useState([]);
  const [invoiceItems, setInvoiceItems] = useState([]);
  const [gstAmount, setGstAmount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    getDocs(collection(db, "products")).then((snap) => {
      const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setProductList(items);
    });
  }, []);

  // Auto-fill client info if phone exists in delivery history
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (!client.phone || client.phone.length < 5) return;

      const snap = await getDocs(collection(db, "delivery"));
      const deliveries = snap.docs
        .map((doc) => doc.data())
        .filter((entry) => entry.client?.phone === client.phone);

      if (deliveries.length > 0) {
        const latest = deliveries[deliveries.length - 1];
        setClient((prev) => ({
          ...prev,
          name: latest.client.name || "",
          gst: latest.client.gst || "",
          address: latest.client.address || "",
        }));
        toast.success("Client details auto-filled.");
      }
    }, 700); // debounce

    return () => clearTimeout(delayDebounce);
  }, [client.phone]);

  const generateOrderId = async () => {
    const counterRef = doc(db, "metadata", "orderCounter");
    return await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(counterRef);
      let number = 1;
      if (snap.exists()) {
        number = (snap.data().lastOrderNumber || 0) + 1;
      }
      transaction.set(counterRef, { lastOrderNumber: number }, { merge: true });
      return `KDF00${String(number).padStart(3, "0")}`;
    });
  };

  const handleProductSelect = (id) => {
    const product = productList.find((p) => p.productId === id);
    if (!product) return;
    setSelectedProduct({
      id: product.productId,
      firebaseId: product.id,
      name: product.name,
      category: product.category || "",
      weights: product.weights || [],
      quantity: 1,
      weight: "",
      priceMap: product.prices || {},
      gst: 0,
    });
  };

  const addProductToInvoice = () => {
    const isCombo = selectedProduct.category === "Combo";
    if (!selectedProduct.id || (!isCombo && !selectedProduct.weight)) return;

    let price = 0;

    if (isCombo) {
      price =
        selectedProduct.priceMap["combo"] ||
        Object.values(selectedProduct.priceMap)[0] ||
        0;
    } else {
      price = selectedProduct.priceMap[selectedProduct.weight] || 0;
    }

    const total = price * selectedProduct.quantity;
    const gst = parseFloat(selectedProduct.gst || 0);

    const existingIndex = invoiceItems.findIndex(
      (item) =>
        item.id === selectedProduct.id &&
        (isCombo || item.weight === selectedProduct.weight)
    );

    if (existingIndex !== -1) {
      const updatedItems = [...invoiceItems];
      const existingItem = updatedItems[existingIndex];
      const newQuantity = existingItem.quantity + selectedProduct.quantity;
      const newTotal = price * newQuantity;
      const newGst = existingItem.gst + gst;

      updatedItems[existingIndex] = {
        ...existingItem,
        quantity: newQuantity,
        total: newTotal,
        gst: newGst,
      };

      setInvoiceItems(updatedItems);
      setGstAmount((prev) => prev + gst);
    } else {
      setInvoiceItems([
        ...invoiceItems,
        {
          ...selectedProduct,
          price,
          total,
          gst,
          weight: isCombo ? "N/A" : selectedProduct.weight,
        },
      ]);
      setGstAmount((prev) => prev + gst);
    }

    setSelectedProduct({});
  };

  const removeInvoiceItem = (index) => {
    const removedItem = invoiceItems[index];
    setGstAmount((prev) => prev - removedItem.gst);
    const updatedItems = invoiceItems.filter((_, i) => i !== index);
    setInvoiceItems(updatedItems);
  };

  const printInvoice = (
    newOrderId,
    client,
    invoiceItems,
    gstAmount,
    totalAmount
  ) => {
    const printable =
      typeof window !== "undefined"
        ? window.open("", "", "width=800,height=600")
        : null;

    if (printable && printable.document) {
      printable.document.open();
      printable.document.write(`
    <html>
      <head>
        <title>Invoice ${newOrderId}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          td, th { border: 1px solid #ccc; padding: 8px; text-align: center; }
          .header { text-align: center; font-size: 22px; font-weight: bold; margin-bottom: 20px; color: green; }
          .footer { margin-top: 30px; font-style: italic; text-align: center; font-size: 14px; color: #555; }
          img.logo { max-width: 150px; display: block; margin: 0 auto 10px; }
        </style>
      </head>
      <body>
        <img src="${logo}" alt="Logo" class="logo" />
        <div class="header">Kavi's Dry Fruits</div>
        <p><strong>Order ID:</strong> ${newOrderId}</p>
        <p><strong>Client Name:</strong> ${client.name}</p>
        <p><strong>Phone:</strong> ${client.phone}</p>
        ${client.gst ? `<p><strong>GST No:</strong> ${client.gst}</p>` : ""}
        <p><strong>Address:</strong> ${client.address}</p>
        
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Qty</th>
              <th>Weight</th>
              <th>Total</th>
              <th>GST</th>
            </tr>
          </thead>
          <tbody>
            ${invoiceItems
              .map(
                (item) => `
                <tr>
                  <td>${item.name}</td>
                  <td>${item.quantity}</td>
                  <td>${item.weight}</td>
                  <td>₹${item.total.toFixed(2)}</td>
                  <td>₹${item.gst.toFixed(2)}</td>
                </tr>
              `
              )
              .join("")}
          </tbody>
        </table>

        <p><strong>GST Total:</strong> ₹${gstAmount.toFixed(2)}</p>
        <p><strong>Final Amount:</strong> ₹${totalAmount.toFixed(2)}</p>

        <div class="footer">
          Thank you for shopping at Kavi's Dry Fruits. We appreciate your business!
        </div>
      </body>
    </html>
  `);
      printable.document.close();
      printable.focus();
      setTimeout(() => {
        printable.print();
      }, 500);
    } else {
      toast.error("Print window blocked or failed to open.");
    }
  };

  const handleSave = async () => {
    if (!client.name || invoiceItems.length === 0)
      return toast.error("Fill all fields");

    setIsLoading(true);
    try {
      const newOrderId = await generateOrderId();
      const totalAmount = invoiceItems.reduce(
        (acc, i) => acc + i.total + i.gst,
        0
      );
      const data = {
        orderId: newOrderId,
        client,
        items: invoiceItems,
        gstAmount,
        totalAmount,
        date: new Date().toISOString(),
      };
      await addDoc(collection(db, "delivery"), data);

      await Promise.all(
        invoiceItems.map(async (item) => {
          const ref = doc(db, "products", item.firebaseId);
          await runTransaction(db, async (transaction) => {
            const snap = await transaction.get(ref);
            const currentStock = snap.data().stock || 0;
            const isCombo = item.category === "Combo";
            const reduceAmount = isCombo ? item.quantity : item.quantity * 1000;
            const newStock = currentStock - reduceAmount;
            transaction.update(ref, { stock: newStock });
          });
        })
      );

      toast.success("Bill saved successfully!");
      printInvoice(newOrderId, client, invoiceItems, gstAmount, totalAmount);
      setClient({ name: "", phone: "", gst: "", address: "" });
      setInvoiceItems([]);
      setGstAmount(0);
    } catch (error) {
      console.error(error);
      toast.error("Failed to save bill!");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-6 bg-white min-h-screen">
      <h1 className="text-2xl font-bold mb-4 text-green-700">Billing Page</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Client Info */}
        <div className="space-y-2">
          <label>Client Name:</label>
          <input
            className="w-full border p-2 rounded"
            value={client.name}
            onChange={(e) => setClient({ ...client, name: e.target.value })}
          />
          <label>Phone Number:</label>
          <input
            className="w-full border p-2 rounded"
            value={client.phone}
            onChange={(e) => setClient({ ...client, phone: e.target.value })}
          />
          <label>GST Number (optional):</label>
          <input
            className="w-full border p-2 rounded"
            value={client.gst}
            onChange={(e) => setClient({ ...client, gst: e.target.value })}
          />
          <label>Address:</label>
          <textarea
            className="w-full border p-2 rounded"
            value={client.address}
            onChange={(e) => setClient({ ...client, address: e.target.value })}
          ></textarea>
        </div>

        {/* Product Selection */}
        <div className="space-y-2">
          <label>Select Product:</label>
          <select
            className="w-full border p-2 rounded cursor-pointer"
            value={selectedProduct.id || ""}
            onChange={(e) => handleProductSelect(e.target.value)}
          >
            <option value="">-- Select Product ID --</option>
            {productList.map((p) => (
              <option key={p.id} value={p.productId}>
                {p.productId}
              </option>
            ))}
          </select>

          {selectedProduct.name && (
            <div className="space-y-2">
              <label>Product Name:</label>
              <p className="border p-2 rounded bg-gray-100">
                {selectedProduct.name}
              </p>

              <label>Quantity:</label>
              <input
                type="number"
                className="w-full border p-2 rounded"
                value={selectedProduct.quantity || 1}
                min="0"
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    quantity: parseInt(e.target.value),
                  })
                }
              />

              {selectedProduct.category !== "Combo" && (
                <>
                  <label>Weight:</label>
                  <select
                    className="w-full border p-2 rounded"
                    value={selectedProduct.weight || ""}
                    onChange={(e) =>
                      setSelectedProduct({
                        ...selectedProduct,
                        weight: e.target.value,
                      })
                    }
                  >
                    <option value="">-- Select Weight --</option>
                    {selectedProduct.weights.map((w, i) => (
                      <option key={i} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </>
              )}

              <label>GST Amount (₹):</label>
              <input
                type="number"
                min="0"
                className="w-full border p-2 rounded"
                value={selectedProduct.gst || ""}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    gst: parseFloat(e.target.value) || 0,
                  })
                }
              />

              <button
                className="bg-green-600 text-white px-4 py-2 rounded w-full"
                onClick={addProductToInvoice}
              >
                Add Product
              </button>
            </div>
          )}
        </div>
      </div>

      <hr className="my-6" />

      {/* Invoice Table */}
      <h2 className="text-xl font-semibold mb-3">Invoice Items</h2>
      {invoiceItems.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm border">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="p-2 border">Product ID</th>
                <th className="p-2 border">Name</th>
                <th className="p-2 border">Qty</th>
                <th className="p-2 border">Weight</th>
                <th className="p-2 border">Total</th>
                <th className="p-2 border">GST</th>
                <th className="p-2 border text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {invoiceItems.map((item, i) => (
                <tr key={i}>
                  <td className="p-2 border">{item.id}</td>
                  <td className="p-2 border">{item.name}</td>
                  <td className="p-2 border">{item.quantity}</td>
                  <td className="p-2 border">{item.weight}</td>
                  <td className="p-2 border">₹{item.total.toFixed(2)}</td>
                  <td className="p-2 border">₹{item.gst.toFixed(2)}</td>
                  <td className="p-2 border text-center">
                    <button
                      onClick={() => removeInvoiceItem(i)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-gray-500">No items added yet.</p>
      )}

      <div className="mt-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <p className="text-sm font-medium">
            GST Total: ₹{gstAmount.toFixed(2)}
          </p>
          <p className="text-lg font-bold">
            Total Amount: ₹
            {invoiceItems.reduce((a, b) => a + b.total + b.gst, 0).toFixed(2)}
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isLoading}
          className="bg-green-600 flex items-center justify-center gap-2 cursor-pointer text-white px-6 py-2 rounded text-sm w-full md:w-auto"
        >
          {isLoading ? <ImSpinner8 className="animate-spin" /> : "Save & Print"}
        </button>
      </div>
    </div>
  );
};

export default Billing;
