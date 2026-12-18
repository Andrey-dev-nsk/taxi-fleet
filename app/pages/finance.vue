<script setup lang="ts">
const toast = useToast()

const { data: transactions, pending, refresh: refreshTransactions } = await useFetch('/api/transactions')
const { data: drivers, refresh: refreshDrivers } = await useFetch('/api/drivers')

const driverOptions = computed(() => {
  return (drivers.value || []).map((d: any) => ({
    label: `${d.fullName} (Баланс: ${d.balance} ₽)`,
    value: d.id,
  }))
})

const operationTypes = [
  { label: 'Пополнение баланса (оплата от водителя)', value: 'PAYMENT' },
  { label: 'Списание за аренду вручную', value: 'RENT_CHARGE' },
  { label: 'Штраф ГИБДД / удержание', value: 'FINE' },
  { label: 'Пополнение депозита (залога)', value: 'DEPOSIT_HOLD' },
  { label: 'Возврат депозита водителю', value: 'DEPOSIT_REFUND' },
]

const isOpen = ref(false)
const isSubmitting = ref(false)
const isChargingDaily = ref(false)

const form = reactive({
  driverId: undefined as number | undefined,
  type: 'PAYMENT',
  amount: 1800,
  description: '',
})

function resetForm() {
  form.driverId = undefined
  form.type = 'PAYMENT'
  form.amount = 1800
  form.description = ''
}

async function createTransaction() {
  if (!form.driverId || !form.amount || form.amount <= 0) {
    toast.add({
      title: 'Проверьте данные',
      description: 'Выберите водителя и укажите сумму больше нуля',
      color: 'warning',
    })
    return
  }

  isSubmitting.value = true
  try {
    await $fetch('/api/transactions', { method: 'POST', body: form })
    toast.add({
      title: 'Операция проведена',
      description: 'Баланс водителя и журнал кассы обновлены',
      color: 'success',
    })
    isOpen.value = false
    resetForm()
    await Promise.all([refreshTransactions(), refreshDrivers()])
  } catch (error: any) {
    toast.add({
      title: 'Ошибка операции',
      description: error?.data?.statusMessage || 'Не удалось провести платёж',
      color: 'error',
    })
  } finally {
    isSubmitting.value = false
  }
}

async function runDailyCharge() {
  if (!confirm('Начислить суточную аренду всем активным водителям на линии?')) {
    return
  }

  isChargingDaily.value = true
  try {
    const result = await $fetch<{
      count: number
      skippedFreeDays: number
      blockedCount: number
      totalAmount: number
    }>('/api/transactions/charge-daily', { method: 'POST' })

    if (result.count === 0 && result.skippedFreeDays === 0) {
      toast.add({
        title: 'Нет машин на линии',
        description: 'Сейчас нет ни одного активного договора аренды для списания',
        color: 'warning',
      })
    } else {
      const details = [
        `Списано по ${result.count} договор(ам) на сумму ${result.totalAmount.toLocaleString('ru-RU')} ₽`,
        result.skippedFreeDays > 0 ? `Выходной по графику 6/1: ${result.skippedFreeDays} чел.` : '',
        result.blockedCount > 0 ? `Автоблокировка за превышение долга: ${result.blockedCount} чел.` : '',
      ].filter(Boolean).join('. ')

      toast.add({
        title: 'Суточный расчёт выполнен',
        description: details,
        color: result.blockedCount > 0 ? 'warning' : 'success',
      })
      await Promise.all([refreshTransactions(), refreshDrivers()])
    }
  } catch (error: any) {
    toast.add({
      title: 'Ошибка начисления',
      description: error?.data?.statusMessage || 'Попробуйте ещё раз',
      color: 'error',
    })
  } finally {
    isChargingDaily.value = false
  }
}

function getTypeBadge(type: string) {
  switch (type) {
    case 'PAYMENT':
      return { label: 'Оплата аренды', color: 'success' as const }
    case 'RENT_CHARGE':
      return { label: 'Начисление аренды', color: 'info' as const }
    case 'FINE':
      return { label: 'Штраф / Удержание', color: 'error' as const }
    case 'DEPOSIT_HOLD':
      return { label: 'Взнос в депозит', color: 'primary' as const }
    case 'DEPOSIT_REFUND':
      return { label: 'Возврат депозита', color: 'warning' as const }
    default:
      return { label: type, color: 'neutral' as const }
  }
}

function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Финансы и касса</h2>
        <p class="text-gray-500 mt-1">Журнал денежных операций, приём платежей, штрафы и суточные списания</p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <UButton
          color="warning"
          variant="soft"
          icon="i-lucide-calendar-clock"
          :loading="isChargingDaily"
          @click="runDailyCharge"
        >
          Начислить аренду за сутки
        </UButton>
        <UButton icon="i-lucide-plus-circle" @click="isOpen = true">Провести операцию</UButton>
      </div>
    </div>

    <UCard :ui="{ body: 'p-0' }">
      <div v-if="pending" class="p-8 text-center text-gray-500">Загрузка журнала операций...</div>
      <div v-else-if="!transactions || transactions.length === 0" class="p-8 text-center text-gray-500">
        Финансовых операций пока нет.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-212.5 text-sm text-left">
          <thead class="text-xs uppercase bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-700">
            <tr>
              <th class="px-6 py-3.5 text-left">Дата и время</th>
              <th class="px-6 py-3.5 text-left">Водитель</th>
              <th class="px-6 py-3.5 text-left">Тип операции</th>
              <th class="px-6 py-3.5 text-left">Автомобиль</th>
              <th class="px-6 py-3.5 text-left">Комментарий</th>
              <th class="px-6 py-3.5 text-right">Сумма</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 dark:divide-gray-800">
            <tr v-for="tx in transactions" :key="tx.id" class="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
              <td class="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">{{ formatDateTime(tx.createdAt) }}</td>
              <td class="px-6 py-4">
                <div class="font-medium text-gray-900 dark:text-white">{{ tx.driver.fullName }}</div>
                <div class="text-xs text-gray-500">{{ tx.driver.phone }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <UBadge :color="getTypeBadge(tx.type).color" variant="subtle">
                  {{ getTypeBadge(tx.type).label }}
                </UBadge>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span v-if="tx.rental?.car" class="text-xs text-gray-700 dark:text-gray-300">
                  {{ tx.rental.car.brand }} {{ tx.rental.car.model }}
                  <span class="font-mono text-gray-500">({{ tx.rental.car.plateNumber }})</span>
                </span>
                <span v-else class="text-xs text-gray-400">—</span>
              </td>
              <td class="px-6 py-4 text-gray-600 dark:text-gray-300 max-w-xs truncate">{{ tx.description || '—' }}</td>
              <td
                class="px-6 py-4 text-right font-mono font-semibold whitespace-nowrap"
                :class="tx.amount > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'"
              >
                {{ tx.amount > 0 ? `+${tx.amount.toLocaleString('ru-RU')}` : tx.amount.toLocaleString('ru-RU') }} ₽
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>

    <UModal v-model:open="isOpen" title="Новая финансовая операция" description="Пополнение баланса, штраф или операция с депозитом">
      <template #body>
        <form id="create-tx-form" class="space-y-4" @submit.prevent="createTransaction">
          <UFormField label="Водитель *" required>
            <USelect v-model="form.driverId" :items="driverOptions" value-key="value" placeholder="Выберите водителя..." class="w-full" />
          </UFormField>

          <UFormField label="Тип операции *" required>
            <USelect v-model="form.type" :items="operationTypes" value-key="value" class="w-full" />
          </UFormField>

          <UFormField label="Сумма (₽) *" required>
            <UInput v-model.number="form.amount" type="number" min="1" step="50" class="w-full" required />
          </UFormField>

          <UFormField label="Комментарий">
            <UInput v-model="form.description" placeholder="Например: Оплата наличными в кассу" class="w-full" />
          </UFormField>
        </form>
      </template>

      <template #footer>
        <div class="flex justify-end gap-3 w-full">
          <UButton color="neutral" variant="ghost" @click="isOpen = false">Отмена</UButton>
          <UButton type="submit" form="create-tx-form" :loading="isSubmitting">Провести платёж</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
