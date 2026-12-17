export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  if (!body.brand || !body.model || !body.plateNumber || !body.dailyRate) {
    throw createError({
      statusCode: 400,
      statusMessage:
        "Заполните обязательные поля: марка, модель, госномер и ставка аренды",
    });
  }

  try {
    const newCar = await prisma.car.create({
      data: {
        brand: String(body.brand).trim(),
        model: String(body.model).trim(),
        year: Number(body.year) || new Date().getFullYear(),
        plateNumber: String(body.plateNumber).trim().toUpperCase(),
        vin: body.vin ? String(body.vin).trim().toUpperCase() : null,
        tariff: body.tariff || "Эконом",
        dailyRate: Number(body.dailyRate),
        mileage: Number(body.mileage) || 0,
      },
    });

    return newCar;
  } catch (error: any) {
    // Код P2002 в Prisma означает нарушение уникальности (@unique — такой госномер или VIN уже есть)
    if (error.code === "P2002") {
      throw createError({
        statusCode: 409,
        statusMessage:
          "Автомобиль с таким госномером или VIN уже существует в парке",
      });
    }
    throw error;
  }
});
