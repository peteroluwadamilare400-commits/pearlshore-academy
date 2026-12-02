/* Pearlshore Academy administrator dashboard */
(() => {
  "use strict";

  const client = window.supabaseClient;
  const status = document.getElementById("status");
  const panel = document.getElementById("adminPanel");
  const rows = document.getElementById("studentRows");
  const logout = document.getElementById("logout");

  const setStatus = (text) => {
    if (status) status.textContent = text;
  };

  if (!client) {
    setStatus("Supabase connection unavailable. Please reload and try again.");
    return;
  }

  async function loadStudents() {
    setStatus("Loading student profiles...");
    const { data, error } = await client
      .from("academy_student_profiles")
      .select("user_id, full_name, class_level")
      .order("full_name", { ascending: true });

    if (error) throw error;

    rows.replaceChildren();
    for (const profile of data || []) {
      const row = document.createElement("tr");
      row.dataset.userId = profile.user_id;

      const idCell = document.createElement("td");
      idCell.className = "student-id";
      idCell.textContent = profile.user_id;

      const nameCell = document.createElement("td");
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.name = "full_name";
      nameInput.value = profile.full_name || "";
      nameInput.maxLength = 200;
      nameInput.setAttribute("aria-label", `Full name for ${profile.user_id}`);
      nameCell.append(nameInput);

      const classCell = document.createElement("td");
      const classInput = document.createElement("input");
      classInput.type = "text";
      classInput.name = "class_level";
      classInput.value = profile.class_level || "";
      classInput.maxLength = 100;
      classInput.setAttribute("aria-label", `Class for ${profile.user_id}`);
      classCell.append(classInput);

      const actionCell = document.createElement("td");
      const save = document.createElement("button");
      save.type = "button";
      save.className = "save-student";
      save.textContent = "Save";
      actionCell.append(save);

      row.append(idCell, nameCell, classCell, actionCell);
      rows.append(row);
    }

    setStatus(data?.length ? `Loaded ${data.length} student profile(s).` : "No student profiles found.");
  }

  async function initialize() {
    const { data: { session }, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session) {
      location.replace("/practicals/login.html");
      return false;
    }

    const { data: isAdmin, error: roleError } = await client.rpc("is_current_user_admin");
    if (roleError || isAdmin !== true) {
      setStatus("Access denied. This account is not an administrator.");
      return false;
    }

    if (panel) panel.hidden = false;
    await loadStudents();
    return true;
  }

  rows?.addEventListener("click", async (event) => {
    const button = event.target.closest("button.save-student");
    if (!button) return;

    const row = button.closest("tr");
    const userId = row?.dataset.userId;
    const fullName = row?.querySelector('[name="full_name"]')?.value.trim();
    const classLevel = row?.querySelector('[name="class_level"]')?.value.trim();
    if (!userId || !fullName || !classLevel) {
      setStatus("Full name and class are required.");
      return;
    }

    button.disabled = true;
    setStatus("Saving student profile...");
    try {
      const { data, error } = await client
        .from("academy_student_profiles")
        .update({ full_name: fullName, class_level: classLevel })
        .eq("user_id", userId)
        .select("user_id")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        setStatus("Profile was not updated. Check that the profile exists and database permissions allow this change.");
        return;
      }
      setStatus("Student profile updated.");
    } catch (error) {
      console.error("Student profile update failed:", error);
      setStatus("Could not update this profile. Verify the database permissions and try again.");
    } finally {
      button.disabled = false;
    }
  });

  logout?.addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) {
      setStatus("Could not sign out. Please try again.");
      return;
    }
    location.replace("/practicals/login.html");
  });

  initialize().catch((error) => {
    console.error("Admin dashboard initialization failed:", error);
    setStatus("Could not load the administrator dashboard. Check the connection and database permissions.");
  });
})();
