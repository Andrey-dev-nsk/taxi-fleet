export default defineEventHandler(async () => {
  const rentals = await prisma.rental.findMany({
    orderBy: [
      { status: "asc" }, // Сначала ACTIVE, затем COMPLETED
      { createdAt: "desc" },
    ],
    include: {
      car: {
        select: {
          id: true,
          brand: true,
          model: true,
          plateNumber: true,
          tariff: true,
        },
      },
      driver: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          balance: true,
        },
      },
    },
  });

  return rentals;
});
