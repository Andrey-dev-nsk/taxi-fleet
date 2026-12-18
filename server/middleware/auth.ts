export default defineEventHandler((event) => {
  const url = getRequestURL(event).pathname;

  // Защищаем только API-роуты, кроме эндпоинтов самой авторизации
  if (url.startsWith("/api/") && !url.startsWith("/api/auth/")) {
    const session = getCookie(event, "fleet_session");

    if (!session) {
      throw createError({
        statusCode: 401,
        statusMessage: "Требуется авторизация",
      });
    }
  }
});
