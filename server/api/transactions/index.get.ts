export default defineEventHandler(async () => {
  const transactions = await prisma.transaction.findMany({
    orderBy: {
      createdAt: "desc",
    },
    take: 100, // Последние 100 операций
    include: {
      driver: {
        select: {
          id: true,
          fullName: true,
          phone: true,
        },
      },
      rental: {
        include: {
          car: {
            select: {
              brand: true,
              model: true,
              plateNumber: true,
            },
          },
        },
      },
    },
  });

  return transactions;
});
