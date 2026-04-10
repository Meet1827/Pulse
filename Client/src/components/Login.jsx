import { useState } from "react";
import supabase from "../supabase";

export default function Login({ onSwitch }) {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleLogin = async () => {
  if (!email.trim() || !password.trim()) {
    setError("Please fill in all fields."); return;
  }
  setLoading(true); setError("");

  try {
    // Step 1 - Sign in
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    console.log("Login data:", data);
    console.log("Login error:", error);

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // Step 2 - Check profile exists
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    console.log("Profile data:", profile);
    console.log("Profile error:", profileError);

    if (profileError || !profile) {
      setError("Profile not found. Please register again.");
      setLoading(false);
      return;
    }

  } catch (err) {
    console.log("Caught error:", err);
    setError("Something went wrong: " + err.message);
    setLoading(false);
  }
};

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="brand-icon">💬</div>
            <span className="brand-name">ChatApp</span>
          </div>

          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-sub">Sign in to jump back into your conversations.</p>

          {error && <div className="msg-error">{error}</div>}

          <div className="field">
            <label>Email</label>
            <input
              type="email" placeholder="you@email.com"
              value={email} autoFocus
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
          </div>

          <div className="field">
            <label>Password</label>
            <input
              type="password" placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
          </div>

          <button className="btn-primary" onClick={handleLogin} disabled={loading}>
            {loading ? "Signing in..." : "Sign In →"}
          </button>

          <div className="auth-switch">
            No account? <span onClick={onSwitch}>Create one free</span>
          </div>
        </div>
      </div>

      <div className="auth-right">
        {[
          { icon: "⚡", title: "Real-time messaging", desc: "Messages appear instantly with no refresh needed." },
          { icon: "🏠", title: "Multiple rooms", desc: "Join General, Tech, Gaming and more channels." },
          { icon: "👥", title: "See who's online", desc: "Live presence so you know who's active right now." },
        ].map((f) => (
          <div className="auth-feature" key={f.title}>
            <div className="feature-icon">{f.icon}</div>
            <div className="feature-text">
              <h4>{f.title}</h4>
              <p>{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}