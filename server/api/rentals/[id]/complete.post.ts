export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, "id"));

  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: "Некорректный ID договора",
    });
  }

  const rental = await prisma.rental.findUnique({ where: { id } });
  if (!rental || rental.status !== "ACTIVE") {
    throw createError({
      statusCode: 404,
      statusMessage: "Активный договор не найден",
    });
  }

  // Закрываем договор (фиксируем дату сдачи) и возвращаем машину в статус AVAILABLE
  const [updatedRental] = await prisma.$transaction([
    prisma.rental.update({
      where: { id },
      data: {
        status: "COMPLETED",
        endDate: new Date(),
      },
    }),
    prisma.car.update({
      where: { id: rental.carId },
      data: { status: "AVAILABLE" },
    }),
  ]);

  return updatedRental;
});
