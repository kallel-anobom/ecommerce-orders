import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { MongoOrderRepository } from "../order.repository.mongo";
import { Order } from "../../../domain/order.entity";

jest.mock("../order.model", () => ({
  OrderModel: {
    create: jest.fn(),
    findById: jest.fn(),
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
  },
}));

import { OrderModel } from "../order.model";

describe("MongoOrderRepository", () => {
  let repository: MongoOrderRepository;

  beforeEach(() => {
    repository = new MongoOrderRepository();
    jest.clearAllMocks();
    (OrderModel.create as ReturnType<typeof jest.fn>).mockClear();
    (OrderModel.findById as ReturnType<typeof jest.fn>).mockClear();
    (OrderModel.find as ReturnType<typeof jest.fn>).mockClear();
    (OrderModel.findByIdAndUpdate as ReturnType<typeof jest.fn>).mockClear();
    (OrderModel.findByIdAndDelete as ReturnType<typeof jest.fn>).mockClear();
  });

  describe("create", () => {
    it("should create an order successfully", async () => {
      const orderInput: Omit<
        Order,
        "id" | "createdAt" | "updatedAt" | "deletedAt"
      > = {
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 2,
            unitPrice: 10.0,
          },
        ],
        status: "EM_PROCESSAMENTO",
        totalAmount: 20.0,
      };

      const mockDocument = {
        _id: { toString: () => "order-123" },
        customerId: orderInput.customerId,
        items: orderInput.items,
        status: orderInput.status,
        totalAmount: orderInput.totalAmount,
        createdAt: new Date("2024-01-01"),
      };

      (OrderModel.create as ReturnType<typeof jest.fn>).mockResolvedValue(
        mockDocument
      );

      const result = await repository.create(orderInput);

      expect(result).toEqual({
        id: "order-123",
        customerId: orderInput.customerId,
        items: orderInput.items,
        status: orderInput.status,
        totalAmount: orderInput.totalAmount,
        createdAt: mockDocument.createdAt,
      });
      expect(OrderModel.create).toHaveBeenCalledTimes(1);
      expect(OrderModel.create).toHaveBeenCalledWith(orderInput);
    });
  });

  describe("findById", () => {
    it("should find an order by id successfully", async () => {
      const orderId = "order-123";
      const mockDocument = {
        _id: { toString: () => orderId },
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 2,
            unitPrice: 10.0,
          },
        ],
        status: "PENDING" as const,
        totalAmount: 20.0,
        createdAt: new Date("2024-01-01"),
      };

      (OrderModel.findById as ReturnType<typeof jest.fn>).mockResolvedValue(
        mockDocument
      );

      const result = await repository.findById(orderId);

      expect(result).toEqual({
        id: orderId,
        customerId: mockDocument.customerId,
        items: mockDocument.items,
        status: mockDocument.status,
        totalAmount: mockDocument.totalAmount,
        createdAt: mockDocument.createdAt,
      });
      expect(OrderModel.findById).toHaveBeenCalledTimes(1);
      expect(OrderModel.findById).toHaveBeenCalledWith(orderId);
    });

    it("should return null when order is not found", async () => {
      const orderId = "non-existent-id";

      (OrderModel.findById as ReturnType<typeof jest.fn>).mockResolvedValue(
        null
      );

      const result = await repository.findById(orderId);

      expect(result).toBeNull();
      expect(OrderModel.findById).toHaveBeenCalledWith(orderId);
    });
  });

  describe("listByCustomer", () => {
    it("should return orders list for a customer", async () => {
      const customerId = "customer-123";
      const mockDocuments = [
        {
          _id: { toString: () => "order-1" },
          customerId,
          items: [
            {
              productId: "product-1",
              quantity: 2,
              unitPrice: 10.0,
            },
          ],
          status: "PENDING" as const,
          totalAmount: 20.0,
          createdAt: new Date("2024-01-01"),
        },
        {
          _id: { toString: () => "order-2" },
          customerId,
          items: [
            {
              productId: "product-2",
              quantity: 1,
              unitPrice: 15.0,
            },
          ],
          status: "CONFIRMED" as const,
          totalAmount: 15.0,
          createdAt: new Date("2024-01-02"),
        },
      ];

      (OrderModel.find as ReturnType<typeof jest.fn>).mockResolvedValue(
        mockDocuments
      );

      const result = await repository.listByCustomer(customerId);

      expect(result).toHaveLength(2);
      const firstOrder = result[0];
      const secondOrder = result[1];
      const firstDocument = mockDocuments[0];
      const secondDocument = mockDocuments[1];

      expect(firstOrder).toBeDefined();
      expect(secondOrder).toBeDefined();
      expect(firstDocument).toBeDefined();
      expect(secondDocument).toBeDefined();

      expect(firstOrder!).toEqual({
        id: "order-1",
        customerId,
        items: firstDocument!.items,
        status: "PENDING",
        totalAmount: 20.0,
        createdAt: firstDocument!.createdAt,
      });
      expect(secondOrder!).toEqual({
        id: "order-2",
        customerId,
        items: secondDocument!.items,
        status: "CONFIRMED",
        totalAmount: 15.0,
        createdAt: secondDocument!.createdAt,
      });
      expect(OrderModel.find).toHaveBeenCalledWith({ customerId });
    });

    it("should return empty array when customer has no orders", async () => {
      const customerId = "customer-123";

      (OrderModel.find as ReturnType<typeof jest.fn>).mockResolvedValue([]);

      const result = await repository.listByCustomer(customerId);

      expect(result).toEqual([]);
      expect(OrderModel.find).toHaveBeenCalledWith({ customerId });
    });
  });

  describe("findAll", () => {
    it("should return all orders", async () => {
      const mockDocuments = [
        {
          _id: { toString: () => "order-1" },
          customerId: "customer-1",
          items: [
            {
              productId: "product-1",
              quantity: 1,
              unitPrice: 10.0,
            },
          ],
          status: "PENDING" as const,
          totalAmount: 10.0,
          createdAt: new Date("2024-01-01"),
        },
        {
          _id: { toString: () => "order-2" },
          customerId: "customer-2",
          items: [
            {
              productId: "product-2",
              quantity: 2,
              unitPrice: 15.0,
            },
          ],
          status: "PAID" as const,
          totalAmount: 30.0,
          createdAt: new Date("2024-01-02"),
        },
      ];

      (OrderModel.find as ReturnType<typeof jest.fn>).mockResolvedValue(
        mockDocuments
      );

      const result = await repository.findAll();

      expect(result).toHaveLength(2);
      const firstOrder = result[0];
      const secondOrder = result[1];

      expect(firstOrder).toBeDefined();
      expect(secondOrder).toBeDefined();
      expect(firstOrder!.id).toBe("order-1");
      expect(secondOrder!.id).toBe("order-2");
      expect(OrderModel.find).toHaveBeenCalledWith();
    });

    it("should return empty array when there are no orders", async () => {
      (OrderModel.find as ReturnType<typeof jest.fn>).mockResolvedValue([]);

      const result = await repository.findAll();

      expect(result).toEqual([]);
      expect(OrderModel.find).toHaveBeenCalledWith();
    });
  });

  describe("update", () => {
    it("should update an order successfully", async () => {
      const orderId = "order-123";
      const updatedOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 3,
            unitPrice: 10.0,
          },
        ],
        status: "ENVIADO",
        totalAmount: 30.0,
        createdAt: new Date("2024-01-01"),
      };

      const mockUpdatedDocument = {
        _id: { toString: () => orderId },
        customerId: updatedOrder.customerId,
        items: updatedOrder.items,
        status: updatedOrder.status,
        totalAmount: updatedOrder.totalAmount,
        createdAt: updatedOrder.createdAt,
      };

      (
        OrderModel.findByIdAndUpdate as ReturnType<typeof jest.fn>
      ).mockResolvedValue(mockUpdatedDocument);

      const result = await repository.update(orderId, updatedOrder);

      expect(result).toEqual({
        id: orderId,
        customerId: updatedOrder.customerId,
        items: updatedOrder.items,
        status: updatedOrder.status,
        totalAmount: updatedOrder.totalAmount,
        createdAt: updatedOrder.createdAt,
      });
      expect(OrderModel.findByIdAndUpdate).toHaveBeenCalledTimes(1);
      expect(OrderModel.findByIdAndUpdate).toHaveBeenCalledWith(
        orderId,
        updatedOrder,
        { new: true }
      );
    });

    it("should return null when order to update is not found", async () => {
      const orderId = "non-existent-id";
      const orderToUpdate: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "EM_PROCESSAMENTO",
        totalAmount: 0,
      };

      (
        OrderModel.findByIdAndUpdate as ReturnType<typeof jest.fn>
      ).mockResolvedValue(null);

      const result = await repository.update(orderId, orderToUpdate);

      expect(result).toBeNull();
      expect(OrderModel.findByIdAndUpdate).toHaveBeenCalledWith(
        orderId,
        orderToUpdate,
        { new: true }
      );
    });
  });

  describe("delete", () => {
    it("should delete an order successfully", async () => {
      const orderId = "order-123";

      (
        OrderModel.findByIdAndDelete as ReturnType<typeof jest.fn>
      ).mockResolvedValue({});

      await repository.delete(orderId);

      expect(OrderModel.findByIdAndDelete).toHaveBeenCalledTimes(1);
      expect(OrderModel.findByIdAndDelete).toHaveBeenCalledWith(orderId);
    });

    it("should not throw error when deleting non-existent order", async () => {
      const orderId = "non-existent-id";

      (
        OrderModel.findByIdAndDelete as ReturnType<typeof jest.fn>
      ).mockResolvedValue(null);

      await expect(repository.delete(orderId)).resolves.not.toThrow();
      expect(OrderModel.findByIdAndDelete).toHaveBeenCalledWith(orderId);
    });
  });
});
