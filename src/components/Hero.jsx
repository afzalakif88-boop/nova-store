function Hero() {
  return (
    <section className="hero">
      <div className="hero-content">
        <span>NEW COLLECTION 2026</span>

        <h1>
          Style That <br />
          Speaks For You.
        </h1>

        <p>
          Discover premium products.
          Upgrade your everyday lifestyle.
        </p>

        <a href="#products" className="shop-btn">
          Explore Collection →
        </a>
      </div>

      <div className="hero-image">
        <img
          src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=900"
          alt="Fashion collection"
        />
      </div>
    </section>
  );
}

export default Hero;