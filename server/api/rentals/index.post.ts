export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const carId = Number(body.carId);
  const driverId = Number(body.driverId);

  if (!carId || !driverId) {
    throw createError({
      statusCode: 400,
      statusMessage: "Выберите автомобиль и водителя",
    });
  }

  // Проверяем, свободна ли машина
  const car = await prisma.car.findUnique({ where: { id: carId } });
  if (!car || car.status !== "AVAILABLE") {
    throw createError({
      statusCode: 409,
      statusMessage: "Этот автомобиль уже занят или находится на ТО",
    });
  }

  // Проверяем, не заблокирован ли водитель и нет ли у него уже активной аренды
  const driver = await prisma.driver.findUnique({
    where: { id: driverId },
    include: { rentals: { where: { status: "ACTIVE" } } },
  });

  if (!driver || driver.isBlocked) {
    throw createError({
      statusCode: 403,
      statusMessage: "Водитель не найден или заблокирован",
    });
  }

  if (driver.rentals.length > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: "У этого водителя уже есть активный автомобиль в аренде",
    });
  }

  // Атомарная транзакция: создаём договор + меняем статус машины на RENTED
  const [rental] = await prisma.$transaction([
    prisma.rental.create({
      data: {
        carId,
        driverId,
        dailyRate: Number(body.dailyRate) || car.dailyRate,
        schedule: body.schedule || "6/1",
        status: "ACTIVE",
      },
    }),
    prisma.car.update({
      where: { id: carId },
      data: { status: "RENTED" },
    }),
  ]);

  return rental;
});
