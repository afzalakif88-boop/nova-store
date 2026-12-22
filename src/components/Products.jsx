import { useState, useEffect } from "react";

function Products({ addToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sortOrder, setSortOrder] = useState("default");

  // API se products lao
  async function getProducts() {
    try {
      setLoading(true);

      const response = await fetch(
        "https://dummyjson.com/products?limit=100"
      );

      if (!response.ok) {
        throw new Error("Products not found");
      }

      const data = await response.json();

      setProducts(data.products);
    } catch (error) {
      alert("Products load nahi ho paaye!");
    }

    setLoading(false);
  }

  // Page load hone par API call karo
  useEffect(() => {
    getProducts();
  }, []);

  // Products search aur filter karo
  let filteredProducts = products.filter((product) => {
    const searchMatch = product.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const categoryMatch =
      category === "all" || product.category === category;

    return searchMatch && categoryMatch;
  });

  // Price sorting
  if (sortOrder === "low") {
    filteredProducts.sort((a, b) => a.price - b.price);
  }

  if (sortOrder === "high") {
    filteredProducts.sort((a, b) => b.price - a.price);
  }

  // Categories
  const categories = [
    "all",
    "beauty",
    "fragrances",
    "furniture",
    "groceries",
    "home-decoration",
    "kitchen-accessories",
    "laptops",
    "mens-shirts",
    "mens-shoes",
    "mens-watches",
    "mobile-accessories",
    "motorcycle",
    "skin-care",
    "smartphones",
    "sports-accessories",
    "sunglasses",
    "tablets",
    "tops",
    "vehicle",
    "womens-bags",
    "womens-dresses",
    "womens-jewellery",
    "womens-shoes",
    "womens-watches"
  ];

  return (
    <section id="products" className="products-section">
      <div className="section-heading">
        <span>OUR COLLECTION</span>

        <h2>Explore Our Products</h2>

        <p>Find something special for your everyday lifestyle.</p>
      </div>

      {/* Search and Filter */}
      <div className="product-filters">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {categories.map((item) => (
            <option key={item} value={item}>
              {item === "all" ? "All Categories" : item}
            </option>
          ))}
        </select>

        <select
          value={sortOrder}
          onChange={(event) => setSortOrder(event.target.value)}
        >
          <option value="default">Sort By</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      {/* Loading */}
      {loading && (
        <p className="status-message">Loading products...</p>
      )}

      {/* Product Cards */}
      {!loading && (
        <div className="products-grid">
          {filteredProducts.length === 0 ? (
            <p className="status-message">No products found.</p>
          ) : (
            filteredProducts.map((product) => (
              <div className="product-card" key={product.id}>
                <img
                  src={product.thumbnail}
                  alt={product.title}
                />

                <div className="product-info">
                  <h3>{product.title}</h3>

                  <p className="product-category">
                    {product.category}
                  </p>

                  <div className="product-bottom">
                    <strong>${product.price}</strong>

                    <button onClick={() => addToCart(product)}>
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}

export default Products;