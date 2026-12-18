export default defineEventHandler(async () => {
  const cars = await prisma.car.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      rentals: {
        where: { status: "ACTIVE" },
        include: {
          driver: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              balance: true,
            },
          },
        },
      },
    },
  });

  return cars;
});
