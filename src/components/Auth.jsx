
import { useState } from "react";

function Auth({ onClose, onLogin, onSignup }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    let result;

    if (isLogin) {
      result = await onLogin(email, password);
    } else {
      result = await onSignup(name, email, password);
    }

    if (result === false) {
      setError("Something went wrong. Please try again.");
    } else {
      onClose();
    }
  }

  return (
    <div className="auth-overlay">
      <div className="auth-box">
        <button className="auth-close" onClick={onClose}>×</button>

        <h2>{isLogin ? "Welcome Back" : "Create Account"}</h2>

        <p>
          {isLogin
            ? "Login to your NOVA account"
            : "Join the NOVA community"}
        </p>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            required
          />

          {error && <p className="auth-error">{error}</p>}

          <button className="auth-submit" type="submit">
            {isLogin ? "Login" : "Sign Up"}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin
            ? "Don't have an account?"
            : "Already have an account?"}

          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
            }}
          >
            {isLogin ? " Sign Up" : " Login"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default Auth;
