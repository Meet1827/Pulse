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
    const timeout = setTimeout(() => setLoading(false), 5000);

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      clearTimeout(timeout);
      setSession(session);
      if (session) {
        await fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        console.log("Auth change:", _event, session?.user?.id);
        if (_event === "SIGNED_IN" && session) {
          setSession(session);
          await fetchProfile(session.user.id);
        } else if (_event === "SIGNED_OUT") {
          setSession(null);
          setProfile(null);
          setLoading(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const fetchProfile = async (userId) => {
    try {
      // maybeSingle() returns null instead of error when no row found
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      console.log("Profile fetch:", data, error);

      if (data) {
        setProfile(data);
      } else {
        setProfile(null);
      }
    } catch (err) {
      console.log("fetchProfile error:", err);
      setProfile(null);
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