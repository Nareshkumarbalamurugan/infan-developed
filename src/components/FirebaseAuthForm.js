import { useState } from "react";
import { auth } from "../lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, getAuth, sendPasswordResetEmail } from "firebase/auth";


export default function FirebaseAuthForm({ onAuth }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      let userCred;
      if (isLogin) {
        userCred = await signInWithEmailAndPassword(auth, email, password);
      } else {
        userCred = await createUserWithEmailAndPassword(auth, email, password);
      }
      onAuth && onAuth(userCred.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 360, margin: "2rem auto" }}>
      <h2 className="text-2xl font-bold mb-4 text-[#FF6A00] text-center">{isLogin ? "Sign In" : "Sign Up"}</h2>
      {!showReset ? (
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="input-orange w-full mb-3"
          />
          <div className="relative w-full mb-3">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="input-orange w-full pr-10"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-0 p-0 cursor-pointer"
              tabIndex={-1}
            >
              {showPassword ? (
                <span role="img" aria-label="Hide">🙈</span>
              ) : (
                <span role="img" aria-label="Show">👁️</span>
              )}
            </button>
          </div>
          <div className="text-right mb-2">
            <button
              type="button"
              className="text-sm text-blue-600 hover:underline bg-transparent border-0 p-0"
              onClick={() => { setShowReset(true); setResetSent(false); setResetEmail(""); setError(""); }}
            >
              Forgot Password?
            </button>
          </div>
          {error && <div className="text-red-500 mb-2 text-sm">{error}</div>}
          <button type="submit" disabled={loading} className="btn-orange w-full mt-2">
            {loading ? "Please wait..." : isLogin ? "Sign In" : "Sign Up"}
          </button>
        </form>
      ) : (
        <form
          onSubmit={async e => {
            e.preventDefault();
            setLoading(true);
            setError("");
            try {
              const auth = getAuth();
              await sendPasswordResetEmail(auth, resetEmail);
              setResetSent(true);
            } catch (err) {
              setError(err.message);
            } finally {
              setLoading(false);
            }
          }}
        >
          <input
            type="email"
            placeholder="Enter your email"
            value={resetEmail}
            onChange={e => setResetEmail(e.target.value)}
            required
            className="input-orange w-full mb-2"
          />
          <button type="submit" className="btn-orange w-full">
            Send Reset Email
          </button>
          {resetSent && <div className="text-green-600 mt-2">Reset email sent!</div>}
          {error && <div className="text-red-500 mt-2 text-sm">{error}</div>}
          <div className="mt-2 text-right">
            <button type="button" className="text-sm text-blue-600 hover:underline bg-transparent border-0 p-0" onClick={() => setShowReset(false)}>
              Back to Login
            </button>
          </div>
        </form>
      )}
      <div className="mt-4 text-center">
        <button onClick={() => setIsLogin(!isLogin)} className="text-[#FF6A00] hover:underline bg-transparent border-0 cursor-pointer font-medium">
          {isLogin ? "Need an account? Sign Up" : "Already have an account? Sign In"}
        </button>
      </div>
    </div>
  );
}
