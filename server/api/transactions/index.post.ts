export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const driverId = Number(body.driverId);
  const rawAmount = Math.abs(Number(body.amount));
  const type = body.type as
    | "PAYMENT"
    | "RENT_CHARGE"
    | "DEPOSIT_HOLD"
    | "DEPOSIT_REFUND"
    | "FINE";

  if (!driverId || !rawAmount || !type) {
    throw createError({
      statusCode: 400,
      statusMessage: "Укажите водителя, тип операции и корректную сумму",
    });
  }

  const driver = await prisma.driver.findUnique({
    where: { id: driverId },
    include: { rentals: { where: { status: "ACTIVE" } } },
  });

  if (!driver) {
    throw createError({ statusCode: 404, statusMessage: "Водитель не найден" });
  }

  // Определяем знак суммы для истории и какое поле водителя менять
  const isPositive = type === "PAYMENT" || type === "DEPOSIT_HOLD";
  const signedAmount = isPositive ? rawAmount : -rawAmount;
  const isDepositOperation =
    type === "DEPOSIT_HOLD" || type === "DEPOSIT_REFUND";

  if (type === "DEPOSIT_REFUND" && driver.deposit < rawAmount) {
    throw createError({
      statusCode: 400,
      statusMessage: `Недостаточно средств на депозите (доступно: ${driver.deposit} ₽)`,
    });
  }

  const activeRentalId = driver.rentals[0]?.id ?? null;

  const [transaction] = await prisma.$transaction([
    prisma.transaction.create({
      data: {
        driverId,
        rentalId: activeRentalId,
        type,
        amount: signedAmount,
        description: body.description?.trim() || null,
      },
    }),
    prisma.driver.update({
      where: { id: driverId },
      data: isDepositOperation
        ? { deposit: { increment: signedAmount } }
        : { balance: { increment: signedAmount } },
    }),
  ]);

  return transaction;
});
