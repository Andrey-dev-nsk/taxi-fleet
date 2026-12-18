<script setup lang="ts">
const { data: cars } = await useFetch('/api/cars')
const { data: drivers } = await useFetch('/api/drivers')
const { data: transactions } = await useFetch('/api/transactions')

const stats = computed(() => {
  const allCars = cars.value || []
  const allDrivers = drivers.value || []

  return {
    totalCars: allCars.length,
    rentedCount: allCars.filter((c: any) => c.status === 'RENTED').length,
    availableCount: allCars.filter((c: any) => c.status === 'AVAILABLE').length,
    totalDebt: allDrivers
      .filter((d: any) => d.balance < 0)
      .reduce((sum: number, d: any) => sum + Math.abs(d.balance), 0),
    totalDeposit: allDrivers.reduce((sum: number, d: any) => sum + d.deposit, 0),
  }
})

const debtors = computed(() => (drivers.value || []).filter((d: any) => d.balance < 0))
const recentTransactions = computed(() => (transactions.value || []).slice(0, 5))
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Пульт таксопарка</h2>
      <p class="text-gray-500 mt-1">Оперативная сводка по линии, задолженностям и движению средств</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <UCard>
        <div class="text-sm text-gray-500">На линии (в аренде)</div>
        <div class="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
          {{ stats.rentedCount }} <span class="text-sm font-normal text-gray-500">из {{ stats.totalCars }} авто</span>
        </div>
      </UCard>

      <UCard>
        <div class="text-sm text-gray-500">Свободно в парке</div>
        <div class="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
          {{ stats.availableCount }} <span class="text-sm font-normal text-gray-500">готовы к выдаче</span>
        </div>
      </UCard>

      <UCard>
        <div class="text-sm text-gray-500">Долг водителей</div>
        <div class="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
          {{ stats.totalDebt.toLocaleString('ru-RU') }} ₽
        </div>
      </UCard>

      <UCard>
        <div class="text-sm text-gray-500">Депозитный фонд</div>
        <div class="text-2xl font-bold text-gray-900 dark:text-white mt-1">
          {{ stats.totalDeposit.toLocaleString('ru-RU') }} ₽
        </div>
      </UCard>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <UCard>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="font-semibold text-gray-900 dark:text-white">Водители с задолженностью</h3>
            <UButton to="/drivers" size="xs" variant="ghost">Все водители</UButton>
          </div>
        </template>

        <div v-if="debtors.length === 0" class="text-sm text-gray-500 py-4 text-center">
          Должников нет — у всех водителей положительный или нулевой баланс.
        </div>

        <div v-else class="divide-y divide-gray-200 dark:divide-gray-800">
          <div v-for="driver in debtors" :key="driver.id" class="py-3 flex items-center justify-between">
            <div>
              <div class="font-medium text-gray-900 dark:text-white">{{ driver.fullName }}</div>
              <div class="text-xs text-gray-500">{{ driver.phone }}</div>
            </div>
            <div class="font-mono font-semibold text-red-600 dark:text-red-400">
              {{ driver.balance.toLocaleString('ru-RU') }} ₽
            </div>
          </div>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="font-semibold text-gray-900 dark:text-white">Последние операции в кассе</h3>
            <UButton to="/finance" size="xs" variant="ghost">Вся касса</UButton>
          </div>
        </template>

        <div v-if="recentTransactions.length === 0" class="text-sm text-gray-500 py-4 text-center">
          Операций пока нет.
        </div>

        <div v-else class="divide-y divide-gray-200 dark:divide-gray-800">
          <div v-for="tx in recentTransactions" :key="tx.id" class="py-3 flex items-center justify-between gap-4">
            <div class="min-w-0">
              <div class="font-medium text-gray-900 dark:text-white truncate">{{ tx.driver.fullName }}</div>
              <div class="text-xs text-gray-500 truncate">{{ tx.description || tx.type }}</div>
            </div>
            <div
              class="font-mono font-semibold whitespace-nowrap"
              :class="tx.amount > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'"
            >
              {{ tx.amount > 0 ? `+${tx.amount.toLocaleString('ru-RU')}` : tx.amount.toLocaleString('ru-RU') }} ₽
            </div>
          </div>
        </div>
      </UCard>
    </div>
  </div>
</template>
