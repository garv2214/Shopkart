function ProductCard({ product }) {
    const token = localStorage.getItem("token");
  
    const addToCart = async () => {
      await fetch("http://localhost:5001/api/cart/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId: product._id, quantity: 1 }),
      });
      alert("Added to cart!");
    };
  
    return (
      <div className="card" style={{ margin: "10px", padding: "10px" }}>
        <img src={product.image} alt={product.name} style={{ width: "100px" }} />
        <h4>{product.name}</h4>
        <p>${product.price}</p>
        <button onClick={addToCart}>Add to Cart</button>
      </div>
    );
  }
  export default ProductCard;
  