export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  if (!body.fullName || !body.phone || !body.licenseNumber) {
    throw createError({
      statusCode: 400,
      statusMessage:
        "Заполните обязательные поля: ФИО, телефон и номер водительского удостоверения",
    });
  }

  try {
    const newDriver = await prisma.driver.create({
      data: {
        fullName: String(body.fullName).trim(),
        phone: String(body.phone).trim(),
        licenseNumber: String(body.licenseNumber).trim().toUpperCase(),
        balance: Number(body.balance) || 0,
        deposit: Number(body.deposit) || 0,
      },
    });

    return newDriver;
  } catch (error: any) {
    if (error.code === "P2002") {
      throw createError({
        statusCode: 409,
        statusMessage:
          "Водитель с таким телефоном или номером ВУ уже зарегистрирован",
      });
    }
    throw error;
  }
});
