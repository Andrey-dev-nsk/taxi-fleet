export default defineEventHandler((event) => {
  const session = getCookie(event, "fleet_session");

  if (!session) {
    return { user: null };
  }

  return {
    user: {
      login: session,
      role: "Диспетчер #1",
    },
  };
});
