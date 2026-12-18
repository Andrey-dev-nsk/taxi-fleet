export default defineEventHandler((event) => {
  deleteCookie(event, "fleet_session", { path: "/" });
  return { success: true };
});
