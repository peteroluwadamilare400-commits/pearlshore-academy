(async () => {
  const c = window.supabaseClient;

  try {
    const {
      data: { session },
      error,
    } = await c.auth.getSession();

    if (error) throw error;
    if (!session) {
      location.replace("/practicals/login.html");
      return;
    }

    const welcome = document.getElementById("welcome");
    if (welcome) {
      welcome.textContent = "Signed in as " + session.user.email;
    }

    const logout = document.getElementById("logout");
    if (logout) {
      logout.onclick = async () => {
        const { error: logoutError } = await c.auth.signOut();
        if (logoutError) {
          console.error("Sign-out failed:", logoutError);
          return;
        }
        location.replace("/practicals/login.html");
      };
    }
  } catch (error) {
    console.error("Dashboard session check failed:", error);
    location.replace("/practicals/login.html");
  }
})();
