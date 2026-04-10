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

    try {
      // Step 1 — Sign up
      const { data: signUpData, error: signUpErr } =
        await supabase.auth.signUp({
          email: email.trim(),
          password
        });

      console.log("SignUp:", signUpData, signUpErr);

      if (signUpErr) {
        setError(signUpErr.message);
        setLoading(false);
        return;
      }

      // Step 2 — Sign in immediately
      const { data: signInData, error: signInErr } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

      console.log("SignIn:", signInData, signInErr);

      if (signInErr) {
        setError(signInErr.message);
        setLoading(false);
        return;
      }

      // Step 3 — Insert profile using raw REST API with anon key
      const userId = signInData.user.id;
      const token  = signInData.session.access_token;

      console.log("Inserting profile for:", userId);

      // Try supabase client first
      const { data: profileData, error: profileErr } = await supabase
        .from("profiles")
        .insert({ id: userId, username: username.trim() })
        .select()
        .single();

      console.log("Profile insert:", profileData, profileErr);

      if (profileErr) {
        // Try upsert as fallback
        const { error: upsertErr } = await supabase
          .from("profiles")
          .upsert({ id: userId, username: username.trim() });

        console.log("Upsert error:", upsertErr);

        if (upsertErr) {
          setError("Profile error: " + upsertErr.message);
          setLoading(false);
          return;
        }
      }

      setSuccess("Account created! Logging you in...");
      setLoading(false);

    } catch (err) {
      console.log("Error:", err);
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
          { icon: "🔒", title: "Secure by default",  desc: "Powered by Supabase Auth." },
          { icon: "💾", title: "Chat history saved",  desc: "All messages stored." },
          { icon: "🌐", title: "Works everywhere",    desc: "Any device, any browser." },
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