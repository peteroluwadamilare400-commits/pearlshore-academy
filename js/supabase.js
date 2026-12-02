/* Shared Supabase browser client configuration.
 * The publishable key is intended for public browser use; never use a service-role key here.
 */
(() => {
  if (window.supabaseClient) return;

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("Supabase JavaScript library is unavailable.");
    return;
  }

  const SUPABASE_URL = "https://jilojjpubowilzhpvcsu.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_HQlal2yCVYP8sv8Fb8mp6A_HLNf3q0N";

  window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
})();
