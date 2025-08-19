import React, { useState } from "react";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import CartPage from "./pages/CartPage";

function App() {
  const [page, setPage] = useState("home");
  const [user, setUser] = useState(null);

  return (
    <div className="container">
      <h1>🛒 E-Commerce App</h1>
      <nav>
        <button onClick={() => setPage("home")}>Home</button>
        <button onClick={() => setPage("cart")}>Cart</button>
        {!user && <button onClick={() => setPage("login")}>Login</button>}

      </nav>

      {page === "home" && <HomePage />}
      {page === "cart" && <CartPage />}
      {page === "login" && <LoginPage setUser={setUser} />}
    </div>
  );
}
export default App;
