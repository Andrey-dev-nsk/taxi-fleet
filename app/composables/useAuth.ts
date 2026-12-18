export const useAuth = () => {
  const user = useState<{ login: string; role: string } | null>(
    "auth_user",
    () => null,
  );

  // Проверка сессии (работает и на сервере при SSR, и в браузере)
  async function fetchUser() {
    try {
      const headers = useRequestHeaders(["cookie"]);
      const data = await $fetch<{
        user: { login: string; role: string } | null;
      }>("/api/auth/me", {
        headers,
      });
      user.value = data.user;
    } catch {
      user.value = null;
    }
  }

  // Выход из системы
  async function logout() {
    await $fetch("/api/auth/logout", { method: "POST" });
    user.value = null;
    await navigateTo("/login");
  }

  return {
    user,
    fetchUser,
    logout,
  };
};
