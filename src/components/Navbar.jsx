function Navbar({ cart, user, onLogin, onLogout }) {
  let totalItems = 0;

  cart.forEach((item) => {
    totalItems = totalItems + item.quantity;
  });

  return (
    <nav className="navbar">

      <h2 className="logo">NOVA.</h2>

      <div className="nav-links">
        <a href="#">Home</a>
        <a href="#products">Shop</a>
        <a href="#about">About</a>
      </div>

      <div className="nav-actions">

        <a href="#cart" className="cart-btn">
          Cart ({totalItems})
        </a>

        {user ? (
          <>
            <span className="user-name">
              Hi, {user.name}
            </span>

            <button className="auth-nav-btn" onClick={onLogout}>
              Logout
            </button>
          </>
        ) : (
          <button className="auth-nav-btn" onClick={onLogin}>
            Login / Signup
          </button>
        )}

      </div>

    </nav>
  );
}

export default Navbar;