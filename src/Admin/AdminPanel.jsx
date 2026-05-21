import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot } from "firebase/firestore";
import { FaArrowLeftLong, FaBars } from "react-icons/fa6";

import Dashboard from "./Dashboard";
import Orders from "./Orders";
import Products from "./Products";
import Users from "./Users";
import Delivery from "./Delivery";
import CancelOrders from "./cancelOrders";
import StockDetails from "./StockDetails";
import AddDealer from "./AddDealer";
import Reviews from "./Reviews";
import Invoice from "./Invoice";
import Billing from "./Billing";

import { auth, db } from "../firebase";
import { toast } from "react-hot-toast";
import {
  MdDashboard,
  MdOutlineProductionQuantityLimits,
  MdDeliveryDining,
  MdOutlineCancelPresentation,
  MdPreview,
  MdPrint,
} from "react-icons/md";
import { FaUsersCog, FaDropbox, FaUsers, FaFileInvoice } from "react-icons/fa";
import { AiOutlineStock, AiOutlineLogout } from "react-icons/ai";

const AdminPanel = () => {
  const [activeSection, setActiveSection] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [collectionCounts, setCollectionCounts] = useState({});
  const [orders, setOrders] = useState([]);
  const [adminName, setAdminName] = useState("Administrator");
  const [liveStocks, setLiveStocks] = useState([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const navigate = useNavigate();

  const SideBarmenu = [
    { label: "dashboard", icon: <MdDashboard /> },
    { label: "users", collection: "users", icon: <FaUsersCog /> },
    { label: "products List", icon: <MdOutlineProductionQuantityLimits /> },
    { label: "orders", icon: <FaDropbox /> },
    {
      label: "order Details",
      collection: "delivery",
      icon: <MdDeliveryDining />,
    },
    { label: "cancel Orders", icon: <MdOutlineCancelPresentation /> },
    {
      label: "stock Details",
      collection: "products",
      icon: <AiOutlineStock />,
    },
    { label: "dealer", icon: <FaUsers /> },
    { label: "reviews", icon: <MdPreview /> },
    { label: "invoice", icon: <FaFileInvoice /> },
    { label: "billing", icon: <MdPrint /> },
  ];

  useEffect(() => {
    fetchAdminName();

    const unsub = [];

    SideBarmenu.forEach((item) => {
      if (item.label === "users") {
        const unsubListener = onSnapshot(
          collection(db, "users"),
          (snapshot) => {
            const today = new Date();
            const todayUsers = snapshot.docs.filter((doc) => {
              const createdAt = doc.data().createdAt?.toDate?.();
              return (
                createdAt &&
                createdAt.getDate() === today.getDate() &&
                createdAt.getMonth() === today.getMonth() &&
                createdAt.getFullYear() === today.getFullYear()
              );
            });
            setCollectionCounts((prev) => ({
              ...prev,
              [item.label]: todayUsers.length,
            }));
          }
        );
        unsub.push(unsubListener);
      } else if (item.collection) {
        const unsubListener = onSnapshot(
          collection(db, item.collection),
          (snapshot) => {
            let count = 0;
            if (item.label === "order Details") {
              const today = new Date();
              count = snapshot.docs.filter((doc) => {
                const dateStr = doc.data().date;
                const createdAt = dateStr ? new Date(dateStr) : null;
                return (
                  createdAt &&
                  createdAt.getDate() === today.getDate() &&
                  createdAt.getMonth() === today.getMonth() &&
                  createdAt.getFullYear() === today.getFullYear()
                );
              }).length;
            } else {
              count = snapshot.size;
            }

            setCollectionCounts((prev) => ({
              ...prev,
              [item.label]: count,
            }));
          }
        );
        unsub.push(unsubListener);
      }
    });

    const unsubOrders = onSnapshot(
      collection(db, "users"),
      async (userSnap) => {
        for (const userDoc of userSnap.docs) {
          const uid = userDoc.id;
          const orderCol = collection(db, "users", uid, "orders");
          const unsubOrder = onSnapshot(orderCol, (orderSnap) => {
            const userOrders = [];
            orderSnap.forEach((doc) => {
              const data = doc.data();
              if (
                data.orderStatus !== "Delivered" &&
                data.orderStatus !== "Cancelled"
              ) {
                userOrders.push({ id: doc.id, uid, ...data });
              }
            });
            setOrders((prev) => {
              const otherOrders = prev.filter((order) => order.uid !== uid);
              return [...otherOrders, ...userOrders];
            });
          });
          unsub.push(unsubOrder);
        }
      }
    );
    unsub.push(unsubOrders);

    const unsubStock = onSnapshot(collection(db, "products"), (snap) => {
      const sorted = snap.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) =>
          (a.productId || "").localeCompare(b.productId || "", "en", {
            numeric: true,
          })
        );
      setLiveStocks(sorted);
      const low = sorted.filter(
        (p) =>
          (p.category === "Combo" && (p.stock || 0) <= 5) ||
          (p.category !== "Combo" && (p.stock || 0) <= 5000)
      ).length;
      setLowStockCount(low);
    });
    unsub.push(unsubStock);

    return () => unsub.forEach((u) => u());
  }, []);

  const fetchAdminName = () => {
    onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const unsub = onSnapshot(collection(db, "users"), (snap) => {
          const matched = snap.docs.find(
            (doc) => doc.data().email === currentUser.email
          );
          if (matched) {
            setAdminName(matched.data().username || "Administrator");
          }
        });
        return () => unsub();
      }
    });
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success("Logged out successfully!");
      navigate("/");
    } catch (error) {
      console.error("Logout Error:", error);
      toast.error("Logout failed!");
    }
  };

  const renderContent = () => {
    switch (activeSection) {
      case "dashboard":
        return <Dashboard />;
      case "users":
        return <Users />;
      case "products List":
        return <Products />;
      case "orders":
        return <Orders />;
      case "order Details":
        return <Delivery />;
      case "cancel Orders":
        return <CancelOrders />;
      case "stock Details":
        return <StockDetails />;
      case "dealer":
        return <AddDealer />;
      case "reviews":
        return <Reviews />;
      case "invoice":
        return <Invoice />;
      case "billing":
        return <Billing />;
      default:
        return <p className="text-gray-500">Select a section.</p>;
    }
  };

  return (
    <div className="relative min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-screen w-64 z-40 bg-green1 text-white transform transition-transform duration-300 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <div className="flex items-center justify-between px-4 py-3 md:hidden bg-green1 border-b border-white">
          <div className="text-xl font-bold text-white">Admin Panel</div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="text-white text-xl"
          >
            ✕
          </button>
        </div>
        <div className="hidden md:block text-2xl text-gray-700 font-bold px-6 py-3">
          Admin Panel
        </div>
        <nav className="px-2 space-y-1 overflow-y-auto h-[calc(100vh-4rem)]">
          {SideBarmenu.map((item) => {
            const count =
              item.label === "stock Details"
                ? lowStockCount
                : collectionCounts[item.label] || 0;
            const showBadge =
              item.collection && count > 0 && activeSection !== item.label;

            return (
              <button
                key={item.label}
                onClick={() => {
                  setActiveSection(item.label);
                  setIsSidebarOpen(false);
                }}
                className={`flex justify-between items-center w-full px-4 py-2 text-left rounded hover:bg-gray-100 hover:text-green1 transition cursor-pointer ${
                  activeSection === item.label
                    ? "bg-green-100 text-green1 font-medium"
                    : ""
                }`}
              >
                <span className="capitalize flex gap-2">
                  {item.icon}
                  {item.label}
                </span>
                {showBadge && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      item.label === "stock Details"
                        ? "bg-red-500 text-white"
                        : "bg-green-100 text-green1"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={handleLogout}
            className="flex gap-2 w-full text-left px-4 py-2 text-white hover:bg-red-100 hover:text-red-500 rounded transition cursor-pointer"
          >
            <AiOutlineLogout />
            Logout
          </button>
          <Link
            to="/"
            className="flex items-center gap-2 px-4 py-2 rounded text-white text-sm font-semibold hover:bg-gray-100 hover:text-green1"
          >
            <FaArrowLeftLong /> Back to Site
          </Link>
        </nav>
      </aside>

      {/* Main content */}
      <div className="md:ml-64 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-green1 px-4 py-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="text-white md:hidden"
            >
              <FaBars size={20} />
            </button>
            <h1 className="text-lg font-bold text-gray-700 capitalize">
              {activeSection === "dashboard" ? "Dashboard" : activeSection}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:block text-sm text-white">
              Home /{" "}
              <span className="capitalize text-green3">{activeSection}</span>
            </span>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-green1 font-bold">
                {adminName.charAt(0)}
              </div>
              <span className="text-sm text-white">{adminName}</span>
            </div>
            <button
              onClick={handleLogout}
              className="text-white bg-red-500 px-3 py-1 rounded text-sm cursor-pointer"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto p-4">{renderContent()}</main>

        {/* Footer */}
        <footer className="bg-green1 border-t text-center text-sm text-gray-100 py-4">
          © {new Date().getFullYear()} Admin Panel. All rights reserved.
        </footer>
      </div>
    </div>
  );
};

export default AdminPanel;
