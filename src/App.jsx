
import { useState, useEffect } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Products from "./components/Products";
import Auth from "./components/Auth";
import { supabase } from "./supabase";

function App() {
  const [cart, setCart] = useState([]);
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [orders, setOrders] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);

  // Login user load karo
  useEffect(() => {
    async function getUser() {
      const { data } = await supabase.auth.getSession();

      if (data.session) {
        const currentUser = data.session.user;

        setUser({
          id: currentUser.id,
          name: currentUser.user_metadata.name || currentUser.email,
          email: currentUser.email
        });
      }
    }

    getUser();

    const { data } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (session) {
          setUser({
            id: session.user.id,
            name: session.user.user_metadata.name || session.user.email,
            email: session.user.email
          });
        } else {
          setUser(null);
          setIsAdmin(false);
        }
      }
    );

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  // Supabase se admin role check karo
  useEffect(() => {
    async function checkAdmin() {
      if (!user) {
        setIsAdmin(false);
        return;
      }

      const { data, error } = await supabase.rpc("is_admin");

      if (error) {
        console.log("Admin check error:", error);
        setIsAdmin(false);
        return;
      }

      setIsAdmin(data === true);
    }

    checkAdmin();
  }, [user]);

  // Cart load karo
  useEffect(() => {
    async function loadCart() {
      if (user) {
        const { data, error } = await supabase
          .from("cart_items")
          .select("*")
          .eq("user_id", user.id);

        if (error) {
          console.log("Cart loading error:", error);
          return;
        }

        const savedCart = data.map((item) => ({
          id: item.product_id,
          title: item.title,
          price: item.price,
          thumbnail: item.thumbnail,
          quantity: item.quantity
        }));

        setCart(savedCart);
      } else {
        const savedCart = localStorage.getItem("novaCart");
        setCart(savedCart ? JSON.parse(savedCart) : []);
      }
    }

    loadCart();
  }, [user]);

  // Guest cart save karo
  useEffect(() => {
    if (!user) {
      localStorage.setItem("novaCart", JSON.stringify(cart));
    }
  }, [cart, user]);

  // Orders load karo
  async function loadOrders() {
    if (!user) {
      setOrders([]);
      return;
    }

    let query = supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (!isAdmin) {
      query = query.eq("user_id", user.id);
    }

    const { data, error } = await query;

    if (error) {
      console.log("Orders loading error:", error);
      return;
    }

    const ordersWithItems = await Promise.all(
      data.map(async (order) => {
        const { data: items, error: itemsError } = await supabase
          .from("order_items")
          .select("*")
          .eq("order_id", order.id);

        if (itemsError) {
          console.log("Order items error:", itemsError);
        }

        return {
          ...order,
          items: items || []
        };
      })
    );

    setOrders(ordersWithItems);
  }

  useEffect(() => {
    loadOrders();
  }, [user, isAdmin]);

  // Signup
  async function handleSignup(name, email, password) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name }
      }
    });

    if (error || !data.session) {
      console.log("Signup error:", error);
      return false;
    }

    return true;
  }

  // Login
  async function handleLogin(email, password) {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      console.log("Login error:", error);
      return false;
    }

    return true;
  }

  // Logout
  async function handleLogout() {
    await supabase.auth.signOut();
  }

  // Add to Cart
  async function addToCart(product) {
    const foundProduct = cart.find(
      (item) => item.id === product.id
    );

    const newQuantity = foundProduct
      ? foundProduct.quantity + 1
      : 1;

    if (user) {
      const { error } = await supabase
        .from("cart_items")
        .upsert(
          {
            user_id: user.id,
            product_id: product.id,
            title: product.title,
            price: product.price,
            thumbnail: product.thumbnail,
            quantity: newQuantity
          },
          { onConflict: "user_id,product_id" }
        );

      if (error) {
        console.log("Add cart error:", error);
        return;
      }
    }

    if (foundProduct) {
      setCart(
        cart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: newQuantity }
            : item
        )
      );
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  }

  // Remove Product
  async function removeFromCart(productId) {
    if (user) {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);

      if (error) {
        console.log("Remove cart error:", error);
        return;
      }
    }

    setCart(cart.filter((item) => item.id !== productId));
  }

  // Quantity Update
  async function updateQuantity(productId, newQuantity) {
    if (newQuantity < 1) return;

    if (user) {
      const { error } = await supabase
        .from("cart_items")
        .update({ quantity: newQuantity })
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .select();

      if (error) {
        console.log("Cart update error:", error);
        return;
      }
    }

    setCart((previousCart) =>
      previousCart.map((item) =>
        item.id === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );
  }

  function increaseQuantity(productId) {
    const item = cart.find((item) => item.id === productId);

    if (item) {
      updateQuantity(productId, item.quantity + 1);
    }
  }

  function decreaseQuantity(productId) {
    const item = cart.find((item) => item.id === productId);

    if (item) {
      updateQuantity(productId, item.quantity - 1);
    }
  }

  // Total Price
  let totalPrice = 0;

  cart.forEach((item) => {
    totalPrice += item.price * item.quantity;
  });

  // Checkout
  async function handleCheckout() {
    if (!user) {
      setShowAuth(true);
      return;
    }

    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        customer_email: user.email,
        total_amount: totalPrice
      })
      .select()
      .single();

    if (orderError) {
      console.log("Order error:", orderError);
      alert("Order creation failed!");
      return;
    }

    const orderItems = cart.map((item) => ({
      order_id: order.id,
      product_id: item.id,
      title: item.title,
      price: item.price,
      quantity: item.quantity,
      thumbnail: item.thumbnail
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (itemsError) {
      console.log("Order items error:", itemsError);
      alert("Order products could not be saved!");
      return;
    }

    const { error: cartError } = await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", user.id);

    if (cartError) {
      console.log("Cart clear error:", cartError);
      alert("Order saved, but cart could not be cleared.");
      return;
    }

    setCart([]);
    await loadOrders();

    alert("Order placed successfully!");
  }

  // Admin: Order status update
  async function updateOrderStatus(orderId, newStatus) {
    if (!isAdmin) {
      alert("Admin permission required!");
      return;
    }

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      console.log("Status update error:", error);
      alert("Status update failed!");
      return;
    }

    await loadOrders();
    alert("Order status updated!");
  }

  return (
    <>
      <Navbar
        cart={cart}
        user={user}
        onLogin={() => setShowAuth(true)}
        onLogout={handleLogout}
      />

      <Hero />

      <Products addToCart={addToCart} />

      <section id="about" className="about-section">
        <h2>About NOVA</h2>

        <p>
          NOVA brings you quality products with a focus on style,
          comfort and everyday lifestyle.
        </p>
      </section>

      {/* Shopping Cart */}
      <section id="cart" className="cart-section">
        <h2>Shopping Cart</h2>

        {cart.length === 0 ? (
          <p>Your cart is empty. Start shopping!</p>
        ) : (
          cart.map((item) => (
            <div className="cart-item" key={item.id}>
              <div className="cart-product-info">
                <h3>{item.title}</h3>
                <p>Price: ${item.price}</p>
                <p>
                  Subtotal: ${(item.price * item.quantity).toFixed(2)}
                </p>
              </div>

              <div className="quantity-controls">
                <button onClick={() => decreaseQuantity(item.id)}>
                  -
                </button>

                <span>{item.quantity}</span>

                <button onClick={() => increaseQuantity(item.id)}>
                  +
                </button>
              </div>

              <button
                className="remove-btn"
                onClick={() => removeFromCart(item.id)}
              >
                Remove
              </button>
            </div>
          ))
        )}

        <h3 className="cart-total">
          Grand Total: ${totalPrice.toFixed(2)}
        </h3>

        {cart.length > 0 && (
          <button className="auth-submit" onClick={handleCheckout}>
            Checkout
          </button>
        )}
      </section>

      {/* My Orders */}
      <section id="my-orders" className="cart-section">
        <h2>My Orders</h2>

        {!user ? (
          <p>Please login to see your orders.</p>
        ) : orders.filter((order) => order.user_id === user.id).length === 0 ? (
          <p>You have not placed any orders yet.</p>
        ) : (
          orders
            .filter((order) => order.user_id === user.id)
            .map((order) => (
              <div className="cart-item" key={order.id}>
                <div className="cart-product-info">
                  <h3>Order #{order.id}</h3>

                  <p>
                    Date: {new Date(order.created_at).toLocaleDateString()}
                  </p>

                  <p>
                    Total: ${Number(order.total_amount).toFixed(2)}
                  </p>

                  <p>Status: {order.status}</p>

                  <h4>Products:</h4>

                  {order.items.map((item) => (
                    <p key={item.id}>
                      {item.title} — Quantity: {item.quantity}
                    </p>
                  ))}
                </div>
              </div>
            ))
        )}
      </section>

      {/* Admin Dashboard */}
      {isAdmin && (
        <section id="admin" className="cart-section">
          <h2>Admin Dashboard</h2>

          <h3>Total Orders: {orders.length}</h3>

          {orders.length === 0 ? (
            <p>No orders found.</p>
          ) : (
            orders.map((order) => (
              <div className="cart-item" key={order.id}>
                <div className="cart-product-info">
                  <h3>Order #{order.id}</h3>

                  <p>
                    Date: {new Date(order.created_at).toLocaleDateString()}
                  </p>

                  <p>
                    Amount: ${Number(order.total_amount).toFixed(2)}
                  </p>

                  <p>
                    Customer: {order.customer_email || "Email unavailable"}
                  </p>

                  <label>Update Order Status:</label>

                  <select
                    value={order.status}
                    onChange={(event) =>
                      updateOrderStatus(order.id, event.target.value)
                    }
                  >
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>

                  <h4>Products:</h4>

                  {order.items.map((item) => (
                    <p key={item.id}>
                      {item.title} — Quantity: {item.quantity}
                    </p>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      
<footer className="footer">
  <p>© 2026 NOVA. All rights reserved.</p>
  <p>Personal Portfolio Project • Demo Only • No Real Payments</p>
</footer>


      {showAuth && (
        <Auth
          onClose={() => setShowAuth(false)}
          onLogin={handleLogin}
          onSignup={handleSignup}
        />
      )}
    </>
  );
}

export default App;
