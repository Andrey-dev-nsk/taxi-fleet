<script setup lang="ts">
definePageMeta({ layout: false })

const toast = useToast()
const { user } = useAuth()
const isLoading = ref(false)
const form = reactive({ login: 'admin', password: '' })

async function handleLogin() {
  isLoading.value = true
  try {
    const res = await $fetch<{ user: { login: string; role: string } }>('/api/auth/login', {
      method: 'POST',
      body: form,
    })
    user.value = res.user
    toast.add({ title: 'Добро пожаловать в смену', description: `Вход выполнен: ${res.user.role}`, color: 'success' })
    await navigateTo('/')
  } catch (error: any) {
    toast.add({ title: 'Ошибка входа', description: error?.data?.statusMessage || 'Неверный логин или пароль', color: 'error' })
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
    <UCard class="w-full max-w-md">
      <template #header>
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-lg">Т</div>
          <div>
            <h1 class="text-lg font-bold text-gray-900 dark:text-white">ТаксоПарк CRM</h1>
            <p class="text-xs text-gray-500">Авторизация диспетчера и администратора</p>
          </div>
        </div>
      </template>

      <form class="space-y-4" @submit.prevent="handleLogin">
        <UFormField label="Логин" required>
          <UInput v-model="form.login" icon="i-lucide-user" placeholder="admin" class="w-full" required />
        </UFormField>

        <UFormField label="Пароль" required>
          <UInput v-model="form.password" type="password" icon="i-lucide-lock" placeholder="••••••" class="w-full" required />
        </UFormField>

        <UButton type="submit" block size="md" :loading="isLoading">Войти в систему</UButton>
      </form>

      <template #footer>
        <p class="text-xs text-center text-gray-400">
          Демо-доступ: логин <span class="font-mono text-gray-300">admin</span> / пароль <span class="font-mono text-gray-300">secret</span>
        </p>
      </template>
    </UCard>
  </div>
</template>
