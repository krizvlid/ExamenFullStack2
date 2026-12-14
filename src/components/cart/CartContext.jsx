import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getProductStockCode, products, useStoreData } from "../../data/storefrontData.js";

const CartContext = createContext(null);

function findProduct(item) {
  return products.find((product) => String(product.id) === String(item.id)
    || (item.code && product.sku === item.code));
}

function readCart() {
  try {
    const stored = localStorage.getItem("cart");
    if (stored === null) return { cart: [], error: "" };
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new TypeError("El carrito guardado no es una lista válida.");
    return { cart: parsed, error: "" };
  } catch {
    return { cart: [], error: "No se pudo leer el carrito guardado. Revisa el almacenamiento del navegador." };
  }
}

function refreshCartItems(items) {
  return items.map((item) => {
    const product = findProduct(item);
    if (!product) return item;
    return {
      ...item,
      id: product.id,
      code: getProductStockCode(product),
      name: product.name,
      price: product.price,
      image: product.image,
      stock: product.stock,
      color: item.color || product.color,
    };
  });
}

export function CartProvider({ children }) {
  const { version } = useStoreData();
  const initialCart = useMemo(readCart, []);
  const [cart, setCart] = useState(initialCart.cart);
  const [storageError, setStorageError] = useState(initialCart.error);

  const persist = useCallback((nextCart) => {
    try {
      localStorage.setItem("cart", JSON.stringify(nextCart));
      setCart(nextCart);
      setStorageError("");
    } catch {
      const message = "No se pudo guardar el carrito en este navegador.";
      setStorageError(message);
      throw new Error(message);
    }
  }, []);

  useEffect(() => {
    setCart((current) => refreshCartItems(current));
  }, [version]);

  const addItem = useCallback((product, size, quantity, selectedColor = product.color) => {
    const requested = Number(quantity);
    if (!Number.isInteger(requested) || requested < 1) {
      throw new RangeError("La cantidad debe ser un entero mayor que cero.");
    }
    if (!size) throw new RangeError("Selecciona un volumen antes de añadir el producto.");

    const totalForProduct = cart
      .filter((item) => String(item.id) === String(product.id))
      .reduce((total, item) => total + Number(item.quantity), 0);
    const nextQuantity = totalForProduct + requested;
    const stock = Number(product.stock) || 0;
    if (nextQuantity > stock) {
      throw new RangeError(`Stock insuficiente para ${product.name}. Disponible: ${stock}.`);
    }

    const current = cart.find((item) => String(item.id) === String(product.id)
      && item.size === size && item.color === selectedColor);
    const item = {
      id: product.id,
      code: getProductStockCode(product),
      name: product.name,
      price: product.price,
      image: product.image,
      color: selectedColor,
      size,
      quantity: (current?.quantity ?? 0) + requested,
      stock,
    };
    persist(current
      ? cart.map((entry) => entry === current ? item : entry)
      : [...cart, item]);
  }, [cart, persist]);

  const updateQuantity = useCallback((id, size, quantity, color) => {
    const requested = Number(quantity);
    const product = products.find((entry) => String(entry.id) === String(id));
    const item = cart.find((entry) => String(entry.id) === String(id)
      && entry.size === size && entry.color === color);
    if (!item) throw new Error("El producto ya no está en el carrito.");

    const reservedByOtherItems = cart
      .filter((entry) => String(entry.id) === String(id) && entry !== item)
      .reduce((total, entry) => total + Number(entry.quantity), 0);
    const available = Math.max(0, (Number(product?.stock ?? item.stock) || 0) - reservedByOtherItems);
    if (!Number.isInteger(requested) || requested < 1 || requested > available) {
      throw new RangeError(`La cantidad debe estar entre 1 y ${available}.`);
    }
    persist(cart.map((entry) => entry === item ? { ...entry, quantity: requested, stock: Number(product?.stock ?? item.stock) } : entry));
  }, [cart, persist]);

  const removeItem = useCallback((id, size, color) => {
    persist(cart.filter((item) => String(item.id) !== String(id)
      || item.size !== size || item.color !== color));
  }, [cart, persist]);

  const clearCart = useCallback(() => persist([]), [persist]);

  useEffect(() => {
    function syncCart(event) {
      if (event.key && event.key !== "cart") return;
      const result = readCart();
      setCart(refreshCartItems(result.cart));
      setStorageError(result.error);
    }
    window.addEventListener("storage", syncCart);
    return () => window.removeEventListener("storage", syncCart);
  }, []);

  const value = useMemo(() => ({
    cart,
    count: cart.reduce((total, item) => total + Number(item.quantity), 0),
    total: cart.reduce((total, item) => total + Number(item.price) * Number(item.quantity), 0),
    storageError,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  }), [cart, storageError, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart debe usarse dentro de CartProvider.");
  return context;
}
