import { useState, useEffect } from "react";
import supabase from "./supabase";
import Login from "./components/Login";
import Register from "./components/Register";
import ChatWindow from "./components/ChatWindow";

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [page,    setPage]    = useState("login");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  // Add timeout so it never gets stuck forever
  const timeout = setTimeout(() => {
    setLoading(false);
  }, 5000);

  supabase.auth.getSession().then(async ({ data: { session } }) => {
    clearTimeout(timeout);
    setSession(session);
    if (session) await fetchProfile(session.user.id);
    setLoading(false);
  });

  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    async (_event, session) => {
      setSession(session);
      if (session) await fetchProfile(session.user.id);
      else { setProfile(null); setLoading(false); }
    }
  );

  return () => {
    subscription.unsubscribe();
    clearTimeout(timeout);
  };
}, []);

  const fetchProfile = async (userId) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error || !data) {
      // Profile missing — sign out cleanly
      console.log("Profile not found, signing out");
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
    } else {
      setProfile(data);
    }
  } catch (err) {
    console.log("fetchProfile error:", err);
    await supabase.auth.signOut();
  } finally {
    setLoading(false);
  }
};

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setPage("login");
  };

  if (loading)
    return <div className="loading-screen">LOADING...</div>;

  if (session && profile)
    return <ChatWindow user={profile} onLogout={handleLogout} />;

  if (page === "register")
    return <Register onSwitch={() => setPage("login")} />;

  return <Login onSwitch={() => setPage("register")} />;
}