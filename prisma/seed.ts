import process from "node:process";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Начинаем наполнение базы таксопарка...");

  // 1. Создаём автомобили разных тарифов и статусов
  const car1 = await prisma.car.upsert({
    where: { plateNumber: "А101АА154" },
    update: {},
    create: {
      brand: "Kia",
      model: "Rio",
      year: 2022,
      plateNumber: "А101АА154",
      vin: "Z94C241BBNR100001",
      tariff: "Эконом",
      dailyRate: 1800,
      mileage: 84500,
      status: "RENTED", // Эту машину сразу выдадим водителю ниже
    },
  });

  await prisma.car.upsert({
    where: { plateNumber: "В202ВВ154" },
    update: {},
    create: {
      brand: "Hyundai",
      model: "Solaris",
      year: 2021,
      plateNumber: "В202ВВ154",
      vin: "Z94K241CBMR200002",
      tariff: "Эконом",
      dailyRate: 1750,
      mileage: 112300,
      status: "AVAILABLE",
    },
  });

  await prisma.car.upsert({
    where: { plateNumber: "Е303ЕЕ154" },
    update: {},
    create: {
      brand: "Skoda",
      model: "Octavia",
      year: 2023,
      plateNumber: "Е303ЕЕ154",
      vin: "XW8AC6NE8PH300003",
      tariff: "Комфорт",
      dailyRate: 2500,
      mileage: 45100,
      status: "AVAILABLE",
    },
  });

  await prisma.car.upsert({
    where: { plateNumber: "К404КК154" },
    update: {},
    create: {
      brand: "Chery",
      model: "Arrizo 8",
      year: 2024,
      plateNumber: "К404КК154",
      vin: "LVVDB21B5RD400004",
      tariff: "Комфорт+",
      dailyRate: 3200,
      mileage: 18900,
      status: "MAINTENANCE", // На плановом ТО
    },
  });

  // 2. Создаём водителей
  const driver1 = await prisma.driver.upsert({
    where: { phone: "+79130001122" },
    update: {},
    create: {
      fullName: "Смирнов Алексей Викторович",
      phone: "+79130001122",
      licenseNumber: "54 12 889900",
      balance: 3200, // Положительный баланс
      deposit: 10000, // Накопленный залог
    },
  });

  await prisma.driver.upsert({
    where: { phone: "+79130003344" },
    update: {},
    create: {
      fullName: "Ковалёв Дмитрий Сергеевич",
      phone: "+79130003344",
      licenseNumber: "54 18 445566",
      balance: -1800, // Долг за одни сутки
      deposit: 5000,
    },
  });

  // 3. Создаём активный договор аренды для первого водителя и Kia Rio (если ещё не создан)
  const existingRental = await prisma.rental.findFirst({
    where: { carId: car1.id, status: "ACTIVE" },
  });

  if (!existingRental) {
    const rental = await prisma.rental.create({
      data: {
        carId: car1.id,
        driverId: driver1.id,
        dailyRate: car1.dailyRate,
        schedule: "6/1",
        status: "ACTIVE",
      },
    });

    // Записываем историю операций по этому договору
    await prisma.transaction.createMany({
      data: [
        {
          driverId: driver1.id,
          rentalId: rental.id,
          type: "PAYMENT",
          amount: 5000,
          description: "Пополнение баланса при выдаче авто",
        },
        {
          driverId: driver1.id,
          rentalId: rental.id,
          type: "RENT_CHARGE",
          amount: -1800,
          description: "Списание аренды за первые сутки (тариф Эконом)",
        },
      ],
    });
  }

  console.log("База успешно наполнена тестовыми данными!");
}

main()
  .catch((e) => {
    console.error("Ошибка при заполнении базы:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
