<script setup lang="ts">
const { user, logout } = useAuth()

const navigation = [
  [
    {
      label: 'Пульт парка',
      icon: 'i-lucide-layout-dashboard',
      to: '/',
    },
    {
      label: 'Автопарк',
      icon: 'i-lucide-car',
      to: '/cars',
    },
    {
      label: 'Водители',
      icon: 'i-lucide-users',
      to: '/drivers',
    },
    {
      label: 'Аренда и договоры',
      icon: 'i-lucide-file-text',
      to: '/rentals',
    },
    {
      label: 'Финансы и касса',
      icon: 'i-lucide-wallet',
      to: '/finance',
    },
  ],
]
</script>

<template>
  <div class="flex min-h-screen bg-gray-50 dark:bg-gray-950">
    <!-- Левая боковая панель -->
    <aside class="w-64 shrink-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col">
      <!-- Логотип таксопарка -->
      <div class="h-16 px-6 flex items-center gap-3 border-b border-gray-200 dark:border-gray-800">
        <div class="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold">
          Т
        </div>
        <div>
          <div class="font-semibold text-gray-900 dark:text-white leading-tight">
            ТаксоПарк CRM
          </div>
          <div class="text-xs text-gray-500">
            Управление арендой
          </div>
        </div>
      </div>

      <!-- Меню разделов -->
      <div class="p-4 flex-1">
        <UNavigationMenu
          orientation="vertical"
          :items="navigation"
          class="w-full"
        />
      </div>

      <!-- Нижний блок статуса -->
      <div class="p-4 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-500">
        Смена: {{ user?.role || 'Диспетчер #1' }}
      </div>
    </aside>

    <!-- Правая рабочая область -->
    <div class="flex-1 flex flex-col min-w-0">
      <header class="h-16 px-8 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center justify-between">
        <h1 class="text-lg font-medium text-gray-900 dark:text-white">
          Рабочее место диспетчера
        </h1>

        <div class="flex items-center gap-3">
          <UColorModeButton />
          <UButton
            color="error"
            variant="soft"
            icon="i-lucide-log-out"
            size="sm"
            @click="logout"
          >
            Выйти
          </UButton>
        </div>
      </header>

      <main class="flex-1 p-8">
        <slot />
      </main>
    </div>
  </div>
</template>
