import { randomBytes } from "node:crypto";
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  createRazorpayGatewayOrder,
  RazorpayConfigurationError,
  type GatewayOrderResult,
} from "@/lib/razorpay";
import type { CartItemInput } from "@/validators/cart";
import type { ShippingAddressInput } from "@/validators/order";

export class OrderCreationError extends Error {
  readonly status: 400 | 404 | 409 | 502 | 503;

  constructor(status: 400 | 404 | 409 | 502 | 503, message: string) {
    super(message);
    this.name = "OrderCreationError";
    this.status = status;
  }
}

export class OrderStatusUpdateError extends Error {
  readonly status: 400 | 404 | 409;

  constructor(status: 400 | 404 | 409, message: string) {
    super(message);
    this.name = "OrderStatusUpdateError";
    this.status = status;
  }
}

const VALID_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: [OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  PAID: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.DELIVERED],
  DELIVERED: [],
  CANCELLED: [],
};

export function getAllowedNextOrderStatuses(
  current: OrderStatus
): readonly OrderStatus[] {
  return VALID_ORDER_TRANSITIONS[current];
}

export const orderDetailInclude = {
  items: {
    orderBy: { id: "asc" },
  },
  payment: true,
} satisfies Prisma.OrderInclude;

export type OrderWithDetails = Prisma.OrderGetPayload<{
  include: typeof orderDetailInclude;
}>;

export type GatewayOrderCreator = (params: {
  amountInPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}) => Promise<GatewayOrderResult>;

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const randomPart = randomBytes(3).toString("hex").toUpperCase();
  return `VO-${datePart}-${randomPart}`;
}

function normalizeAndSortItems(items: CartItemInput[]): CartItemInput[] {
  const merged = new Map<string, number>();
  for (const item of items) {
    merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
  }

  return Array.from(merged.entries())
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => a.productId.localeCompare(b.productId));
}

async function compensateFailedGatewayOrder(orderId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const cancelled = await tx.order.updateMany({
      where: { id: orderId, status: OrderStatus.PENDING },
      data: {
        status: OrderStatus.CANCELLED,
        cancelledAt: new Date(),
        cancellationReason: "Razorpay gateway order creation failed",
      },
    });

    if (cancelled.count !== 1) {
      return;
    }

    const items = await tx.orderItem.findMany({
      where: { orderId },
      select: { productId: true, quantity: true },
    });

    const sorted = [...items].sort((a, b) =>
      a.productId.localeCompare(b.productId)
    );

    for (const item of sorted) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    await tx.payment.updateMany({
      where: { orderId, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });
  });
}

export async function createOrder(params: {
  userId: string;
  items: CartItemInput[];
  paymentMethod: PaymentMethod;
  addressId?: string;
  shippingAddress?: ShippingAddressInput;
  saveAddress?: boolean;
  gatewayOrderCreator?: GatewayOrderCreator;
}): Promise<OrderWithDetails> {
  const sortedItems = normalizeAndSortItems(params.items);
  if (sortedItems.length === 0) {
    throw new OrderCreationError(400, "Your cart is empty.");
  }

  const createdOrder = await prisma.$transaction(async (tx) => {
    let resolvedAddress: ShippingAddressInput;

    if (params.addressId) {
      const saved = await tx.address.findUnique({
        where: { id: params.addressId },
      });
      if (!saved || saved.userId !== params.userId) {
        throw new OrderCreationError(
          404,
          "Selected shipping address was not found."
        );
      }
      resolvedAddress = {
        fullName: saved.fullName,
        phone: saved.phone,
        line1: saved.line1,
        line2: saved.line2 ?? undefined,
        city: saved.city,
        state: saved.state,
        postalCode: saved.postalCode,
      };
    } else if (params.shippingAddress) {
      resolvedAddress = params.shippingAddress;
      if (params.saveAddress) {
        const existingCount = await tx.address.count({
          where: { userId: params.userId },
        });
        await tx.address.create({
          data: {
            userId: params.userId,
            fullName: resolvedAddress.fullName,
            phone: resolvedAddress.phone,
            line1: resolvedAddress.line1,
            line2: resolvedAddress.line2 ?? null,
            city: resolvedAddress.city,
            state: resolvedAddress.state,
            postalCode: resolvedAddress.postalCode,
            isDefault: existingCount === 0,
          },
        });
      }
    } else {
      throw new OrderCreationError(400, "Shipping address is required.");
    }

    // Atomically reserve stock for each item in deterministic productId order
    for (const item of sortedItems) {
      const updated = await tx.product.updateMany({
        where: {
          id: item.productId,
          isActive: true,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (updated.count !== 1) {
        const productInfo = await tx.product.findUnique({
          where: { id: item.productId },
          select: { name: true, isActive: true, stock: true },
        });

        if (!productInfo || !productInfo.isActive) {
          throw new OrderCreationError(
            409,
            productInfo
              ? `${productInfo.name} is no longer available.`
              : "One of the selected products was not found."
          );
        }

        throw new OrderCreationError(
          409,
          productInfo.stock <= 0
            ? `${productInfo.name} is currently out of stock.`
            : `Insufficient stock for ${productInfo.name}. Only ${productInfo.stock} available.`
        );
      }
    }

    const dbProducts = await tx.product.findMany({
      where: {
        id: { in: sortedItems.map((item) => item.productId) },
      },
      select: {
        id: true,
        name: true,
        priceInPaise: true,
      },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let totalAmountInPaise = 0;
    const orderItemsData = sortedItems.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new OrderCreationError(404, "Product record missing during checkout.");
      }
      const lineTotalInPaise = product.priceInPaise * item.quantity;
      totalAmountInPaise += lineTotalInPaise;

      return {
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceInPaise: product.priceInPaise,
        quantity: item.quantity,
        lineTotalInPaise,
      };
    });

    return tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: params.userId,
        status: OrderStatus.PENDING,
        paymentMethod: params.paymentMethod,
        totalAmountInPaise,
        shippingName: resolvedAddress.fullName,
        shippingPhone: resolvedAddress.phone,
        shippingLine1: resolvedAddress.line1,
        shippingLine2: resolvedAddress.line2 ?? null,
        shippingCity: resolvedAddress.city,
        shippingState: resolvedAddress.state,
        shippingPostalCode: resolvedAddress.postalCode,
        items: {
          create: orderItemsData,
        },
        payment: {
          create: {
            method: params.paymentMethod,
            status: PaymentStatus.PENDING,
            amountInPaise: totalAmountInPaise,
          },
        },
      },
      include: orderDetailInclude,
    });
  });

  if (params.paymentMethod === PaymentMethod.COD) {
    return createdOrder;
  }

  const createGateway =
    params.gatewayOrderCreator ?? createRazorpayGatewayOrder;

  let gatewayOrder: GatewayOrderResult;
  try {
    gatewayOrder = await createGateway({
      amountInPaise: createdOrder.totalAmountInPaise,
      receipt: createdOrder.orderNumber,
      notes: {
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
      },
    });
  } catch (error) {
    await compensateFailedGatewayOrder(createdOrder.id);
    if (error instanceof RazorpayConfigurationError) {
      throw new OrderCreationError(503, error.message);
    }
    throw new OrderCreationError(
      502,
      "Unable to initialize Razorpay payment order. Please try again."
    );
  }

  const updatedPayment = await prisma.payment.update({
    where: { orderId: createdOrder.id },
    data: { razorpayOrderId: gatewayOrder.id },
  });

  return {
    ...createdOrder,
    payment: updatedPayment,
  };
}

export async function createCodOrder(params: {
  userId: string;
  items: CartItemInput[];
  addressId?: string;
  shippingAddress?: ShippingAddressInput;
  saveAddress?: boolean;
}): Promise<OrderWithDetails> {
  return createOrder({
    ...params,
    paymentMethod: PaymentMethod.COD,
  });
}

export async function getOrdersForUser(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: {
      payment: true,
      _count: {
        select: { items: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAllOrders() {
  return prisma.order.findMany({
    include: {
      payment: true,
      user: {
        select: { id: true, name: true, email: true },
      },
      _count: {
        select: { items: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderById(orderId: string): Promise<OrderWithDetails | null> {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: orderDetailInclude,
  });
}

export async function updateOrderStatusByAdmin(params: {
  orderId: string;
  nextStatus: OrderStatus;
  cancellationReason?: string;
  beforeCommitHook?: () => Promise<void>;
}): Promise<{ order: OrderWithDetails; stockRestored: boolean }> {
  const { orderId, nextStatus, cancellationReason, beforeCommitHook } = params;

  return prisma.$transaction(async (tx) => {
    const current = await tx.order.findUnique({
      where: { id: orderId },
      include: orderDetailInclude,
    });

    if (!current) {
      throw new OrderStatusUpdateError(404, "Order not found.");
    }

    if (current.status === OrderStatus.CANCELLED && nextStatus === OrderStatus.CANCELLED) {
      throw new OrderStatusUpdateError(409, "Order is already cancelled.");
    }

    const allowedNext = VALID_ORDER_TRANSITIONS[current.status];
    if (!allowedNext.includes(nextStatus)) {
      throw new OrderStatusUpdateError(
        400,
        `Invalid order status transition from ${current.status} to ${nextStatus}.`
      );
    }

    if (nextStatus === OrderStatus.CANCELLED) {
      const updated = await tx.order.updateMany({
        where: {
          id: orderId,
          status: { in: [OrderStatus.PENDING, OrderStatus.PAID] },
        },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
          cancellationReason: cancellationReason ?? "Cancelled by admin",
        },
      });

      if (updated.count !== 1) {
        throw new OrderStatusUpdateError(
          409,
          "Order was already cancelled or modified."
        );
      }

      const sortedItems = [...current.items].sort((a, b) =>
        a.productId.localeCompare(b.productId)
      );

      for (const item of sortedItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      if (current.payment) {
        if (current.payment.status === PaymentStatus.CAPTURED) {
          await tx.payment.update({
            where: { id: current.payment.id },
            data: { status: PaymentStatus.REFUNDED },
          });
        } else if (
          current.payment.status === PaymentStatus.PENDING ||
          current.payment.status === PaymentStatus.AUTHORIZED
        ) {
          await tx.payment.update({
            where: { id: current.payment.id },
            data: { status: PaymentStatus.FAILED },
          });
        }
      }

      if (beforeCommitHook) {
        await beforeCommitHook();
      }

      const refreshed = await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: orderDetailInclude,
      });

      return { order: refreshed, stockRestored: true };
    }

    const updated = await tx.order.updateMany({
      where: {
        id: orderId,
        status: current.status,
      },
      data: {
        status: nextStatus,
      },
    });

    if (updated.count !== 1) {
      throw new OrderStatusUpdateError(
        409,
        "Order status changed concurrently. Please refresh and try again."
      );
    }

    if (
      current.payment &&
      current.paymentMethod === PaymentMethod.COD &&
      current.payment.status === PaymentStatus.PENDING &&
      (nextStatus === OrderStatus.PAID || nextStatus === OrderStatus.DELIVERED)
    ) {
      await tx.payment.update({
        where: { id: current.payment.id },
        data: {
          status: PaymentStatus.CAPTURED,
          paidAt: new Date(),
        },
      });
    }

    if (beforeCommitHook) {
      await beforeCommitHook();
    }

    const refreshed = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderDetailInclude,
    });

    return { order: refreshed, stockRestored: false };
  });
}

export async function releaseExpiredRazorpayOrders(params?: {
  expiryMinutes?: number;
}): Promise<{ releasedCount: number; releasedOrderIds: string[] }> {
  const expiryMinutes = params?.expiryMinutes ?? 30;
  const cutoff = new Date(Date.now() - expiryMinutes * 60_000);

  const candidates = await prisma.order.findMany({
    where: {
      paymentMethod: PaymentMethod.RAZORPAY,
      status: OrderStatus.PENDING,
      createdAt: { lt: cutoff },
      payment: {
        is: {
          status: { in: [PaymentStatus.PENDING, PaymentStatus.FAILED] },
        },
      },
    },
    select: { id: true },
  });

  const releasedOrderIds: string[] = [];

  for (const candidate of candidates) {
    const released = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: {
          id: candidate.id,
          status: OrderStatus.PENDING,
          paymentMethod: PaymentMethod.RAZORPAY,
          payment: {
            is: {
              status: { in: [PaymentStatus.PENDING, PaymentStatus.FAILED] },
            },
          },
        },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
          cancellationReason: `Expired unpaid Razorpay checkout after ${expiryMinutes} minutes`,
        },
      });

      if (updated.count !== 1) {
        return false;
      }

      const items = await tx.orderItem.findMany({
        where: { orderId: candidate.id },
        select: { productId: true, quantity: true },
      });

      const sortedItems = [...items].sort((a, b) =>
        a.productId.localeCompare(b.productId)
      );

      for (const item of sortedItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      await tx.payment.updateMany({
        where: {
          orderId: candidate.id,
          status: { in: [PaymentStatus.PENDING, PaymentStatus.AUTHORIZED] },
        },
        data: { status: PaymentStatus.FAILED },
      });

      return true;
    });

    if (released) {
      releasedOrderIds.push(candidate.id);
    }
  }

  return {
    releasedCount: releasedOrderIds.length,
    releasedOrderIds,
  };
}
