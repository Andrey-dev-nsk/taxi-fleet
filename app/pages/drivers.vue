<script setup lang="ts">
const toast = useToast()
const { data: drivers, pending, refresh } = await useFetch('/api/drivers')

const isOpen = ref(false)
const isSubmitting = ref(false)
const form = reactive({ fullName: '', phone: '', licenseNumber: '', balance: 0, deposit: 0 })

function resetForm() {
  form.fullName = ''
  form.phone = ''
  form.licenseNumber = ''
  form.balance = 0
  form.deposit = 0
}

async function createDriver() {
  isSubmitting.value = true
  try {
    await $fetch('/api/drivers', { method: 'POST', body: form })
    toast.add({ title: 'Водитель зарегистрирован', description: `${form.fullName} добавлен в базу`, color: 'success' })
    isOpen.value = false
    resetForm()
    await refresh()
  } catch (error: any) {
    toast.add({ title: 'Ошибка при регистрации', description: error?.data?.statusMessage || 'Проверьте поля', color: 'error' })
  } finally {
    isSubmitting.value = false
  }
}

function getBalanceClass(balance: number) {
  if (balance > 0) return 'text-green-600 dark:text-green-400 font-semibold'
  if (balance < 0) return 'text-red-600 dark:text-red-400 font-semibold'
  return 'text-gray-500 font-medium'
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Водители</h2>
        <p class="text-gray-500 mt-1">База водителей, текущие балансы, депозиты и закреплённые автомобили</p>
      </div>
      <UButton icon="i-lucide-user-plus" size="md" @click="isOpen = true">Добавить водителя</UButton>
    </div>

    <UCard :ui="{ body: 'p-0' }">
      <div v-if="pending" class="p-8 text-center text-gray-500">Загрузка списка водителей...</div>
      <div v-else-if="!drivers || drivers.length === 0" class="p-8 text-center text-gray-500">В базе пока нет водителей.</div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-200 text-sm text-left">
          <thead class="text-xs uppercase bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th class="px-6 py-3.5 text-left">ФИО водителя</th>
              <th class="px-6 py-3.5 text-left">Телефон / ВУ</th>
              <th class="px-6 py-3.5 text-left">Текущий баланс</th>
              <th class="px-6 py-3.5 text-left">Депозит (залог)</th>
              <th class="px-6 py-3.5 text-left">Автомобиль</th>
              <th class="px-6 py-3.5 text-left">Статус</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 dark:divide-gray-800">
            <tr v-for="driver in drivers" :key="driver.id" class="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
              <td class="px-6 py-4 font-medium text-gray-900 dark:text-white">{{ driver.fullName }}</td>
              <td class="px-6 py-4">
                <div class="font-medium text-gray-900 dark:text-white">{{ driver.phone }}</div>
                <div class="text-xs text-gray-400 font-mono mt-0.5">ВУ: {{ driver.licenseNumber }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap" :class="getBalanceClass(driver.balance)">
                {{ driver.balance > 0 ? `+${driver.balance.toLocaleString('ru-RU')}` : driver.balance.toLocaleString('ru-RU') }} ₽
              </td>
              <td class="px-6 py-4 font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                {{ driver.deposit.toLocaleString('ru-RU') }} ₽
              </td>
              <td class="px-6 py-4">
                <div v-if="driver.rentals?.[0]?.car" class="flex items-center gap-2">
                  <span class="text-gray-900 dark:text-white font-medium">{{ driver.rentals[0]?.car.brand }} {{ driver.rentals[0]?.car.model }}</span>
                  <span class="font-mono text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600">
                    {{ driver.rentals[0]?.car.plateNumber }}
                  </span>
                </div>
                <span v-else class="text-xs text-gray-400">Без машины</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <UBadge :color="driver.isBlocked ? 'error' : 'success'" variant="subtle">
                  {{ driver.isBlocked ? 'Заблокирован' : 'Активен' }}
                </UBadge>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>

    <UModal v-model:open="isOpen" title="Новый водитель" description="Введите данные, права и стартовый баланс водителя">
      <template #body>
        <form id="create-driver-form" class="space-y-4" @submit.prevent="createDriver">
          <UFormField label="ФИО полностью *" required>
            <UInput v-model="form.fullName" placeholder="Иванов Иван Иванович" class="w-full" required />
          </UFormField>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UFormField label="Телефон *" required>
              <UInput v-model="form.phone" placeholder="+79991234567" class="w-full" required />
            </UFormField>
            <UFormField label="Серия и номер ВУ *" required>
              <UInput v-model="form.licenseNumber" placeholder="54 12 345678" class="w-full uppercase" required />
            </UFormField>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UFormField label="Стартовый баланс (₽)">
              <UInput v-model.number="form.balance" type="number" step="100" class="w-full" />
            </UFormField>
            <UFormField label="Стартовый депозит (₽)">
              <UInput v-model.number="form.deposit" type="number" min="0" step="500" class="w-full" />
            </UFormField>
          </div>
        </form>
      </template>
      <template #footer>
        <div class="flex justify-end gap-3 w-full">
          <UButton color="neutral" variant="ghost" @click="isOpen = false">Отмена</UButton>
          <UButton type="submit" form="create-driver-form" :loading="isSubmitting">Сохранить водителя</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
