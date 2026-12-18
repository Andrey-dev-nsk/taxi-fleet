<script setup lang="ts">
const toast = useToast()

const { data: rentals, pending, refresh: refreshRentals } = await useFetch('/api/rentals')
const { data: cars, refresh: refreshCars } = await useFetch('/api/cars')
const { data: drivers, refresh: refreshDrivers } = await useFetch('/api/drivers')

const availableCars = computed(() => {
  return (cars.value || [])
    .filter((car: any) => car.status === 'AVAILABLE')
    .map((car: any) => ({
      label: `${car.brand} ${car.model} (${car.plateNumber}) — ${car.dailyRate} ₽/сут`,
      value: car.id,
      dailyRate: car.dailyRate,
    }))
})

const availableDrivers = computed(() => {
  return (drivers.value || [])
    .filter((driver: any) => !driver.isBlocked && (!driver.rentals || driver.rentals.length === 0))
    .map((driver: any) => ({
      label: `${driver.fullName} (${driver.phone})`,
      value: driver.id,
    }))
})

const isOpen = ref(false)
const isSubmitting = ref(false)
const completingId = ref<number | null>(null)
const schedules = ['6/1', '7/0', '5/2', '2/2']

const form = reactive({
  carId: undefined as number | undefined,
  driverId: undefined as number | undefined,
  dailyRate: 1800,
  schedule: '6/1',
})

watch(() => form.carId, (newCarId) => {
  const selected = availableCars.value.find((c: any) => c.value === newCarId)
  if (selected) {
    form.dailyRate = selected.dailyRate
  }
})

function resetForm() {
  form.carId = undefined
  form.driverId = undefined
  form.dailyRate = 1800
  form.schedule = '6/1'
}

async function refreshAll() {
  await Promise.all([refreshRentals(), refreshCars(), refreshDrivers()])
}

async function createRental() {
  if (!form.carId || !form.driverId) {
    toast.add({
      title: 'Не заполнены поля',
      description: 'Выберите автомобиль и водителя из списка',
      color: 'warning',
    })
    return
  }

  isSubmitting.value = true
  try {
    await $fetch('/api/rentals', { method: 'POST', body: form })
    toast.add({
      title: 'Автомобиль выдан',
      description: 'Договор аренды активирован, статус машины изменён',
      color: 'success',
    })
    isOpen.value = false
    resetForm()
    await refreshAll()
  } catch (error: any) {
    toast.add({
      title: 'Ошибка при выдаче',
      description: error?.data?.statusMessage || 'Не удалось оформить договор',
      color: 'error',
    })
  } finally {
    isSubmitting.value = false
  }
}

async function completeRental(rentalId: number) {
  completingId.value = rentalId
  try {
    await $fetch(`/api/rentals/${rentalId}/complete`, { method: 'POST' })
    toast.add({
      title: 'Автомобиль принят',
      description: 'Договор закрыт, автомобиль снова доступен для выдачи',
      color: 'success',
    })
    await refreshAll()
  } catch (error: any) {
    toast.add({
      title: 'Ошибка при закрытии договора',
      description: error?.data?.statusMessage || 'Попробуйте ещё раз',
      color: 'error',
    })
  } finally {
    completingId.value = null
  }
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Аренда и договоры</h2>
        <p class="text-gray-500 mt-1">Выдача автомобилей на линию, контроль графиков и приёмка с линии</p>
      </div>
      <UButton icon="i-lucide-key-round" size="md" @click="isOpen = true">Выдать авто</UButton>
    </div>

    <UCard :ui="{ body: 'p-0' }">
      <div v-if="pending" class="p-8 text-center text-gray-500">Загрузка договоров аренды...</div>
      <div v-else-if="!rentals || rentals.length === 0" class="p-8 text-center text-gray-500">
        Активных и архивных договоров пока нет.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-212.5 text-sm text-left">
          <thead class="text-xs uppercase bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th class="px-6 py-3.5 text-left">№</th>
              <th class="px-6 py-3.5 text-left">Автомобиль</th>
              <th class="px-6 py-3.5 text-left">Водитель</th>
              <th class="px-6 py-3.5 text-left">Ставка / График</th>
              <th class="px-6 py-3.5 text-left">Период</th>
              <th class="px-6 py-3.5 text-left">Статус</th>
              <th class="px-6 py-3.5 text-right">Действия</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 dark:divide-gray-800">
            <tr v-for="rental in rentals" :key="rental.id" class="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
              <td class="px-6 py-4 font-mono text-gray-500">#{{ rental.id }}</td>
              <td class="px-6 py-4">
                <div class="font-medium text-gray-900 dark:text-white">{{ rental.car.brand }} {{ rental.car.model }}</div>
                <div class="mt-0.5">
                  <span class="font-mono text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600">
                    {{ rental.car.plateNumber }}
                  </span>
                </div>
              </td>
              <td class="px-6 py-4">
                <div class="font-medium text-gray-900 dark:text-white">{{ rental.driver.fullName }}</div>
                <div class="text-xs text-gray-500">{{ rental.driver.phone }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="font-medium text-gray-900 dark:text-white">{{ rental.dailyRate.toLocaleString('ru-RU') }} ₽ / сут</div>
                <div class="text-xs text-gray-500">График: {{ rental.schedule }}</div>
              </td>
              <td class="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                <div>Выдана: {{ formatDate(rental.startDate) }}</div>
                <div v-if="rental.endDate">Сдана: {{ formatDate(rental.endDate) }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <UBadge :color="rental.status === 'ACTIVE' ? 'info' : 'neutral'" variant="subtle">
                  {{ rental.status === 'ACTIVE' ? 'В аренде' : 'Завершён' }}
                </UBadge>
              </td>
              <td class="px-6 py-4 text-right whitespace-nowrap">
                <UButton
                  v-if="rental.status === 'ACTIVE'"
                  size="xs"
                  color="warning"
                  variant="soft"
                  icon="i-lucide-check-circle"
                  :loading="completingId === rental.id"
                  @click="completeRental(rental.id)"
                >
                  Принять авто
                </UButton>
                <span v-else class="text-xs text-gray-400">Закрыт</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>

    <UModal v-model:open="isOpen" title="Выдача автомобиля в аренду" description="Выберите свободный автомобиль и водителя">
      <template #body>
        <form id="create-rental-form" class="space-y-4" @submit.prevent="createRental">
          <UFormField label="Свободный автомобиль *" required>
            <USelect v-model="form.carId" :items="availableCars" value-key="value" placeholder="Выберите автомобиль..." class="w-full" />
          </UFormField>

          <UFormField label="Водитель *" required>
            <USelect v-model="form.driverId" :items="availableDrivers" value-key="value" placeholder="Выберите водителя..." class="w-full" />
          </UFormField>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UFormField label="Ставка аренды (₽/сут) *" required>
              <UInput v-model.number="form.dailyRate" type="number" min="500" step="50" class="w-full" required />
            </UFormField>
            <UFormField label="График работы">
              <USelect v-model="form.schedule" :items="schedules" class="w-full" />
            </UFormField>
          </div>
        </form>
      </template>

      <template #footer>
        <div class="flex justify-end gap-3 w-full">
          <UButton color="neutral" variant="ghost" @click="isOpen = false">Отмена</UButton>
          <UButton type="submit" form="create-rental-form" :loading="isSubmitting">Оформить выдачу</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
