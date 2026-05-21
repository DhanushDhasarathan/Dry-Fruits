import React, { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { FaPrint } from "react-icons/fa";
import logo from "/images/Kavi_logo.png"; // Make sure this is imported correctly

const Delivery = () => {
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [filterType, setFilterType] = useState("all");

  useEffect(() => {
    const fetchDeliveredOrders = async () => {
      const snapshot = await getDocs(collection(db, "delivery"));
      const deliveries = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setDeliveredOrders(deliveries);
    };
    fetchDeliveredOrders();
  }, []);

  const handlePrint = (order) => {
    if (!order) return;

    const address = order.shippingAddress || order.client || {};
    const items = order.cartItems || order.items || [];

    const itemsList = items
      .map(
        (item) => `
      <tr>
  <td>${item.name || "-"}</td>
  <td>${item.qty || item.quantity || 1}</td>
  <td>${item.weight || item.selectedWeight || "-"}</td>
  <td>₹0.00</td>
  <td>₹${((item.price || 0) * (item.qty || item.quantity || 1)).toFixed(2)}</td>
  
</tr>`
      )
      .join("");

    const gstTotal = 0;
    const shipping = order.shippingCharge ||0;
    const finalAmount = order.totalAmount || 0;
    const deliveryDate = new Date(
      order.deliveryDate || order.date
    ).toLocaleString();

    const printWindow = window.open("", "_blank", "width=800,height=700");
    if (!printWindow) {
      alert("Please allow pop-ups to print the invoice.");
      return;
    }

    const htmlContent = `
    <html>
      <head>
        <title>Invoice ${order.orderId}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 30px;
            color: #000;
          }
          h2 {
            text-align: center;
            color: green;
            margin-bottom: 20px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          th, td {
            border: 1px solid #ccc;
            padding: 8px;
            text-align: center;
            font-size: 14px;
          }
          th {
            background-color: #f0f0f0;
          }
          .summary {
            margin-top: 20px;
            font-size: 16px;
          }
          .summary p {
            margin: 4px 0;
          }
          .note {
            position: absolute;
            bottom: 20px;
            left:14%;
            margin-top: 30px;
            font-style: italic;
            color: #555;
            text-align: center;
          }
          .info {
            margin-bottom: 10px;
          }
          .info p {
            margin: 3px 0;
          }
          .top-header {
            text-align: right;
            font-size: 12px;
            margin-bottom: 5px;
          }
          img.logo {
            max-width: 150px;
            display: block;
            margin: 0 auto 10px;
          }
        </style>
      </head>
      <body>
        <img src="${logo}" alt="Logo" class="logo" />
        <div class="top-header">${deliveryDate}</div>
        <h2>Kavi's Dry Fruits</h2>

        <div class="info">
          <p><strong>Order ID:</strong> ${order.orderId}</p>
          <p><strong>Client Name:</strong> ${
            address.fullname || order.client?.name
          }</p>
          <p><strong>Phone:</strong> ${
            address.contact || order.client?.phone
          }</p>
          <p><strong>Address:</strong> ${address.street || ""}, ${
      address.city || ""
    }, ${address.state || ""} - ${address.zip || ""}, ${
      address.country || ""
    }</p>
        </div>

        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Qty</th>
              <th>Weight</th>
              <th>GST</th>
              <th>Total</th>
              
            </tr>
          </thead>
          <tbody>
            ${itemsList}
          </tbody>
        </table>

        <div class="summary">
          <p><strong>GST Total:</strong> ₹${gstTotal.toFixed(2)}</p>
          <p><strong>ShippingCharge:</strong> ₹${shipping.toFixed(2)}</p>
          <p><strong>Final Amount:</strong> ₹${finalAmount.toFixed(2)}</p>
        </div>

        <div class="note">
          Thank you for shopping at Kavi's Dry Fruits. We appreciate your business!
        </div>
      </body>
    </html>`;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
  };

  const filteredOrders =
    filterType === "all"
      ? deliveredOrders
      : deliveredOrders.filter((order) =>
          filterType === "online"
            ? !!order.shippingAddress
            : !order.shippingAddress
        );

  return (
    <div className="p-6 bg-white min-h-screen">
      <h1 className="text-2xl font-bold mb-6 text-green-700">
        Delivered Orders
      </h1>

      <div className="mb-4">
        <label className="mr-2 font-semibold">Filter:</label>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="border px-3 py-1 rounded cursor-pointer"
        >
          <option value="all">All</option>
          <option value="online">Online Customers</option>
          <option value="shop">Shop Customers</option>
        </select>
      </div>

      {filteredOrders.length === 0 ? (
        <p className="text-gray-500">No delivered orders found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="table-auto w-full text-sm border border-gray-300 rounded-lg shadow">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="p-3 border">Order ID</th>
                <th className="p-3 border">Total</th>
                <th className="p-3 border">User</th>
                <th className="p-3 border">Delivery Date</th>
                <th className="p-3 border">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => {
                const items = order.cartItems || order.items || [];
                return (
                  <React.Fragment key={order.id}>
                    <tr
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() =>
                        setSelectedOrderId(
                          selectedOrderId === order.id ? null : order.id
                        )
                      }
                    >
                      <td className="p-3 border text-blue-700 font-medium hover:underline">
                        {order.orderId}
                      </td>
                      <td className="p-3 border text-green-600 font-semibold">
                        ₹{order.totalAmount}
                      </td>
                      <td className="p-3 border">
                        {order.shippingAddress
                          ? "Online Customer"
                          : "Shop Customer"}
                      </td>
                      <td className="p-3 border">
                        {new Date(
                          order.deliveryDate || order.date
                        ).toLocaleString()}
                      </td>
                      <td className="p-3 border text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePrint(order);
                          }}
                          className="text-gray-600 hover:text-black"
                        >
                          <FaPrint />
                        </button>
                      </td>
                    </tr>

                    {selectedOrderId === order.id && (
                      <tr className="bg-gray-50">
                        <td colSpan={5} className="p-4 border border-t-0">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                            <div>
                              <h4 className="font-semibold mb-1 text-gray-800 underline">
                                Shipping Details
                              </h4>
                              {order.shippingAddress ? (
                                <>
                                  <p>{order.shippingAddress.fullname}</p>
                                  <p>{order.shippingAddress.street}</p>
                                  <p>
                                    {order.shippingAddress.city},{" "}
                                    {order.shippingAddress.state} -{" "}
                                    {order.shippingAddress.zip}
                                  </p>
                                  <p>{order.shippingAddress.country}</p>
                                  <p>📞 {order.shippingAddress.contact}</p>
                                  <p>📧 {order.shippingAddress.email}</p>
                                </>
                              ) : (
                                <>
                                  <p>{order.client?.name}</p>
                                  <p>{order.client?.address}</p>
                                  <p>📞 {order.client?.phone}</p>
                                  {order.client?.gst && (
                                    <p>GST: {order.client?.gst}</p>
                                  )}
                                </>
                              )}
                            </div>

                            <div>
                              <h4 className="font-semibold mb-1 text-gray-800 underline">
                                Items
                              </h4>
                              <ul className="list-disc pl-5">
                                {items.length > 0 ? (
                                  items.map((item, idx) => (
                                    <li key={idx}>
                                      {item.name}{" "}
                                      {item.weight ||
                                        item.selectedWeight ||
                                        "-"}{" "}
                                      × {item.qty || item.quantity} — ₹
                                      {(
                                        item.price * (item.qty || item.quantity)
                                      ).toFixed(2)}
                                    </li>
                                  ))
                                ) : (
                                  <li>No items found</li>
                                )}
                              </ul>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Delivery;
