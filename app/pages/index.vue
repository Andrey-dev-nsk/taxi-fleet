<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-2xl font-bold text-gray-900 dark:text-white">
        Пульт таксопарка
      </h2>
      <p class="text-gray-500 mt-1">
        Сводка по автомобилям, аренде и балансам водителей на сегодня
      </p>
    </div>

    <UCard>
      <div class="flex items-center justify-between">
        <div>
          <p class="font-medium text-gray-900 dark:text-white">
            Каркас админ-панели успешно запущен
          </p>
          <p class="text-sm text-gray-500 mt-1">
            Следующий шаг — подключить таблицу автомобилей из PostgreSQL в разделе «Автопарк».
          </p>
        </div>
        <UButton to="/cars" icon="i-lucide-arrow-right" trailing>
          Перейти в автопарк
        </UButton>
      </div>
    </UCard>
  </div>
</template>
