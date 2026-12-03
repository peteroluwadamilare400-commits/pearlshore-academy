/* Administrator password recovery handler. */
(() => {
  "use strict";

  const client = window.supabaseClient;
  if (!client) {
    alert("Supabase connection unavailable. Please reload and try again.");
    return;
  }

  let adminRecoveryVerified = false;

  const { data: { subscription } } = client.auth.onAuthStateChange(
    (event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        adminRecoveryVerified = true;
      }
    }
  );

  async function checkAdminResetSession() {
    const { data: { session }, error } = await client.auth.getSession();

    if (error || !session) {
      alert(
        "Your administrator recovery session is invalid or expired. Request a new reset link."
      );
      window.location.href = "forgot-password.html";
      return false;
    }

    return true;
  }

  document
    .getElementById("updatePasswordForm")
    ?.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!adminRecoveryVerified) {
        alert("Please use a valid administrator recovery link.");
        return;
      }

      if (!(await checkAdminResetSession())) return;

      const newPassword = document.getElementById("password")?.value;
      const confirmPassword = document.getElementById("confirmPassword")?.value;

      if (!newPassword || newPassword.length < 8) {
        alert("Password must contain at least 8 characters.");
        return;
      }

      if (newPassword !== confirmPassword) {
        alert("Passwords do not match.");
        return;
      }

      const { error } = await client.auth.updateUser({ password: newPassword });

      if (error) {
        console.error("Password update failed:", error.message);
        alert(error.message);
        return;
      }

      alert("Administrator password updated successfully.");
      subscription.unsubscribe();
      window.location.href = "login.html";
    });
})();
