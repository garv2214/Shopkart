import { useEffect, useState } from "react";

function CartPage() {
  const [cart, setCart] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetch("http://localhost:5001/api/cart", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => setCart(data));
  }, [token]);

  const checkout = async () => {
    const res = await fetch("http://localhost:5001/api/cart/checkout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    alert(data.message);
    setCart([]);
  };

  return (
    <div>
      <h2>Your Cart</h2>
      {cart.map((item, i) => (
        <p key={i}>Product: {item.productId}, Qty: {item.quantity}</p>
      ))}
      <button onClick={checkout}>Checkout</button>
    </div>
  );
}
export default CartPage;
