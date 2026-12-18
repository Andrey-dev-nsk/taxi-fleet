<script setup lang="ts">
const toast = useToast()

// 1. Загружаем список автомобилей с сервера
const { data: cars, pending, refresh } = await useFetch('/api/cars')

// 2. Состояние модального окна и формы добавления авто
const isOpen = ref(false)
const isSubmitting = ref(false)
const changingStatusId = ref<number | null>(null)

const form = reactive({
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  plateNumber: '',
  vin: '',
  tariff: 'Эконом',
  dailyRate: 1800,
  mileage: 0,
})

const tariffs = ['Эконом', 'Комфорт', 'Комфорт+', 'Бизнес']

function resetForm() {
  form.brand = ''
  form.model = ''
  form.year = new Date().getFullYear()
  form.plateNumber = ''
  form.vin = ''
  form.tariff = 'Эконом'
  form.dailyRate = 1800
  form.mileage = 0
}

// 3. Отправка новой машины в базу через POST /api/cars
async function createCar() {
  isSubmitting.value = true
  try {
    await $fetch('/api/cars', {
      method: 'POST',
      body: form,
    })

    toast.add({
      title: 'Автомобиль добавлен',
      description: `${form.brand} ${form.model} (${form.plateNumber.toUpperCase()}) успешно внесён в парк`,
      color: 'success',
    })

    isOpen.value = false
    resetForm()
    await refresh()
  } catch (error: any) {
    toast.add({
      title: 'Ошибка при сохранении',
      description: error?.data?.statusMessage || 'Проверьте правильность заполнения полей',
      color: 'error',
    })
  } finally {
    isSubmitting.value = false
  }
}

// 4. Перевод машины на ТО или возврат в парк (PATCH /api/cars/[id]/status)
async function toggleMaintenance(car: any) {
  const nextStatus = car.status === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE'
  changingStatusId.value = car.id
  try {
    await $fetch(`/api/cars/${car.id}/status`, {
      method: 'PATCH',
      body: { status: nextStatus },
    })

    toast.add({
      title: nextStatus === 'MAINTENANCE' ? 'Отправлена на ТО' : 'Вернулась в строй',
      description: `${car.brand} ${car.model} (${car.plateNumber})`,
      color: 'success',
    })

    await refresh()
  } catch (error: any) {
    toast.add({
      title: 'Ошибка смены статуса',
      description: error?.data?.statusMessage || 'Не удалось обновить статус',
      color: 'error',
    })
  } finally {
    changingStatusId.value = null
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'AVAILABLE':
      return { label: 'Свободна', color: 'success' as const }
    case 'RENTED':
      return { label: 'В аренде', color: 'info' as const }
    case 'MAINTENANCE':
      return { label: 'На ТО / Ремонте', color: 'warning' as const }
    default:
      return { label: status, color: 'neutral' as const }
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Шапка страницы -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">
          Автопарк
        </h2>
        <p class="text-gray-500 mt-1">
          Управление автомобилями, тарифами и текущими статусами на линии
        </p>
      </div>

      <UButton
        icon="i-lucide-plus"
        size="md"
        @click="isOpen = true"
      >
        Добавить автомобиль
      </UButton>
    </div>

    <!-- Таблица автомобилей -->
    <UCard :ui="{ body: 'p-0' }">
      <div v-if="pending" class="p-8 text-center text-gray-500">
        Загрузка списка автомобилей...
      </div>

      <div v-else-if="!cars || cars.length === 0" class="p-8 text-center text-gray-500">
        В автопарке пока нет ни одной машины. Нажмите «Добавить автомобиль», чтобы начать.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-212.5 text-sm text-left">
          <thead class="text-xs uppercase bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th class="px-6 py-3.5 text-left">Автомобиль</th>
              <th class="px-6 py-3.5 text-left">Госномер</th>
              <th class="px-6 py-3.5 text-left">Тариф</th>
              <th class="px-6 py-3.5 text-left">Ставка / сутки</th>
              <th class="px-6 py-3.5 text-left">Пробег</th>
              <th class="px-6 py-3.5 text-left">Статус</th>
              <th class="px-6 py-3.5 text-left">Текущий водитель</th>
              <th class="px-6 py-3.5 text-right">Управление</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 dark:divide-gray-800">
            <tr
              v-for="car in cars"
              :key="car.id"
              class="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition-colors"
            >
              <td class="px-6 py-4 text-left">
                <div class="font-medium text-gray-900 dark:text-white">
                  {{ car.brand }} {{ car.model }}
                </div>
                <div class="text-xs text-gray-500">
                  {{ car.year }} г. {{ car.vin ? `• VIN: ${car.vin}` : '' }}
                </div>
              </td>

              <td class="px-6 py-4 text-left whitespace-nowrap">
                <span class="font-mono font-semibold px-2.5 py-1 rounded bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600">
                  {{ car.plateNumber }}
                </span>
              </td>

              <td class="px-6 py-4 text-left text-gray-700 dark:text-gray-300">
                {{ car.tariff }}
              </td>

              <td class="px-6 py-4 text-left font-medium text-gray-900 dark:text-white whitespace-nowrap">
                {{ car.dailyRate.toLocaleString('ru-RU') }} ₽
              </td>

              <td class="px-6 py-4 text-left text-gray-500 dark:text-gray-400 whitespace-nowrap">
                {{ car.mileage.toLocaleString('ru-RU') }} км
              </td>

              <td class="px-6 py-4 text-left whitespace-nowrap">
                <UBadge
                  :color="getStatusBadge(car.status).color"
                  variant="subtle"
                >
                  {{ getStatusBadge(car.status).label }}
                </UBadge>
              </td>

              <td class="px-6 py-4 text-left">
                <div v-if="car.rentals?.[0]?.driver">
                  <div class="font-medium text-gray-900 dark:text-white">
                    {{ car.rentals[0]?.driver.fullName }}
                  </div>
                  <div class="text-xs text-gray-500">
                    {{ car.rentals[0]?.driver.phone }}
                  </div>
                </div>
                <span v-else class="text-xs text-gray-400">
                  Не назначен
                </span>
              </td>

              <td class="px-6 py-4 text-right whitespace-nowrap">
                <UButton
                  v-if="car.status !== 'RENTED'"
                  size="xs"
                  :color="car.status === 'MAINTENANCE' ? 'success' : 'neutral'"
                  variant="soft"
                  :icon="car.status === 'MAINTENANCE' ? 'i-lucide-check' : 'i-lucide-wrench'"
                  :loading="changingStatusId === car.id"
                  @click="toggleMaintenance(car)"
                >
                  {{ car.status === 'MAINTENANCE' ? 'Вернуть в парк' : 'На ТО' }}
                </UButton>
                <span v-else class="text-xs text-gray-400">
                  На линии
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>

    <!-- Модальное окно добавления машины -->
    <UModal v-model:open="isOpen" title="Новый автомобиль" description="Заполните данные транспортного средства для постановки на баланс парка">
      <template #body>
        <form id="create-car-form" class="space-y-4" @submit.prevent="createCar">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UFormField label="Марка *" required>
              <UInput v-model="form.brand" placeholder="Например: Kia" class="w-full" required />
            </UFormField>

            <UFormField label="Модель *" required>
              <UInput v-model="form.model" placeholder="Например: Rio" class="w-full" required />
            </UFormField>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UFormField label="Госномер *" required>
              <UInput v-model="form.plateNumber" placeholder="А123ВС154" class="w-full uppercase" required />
            </UFormField>

            <UFormField label="Год выпуска">
              <UInput v-model.number="form.year" type="number" min="2000" max="2030" class="w-full" />
            </UFormField>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UFormField label="Тариф">
              <USelect v-model="form.tariff" :items="tariffs" class="w-full" />
            </UFormField>

            <UFormField label="Ставка в сутки (₽) *" required>
              <UInput v-model.number="form.dailyRate" type="number" min="500" step="50" class="w-full" required />
            </UFormField>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UFormField label="Текущий пробег (км)">
              <UInput v-model.number="form.mileage" type="number" min="0" class="w-full" />
            </UFormField>

            <UFormField label="VIN-номер">
              <UInput v-model="form.vin" placeholder="17 символов" class="w-full uppercase" />
            </UFormField>
          </div>
        </form>
      </template>

      <template #footer>
        <div class="flex justify-end gap-3 w-full">
          <UButton color="neutral" variant="ghost" @click="isOpen = false">
            Отмена
          </UButton>
          <UButton type="submit" form="create-car-form" :loading="isSubmitting">
            Сохранить в парк
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
