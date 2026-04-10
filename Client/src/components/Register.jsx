import { useState } from "react";
import supabase from "../supabase";

export default function Register({ onSwitch }) {
  const [username, setUsername] = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [error,    setError]    = useState("");
  const [success,  setSuccess]  = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleRegister = async () => {
    if (!username.trim() || !email.trim() || !password || !confirm) {
      setError("Please fill in all fields."); return;
    }
    if (password !== confirm) {
      setError("Passwords do not match."); return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters."); return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // Step 1 — Sign up
      const { error: signUpErr } = await supabase.auth.signUp({
        email: email.trim(),
        password
      });

      if (signUpErr) {
        setError(signUpErr.message);
        setLoading(false);
        return;
      }

      // Step 2 — Sign in to get session
      const { data: signInData, error: signInErr } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

      if (signInErr) {
        setError(signInErr.message);
        setLoading(false);
        return;
      }

      const userId = signInData.user.id;
      const token  = signInData.session.access_token;

      // Step 3 — Insert profile using service role via fetch
      const res = await fetch(
        `${process.env.REACT_APP_SUPABASE_URL}/rest/v1/profiles`,
        {
          method: "POST",
          headers: {
            "Content-Type":  "application/json",
            "apikey":        process.env.REACT_APP_SUPABASE_ANON_KEY,
            "Authorization": `Bearer ${token}`,
            "Prefer":        "return=minimal"
          },
          body: JSON.stringify({
            id:       userId,
            username: username.trim()
          })
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        setError("Profile error: " + errText);
        setLoading(false);
        return;
      }

      setSuccess("Account created! Logging you in...");
      setLoading(false);

    } catch (err) {
      setError("Error: " + err.message);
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

          <h1 className="auth-title">Create account</h1>
          <p className="auth-sub">Join and start chatting instantly.</p>

          {error   && <div className="msg-error">{error}</div>}
          {success && <div className="msg-success">{success}</div>}

          <div className="field">
            <label>Username</label>
            <input
              type="text"
              placeholder="e.g. john_doe"
              value={username}
              autoFocus
              maxLength={20}
              onChange={(e) => { setUsername(e.target.value); setError(""); }}
            />
          </div>

          <div className="field">
            <label>Email</label>
            <input
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(""); }}
            />
          </div>

          <div className="field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Min. 6 characters"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
            />
          </div>

          <div className="field">
            <label>Confirm Password</label>
            <input
              type="password"
              placeholder="Repeat password"
              value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setError(""); }}
              onKeyDown={(e) => e.key === "Enter" && handleRegister()}
            />
          </div>

          <button
            className="btn-primary"
            onClick={handleRegister}
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create Account →"}
          </button>

          <div className="auth-switch">
            Already have an account?{" "}
            <span onClick={onSwitch}>Sign in</span>
          </div>
        </div>
      </div>

      <div className="auth-right">
        {[
          { icon: "🔒", title: "Secure by default",  desc: "Powered by Supabase Auth with encrypted passwords." },
          { icon: "💾", title: "Chat history saved",  desc: "All messages stored — scroll back anytime." },
          { icon: "🌐", title: "Works everywhere",    desc: "Use on any device, any browser, anywhere." },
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