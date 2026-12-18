export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, "id"));
  const body = await readBody(event);
  const newStatus = body.status as "AVAILABLE" | "MAINTENANCE";

  if (!id || !["AVAILABLE", "MAINTENANCE"].includes(newStatus)) {
    throw createError({
      statusCode: 400,
      statusMessage: "Некорректный ID автомобиля или статус",
    });
  }

  const car = await prisma.car.findUnique({ where: { id } });
  if (!car) {
    throw createError({
      statusCode: 404,
      statusMessage: "Автомобиль не найден",
    });
  }

  if (car.status === "RENTED") {
    throw createError({
      statusCode: 409,
      statusMessage:
        "Нельзя отправить на ТО автомобиль, который сейчас в аренде. Сначала примите авто у водителя.",
    });
  }

  const updatedCar = await prisma.car.update({
    where: { id },
    data: { status: newStatus },
  });

  return updatedCar;
});
