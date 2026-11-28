import { LeadStatus, OrderStatus, PaymentStatus } from "@prisma/client";
import { getCurrentMonthRange, getTodayRange } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export interface DashboardMetrics {
  ordersToday: number;
  revenueThisMonthInPaise: number;
  newLeadsCount: number;
  todaysFollowUpsCount: number;
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const { start: todayStart, end: todayEnd } = getTodayRange();
  const { start: monthStart, end: monthEnd } = getCurrentMonthRange();

  const [ordersToday, revenueAgg, newLeadsCount, todaysFollowUpsCount] =
    await Promise.all([
      prisma.order.count({
        where: {
          createdAt: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
      }),
      prisma.order.aggregate({
        _sum: {
          totalAmountInPaise: true,
        },
        where: {
          createdAt: {
            gte: monthStart,
            lte: monthEnd,
          },
          status: {
            not: OrderStatus.CANCELLED,
          },
          OR: [
            {
              status: {
                in: [
                  OrderStatus.PAID,
                  OrderStatus.SHIPPED,
                  OrderStatus.DELIVERED,
                ],
              },
            },
            {
              payment: {
                is: {
                  status: PaymentStatus.CAPTURED,
                },
              },
            },
          ],
        },
      }),
      prisma.lead.count({
        where: {
          status: LeadStatus.NEW,
        },
      }),
      prisma.lead.count({
        where: {
          followUpDate: {
            gte: todayStart,
            lte: todayEnd,
          },
        },
      }),
    ]);

  return {
    ordersToday,
    revenueThisMonthInPaise: revenueAgg._sum.totalAmountInPaise ?? 0,
    newLeadsCount,
    todaysFollowUpsCount,
  };
}
