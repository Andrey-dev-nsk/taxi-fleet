export default defineEventHandler(async () => {
  const activeRentals = await prisma.rental.findMany({
    where: { status: "ACTIVE" },
    include: {
      car: true,
      driver: true,
    },
  });

  if (activeRentals.length === 0) {
    return { count: 0, skippedFreeDays: 0, blockedCount: 0, totalAmount: 0 };
  }

  const now = new Date();
  const todayStr = now.toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const operations: any[] = [];
  let chargedCount = 0;
  let skippedFreeDays = 0;
  let blockedCount = 0;
  let totalAmount = 0;

  for (const rental of activeRentals) {
    // 1. Проверяем график 6/1: каждый 7-й день от старта аренды — выходной (бесплатный)
    if (rental.schedule === "6/1") {
      const diffMs = now.getTime() - new Date(rental.startDate).getTime();
      const daysSinceStart = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const dayNumber = daysSinceStart + 1;

      if (dayNumber % 7 === 0) {
        skippedFreeDays++;
        continue; // Пропускаем списание для этого водителя сегодня
      }
    }

    // 2. Считаем новый баланс и проверяем лимит задолженности
    const newBalance = rental.driver.balance - rental.dailyRate;
    // Максимально допустимый долг равен депозиту водителя (или минимум 3000 ₽, если депозита нет)
    const maxAllowedDebt =
      rental.driver.deposit > 0 ? -rental.driver.deposit : -3000;
    const shouldBlock = newBalance < maxAllowedDebt;

    if (shouldBlock && !rental.driver.isBlocked) {
      blockedCount++;
    }

    operations.push(
      prisma.transaction.create({
        data: {
          driverId: rental.driverId,
          rentalId: rental.id,
          type: "RENT_CHARGE",
          amount: -rental.dailyRate,
          description: `Списание аренды за ${todayStr} (${rental.car.brand} ${rental.car.model}, график ${rental.schedule})`,
        },
      }),
      prisma.driver.update({
        where: { id: rental.driverId },
        data: {
          balance: newBalance,
          // Если ушёл ниже лимита — блокируем автоматически
          ...(shouldBlock ? { isBlocked: true } : {}),
        },
      }),
    );

    chargedCount++;
    totalAmount += rental.dailyRate;
  }

  if (operations.length > 0) {
    await prisma.$transaction(operations);
  }

  return {
    count: chargedCount,
    skippedFreeDays,
    blockedCount,
    totalAmount,
  };
});
