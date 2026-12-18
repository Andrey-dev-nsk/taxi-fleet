export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser } = useAuth();

  // Если в стейте ещё пусто, запрашиваем сессию с сервера
  if (!user.value) {
    await fetchUser();
  }

  // Если не авторизован и идёт не на /login -> отправляем на страницу входа
  if (!user.value && to.path !== "/login") {
    return navigateTo("/login");
  }

  // Если уже вошёл и пытается открыть /login -> возвращаем на пульт
  if (user.value && to.path === "/login") {
    return navigateTo("/");
  }
});
