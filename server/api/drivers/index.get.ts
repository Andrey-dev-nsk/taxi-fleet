export default defineEventHandler(async () => {
  const drivers = await prisma.driver.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      rentals: {
        where: { status: "ACTIVE" },
        include: {
          car: {
            select: {
              id: true,
              brand: true,
              model: true,
              plateNumber: true,
            },
          },
        },
      },
    },
  });

  return drivers;
});
