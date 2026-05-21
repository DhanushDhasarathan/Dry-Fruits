import { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from "firebase/firestore";
import { toast } from "react-hot-toast";

const StoreContext = createContext();

export const StoreProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [favItems, setFavItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeCart = () => {};
    let unsubscribeFav = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          setUserData(userDoc.exists() ? userDoc.data() : null);

          const cartRef = collection(db, "users", currentUser.uid, "cart");
          unsubscribeCart = onSnapshot(cartRef, (snap) => {
            setCartItems(
              snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
            );
          });

          const favRef = collection(db, "users", currentUser.uid, "favorites");
          unsubscribeFav = onSnapshot(favRef, (snap) => {
            setFavItems(
              snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
            );
          });
        } catch (error) {
          console.error("Firestore error:", error.message);
          toast.error("You're offline or cannot reach Firestore.");
        }
      } else {
        setUserData(null);
        setCartItems([]);
        setFavItems([]);
      }

      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeCart();
      unsubscribeFav();
    };
  }, []);

  useEffect(() => {
    const unsubProducts = onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        setAllProducts(
          snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
        );
      },
      (error) => {
        console.error("Product fetch failed:", error.message);
        toast.error("Cannot fetch products. Check connection.");
      }
    );

    return () => unsubProducts();
  }, []);

  const addToCart = async (product) => {
    if (!user) return toast.error("Login to add to cart!");

    try {
      const productId = product.id || product.productId;
      const weight = product.selectedWeight || "default";
      const docId = `${productId}_${weight}`;

      const ref = doc(db, "users", user.uid, "cart", docId);
      const snap = await getDoc(ref);

      if (snap.exists()) {
        const existingQty = snap.data().quantity || 1;
        await updateDoc(ref, {
          quantity: existingQty + (product.qty || 1),
        });
        toast.success("Quantity updated in Cart!");
      } else {
        toast.success("Added to Cart!");
        await setDoc(ref, {
          id: docId,
          productId,
          name: product.name,
          category: product.category,
          price: product.price || 0,
          quantity: product.qty || 1,
          imageUrl: product.image || product.img || product.imageUrl || "",
          selectedWeight: weight,
          weights: product.weights || [],
          prices: product.prices || {},
        });
      }
    } catch (error) {
      console.error("Add to Cart Error:", error.message);
      toast.error("Failed to add to cart.");
    }
  };

  const addToFav = async (product) => {
    if (!user) return toast.error("Login to add to favorites!");

    try {
      const docId = product.id || product.productId;
      const ref = doc(db, "users", user.uid, "favorites", docId);
      toast.success("Added to Favorites!");
      await setDoc(ref, {
        id: docId,
        productId: docId,
        name: product.name,
        price: product.price || 0,
        imageUrl: product.image || product.img || product.imageUrl || "",
        selectedWeight: product.selectedWeight || "",
        weights: product.weights || [],
        prices: product.prices || {},
      });
    } catch (error) {
      console.error("Add to Fav Error:", error.message);
      toast.error("Failed to add to favorites.");
    }
  };

  const increaseQuantity = async (item) => {
    if (!user || !item?.id) return;

    try {
      const ref = doc(db, "users", user.uid, "cart", item.id);
      await updateDoc(ref, { quantity: item.quantity + 1 });
    } catch (err) {
      console.error("Increase Quantity Error:", err.message);
      toast.error("Failed to update quantity.");
    }
  };

  const decreaseQuantity = async (item) => {
    if (!user || !item?.id || item.quantity <= 1) return;

    try {
      const ref = doc(db, "users", user.uid, "cart", item.id);
      await updateDoc(ref, { quantity: item.quantity - 1 });
    } catch (err) {
      console.error("Decrease Quantity Error:", err.message);
      toast.error("Failed to decrease quantity.");
    }
  };
  const removeItem = async (itemId) => {
    if (!user || !itemId) return;

    console.log("Removing item with ID:", itemId);

    try {
      const ref = doc(db, "users", user.uid, "cart", itemId);
      await deleteDoc(ref);
      toast.success("Item removed from cart");
    } catch (err) {
      console.error("Remove Item Error:", err.message);
      toast.error("Failed to remove item.");
    }
  };

  const removeFavItem = async (itemId) => {
    if (!user || !itemId) return;

    try {
      const ref = doc(db, "users", user.uid, "favorites", itemId);
      await deleteDoc(ref);
      toast.success("Removed from Favorites");
    } catch (err) {
      console.error("Remove Favorite Error:", err.message);
      toast.error("Failed to remove from Favorites.");
    }
  };

  const clearCart = async () => {
    if (!user) return;

    try {
      const ref = collection(db, "users", user.uid, "cart");
      const snap = await getDocs(ref);
      const batchDeletes = snap.docs.map((docu) =>
        deleteDoc(doc(db, "users", user.uid, "cart", docu.id))
      );
      await Promise.all(batchDeletes);
      toast.success("Cleared Cart");
    } catch (err) {
      console.error("Clear Cart Error:", err.message);
      toast.error("Failed to clear cart.");
    }
  };

  const updateWeight = async (cartItemId, newWeight, newPrice) => {
    if (!user || !cartItemId || !newWeight || isNaN(newPrice)) return;

    try {
      const oldRef = doc(db, "users", user.uid, "cart", cartItemId);
      const snap = await getDoc(oldRef);
      if (!snap.exists()) return toast.error("Cart item not found.");

      const data = snap.data();
      const baseProductId = data.productId || cartItemId.split("_")[0];
      const newDocId = `${baseProductId}_${newWeight}`;

      const newRef = doc(db, "users", user.uid, "cart", newDocId);

      // First remove the old item
      await deleteDoc(oldRef);

      // Add the updated item
      await setDoc(newRef, {
        ...data,
        id: newDocId,
        selectedWeight: newWeight,
        price: newPrice,
      });

      toast.success("Weight updated in cart!");
    } catch (err) {
      console.error("Update Weight Error:", err.message);
      toast.error("Failed to update weight.");
    }
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        userData,
        loading,
        allProducts,
        cartItems,
        favItems,
        addToCart,
        addToFav,
        increaseQuantity,
        decreaseQuantity,
        removeItem,
        removeFavItem,
        clearCart,
        updateWeight,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

// ✅ Safe Hook
export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
};
