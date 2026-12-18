export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  const validLogin = process.env.ADMIN_LOGIN || "admin";
  const validPassword = process.env.ADMIN_PASSWORD || "secret";

  if (body.login !== validLogin || body.password !== validPassword) {
    throw createError({
      statusCode: 401,
      statusMessage: "Неверный логин или пароль диспетчера",
    });
  }

  // Ставим защищённую HTTP-only куку на 7 дней
  setCookie(event, "fleet_session", validLogin, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return { user: { login: validLogin, role: "Диспетчер #1" } };
});
