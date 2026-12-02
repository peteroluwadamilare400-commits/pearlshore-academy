(async () => {
  const c = window.supabaseClient;
  const status = document.getElementById("status");

  if (!c) {
    if (status) {
      status.textContent = "Supabase connection unavailable. Please reload and try again.";
    }
    return;
  }

  try {
    const {
      data: { session },
      error: sessionError,
    } = await c.auth.getSession();

    if (sessionError) throw sessionError;
    if (!session) {
      location.replace("/practicals/login.html");
      return;
    }

    const { data, error } = await c.rpc("is_current_user_admin");
    if (error || data !== true) {
      if (status) {
        status.textContent =
          "Access denied. This account is not an administrator.";
      }
      return;
    }

    if (status) {
      status.textContent =
        "Administrator access verified for " + session.user.email + ".";
    }

    const logout = document.getElementById("logout");
    if (logout) {
      logout.onclick = async () => {
        const { error: logoutError } = await c.auth.signOut();
        if (logoutError) {
          if (status) status.textContent = "Could not sign out. Please try again.";
          return;
        }
        location.replace("/practicals/login.html");
      };
    }
  } catch (error) {
    if (status) {
      status.textContent = "Could not verify administrator access. Please try again.";
    }
    console.error("Admin access check failed:", error);
  }
})();
