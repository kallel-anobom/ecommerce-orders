import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { CreateOrderUseCase } from "../create-order.usecase";
import { IOrderRepository } from "../../domain/order.repository";
import { Order, OrderItem } from "../../domain/order.entity";
import { IOutboxRepository } from "../../infra/db/outbox.repository";
import { MongoOrderRepository } from "../../infra/db/order.repository.mongo";

// Mock mongoose to avoid real database connections in tests
const mockSession = {
  startTransaction: jest.fn(),
  commitTransaction: jest.fn(() => Promise.resolve()),
  abortTransaction: jest.fn(() => Promise.resolve()),
  endSession: jest.fn(() => Promise.resolve()),
};

jest.mock("mongoose", () => ({
  default: {
    startSession: jest.fn(() => Promise.resolve(mockSession)),
  },
  startSession: jest.fn(() => Promise.resolve(mockSession)),
}));

describe("CreateOrderUseCase", () => {
  let createOrderUseCase: CreateOrderUseCase;
  let mockOrderRepository: {
    create: ReturnType<typeof jest.fn>;
    createWithSession: ReturnType<typeof jest.fn>;
    findById: ReturnType<typeof jest.fn>;
    listByCustomer: ReturnType<typeof jest.fn>;
    findAll: ReturnType<typeof jest.fn>;
    update: ReturnType<typeof jest.fn>;
    delete: ReturnType<typeof jest.fn>;
  };
  let mockOutboxRepository: {
    save: ReturnType<typeof jest.fn>;
    findUnpublished: ReturnType<typeof jest.fn>;
    markAsPublished: ReturnType<typeof jest.fn>;
    markAsFailed: ReturnType<typeof jest.fn>;
  };

  beforeEach(() => {
    mockOrderRepository = {
      create: jest.fn(),
      createWithSession: jest.fn(),
      findById: jest.fn(),
      listByCustomer: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    mockOutboxRepository = {
      save: jest.fn<(event: any, session?: any) => Promise<string>>().mockResolvedValue("outbox-id-123"),
      findUnpublished: jest.fn(),
      markAsPublished: jest.fn(),
      markAsFailed: jest.fn(),
    };

    createOrderUseCase = new CreateOrderUseCase(
      mockOrderRepository as unknown as IOrderRepository,
      mockOutboxRepository as unknown as IOutboxRepository
    );
  });

  describe("execute", () => {
    it("should create an order successfully with valid input", async () => {
      const input = {
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 2,
            unitPrice: 10.0,
          },
          {
            productId: "product-2",
            quantity: 1,
            unitPrice: 15.0,
          },
        ] as OrderItem[],
      };

      const expectedOrder: Order = {
        id: "order-123",
        customerId: input.customerId,
        items: input.items,
        status: "CRIADO",
        totalAmount: 35.0, // (2 * 10) + (1 * 15)
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.createWithSession.mockResolvedValue(expectedOrder);

      const result = await createOrderUseCase.execute(input);

      expect(result).toEqual(expectedOrder);
      expect(mockOrderRepository.createWithSession).toHaveBeenCalledTimes(1);
      expect(mockOrderRepository.createWithSession).toHaveBeenCalledWith(
        {
          customerId: input.customerId,
          items: input.items,
          status: "CRIADO",
          totalAmount: 35.0,
        },
        expect.anything()
      );
      expect(mockOutboxRepository.save).toHaveBeenCalledTimes(1);
      expect(mockOutboxRepository.save).toHaveBeenCalledWith(
        {
          eventType: "order.created",
          eventPayload: {
            orderId: expectedOrder.id,
            customerId: expectedOrder.customerId,
            totalAmount: expectedOrder.totalAmount,
            status: expectedOrder.status,
            items: expectedOrder.items,
            createdAt: expectedOrder.createdAt,
          },
        },
        expect.anything()
      );
    });

    it("should calculate total amount correctly for multiple items", async () => {
      const input = {
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 3,
            unitPrice: 5.5,
          },
          {
            productId: "product-2",
            quantity: 2,
            unitPrice: 10.0,
          },
        ] as OrderItem[],
      };

      const expectedOrder: Order = {
        id: "order-123",
        customerId: input.customerId,
        items: input.items,
        status: "CRIADO",
        totalAmount: 36.5, // (3 * 5.5) + (2 * 10) = 16.5 + 20 = 36.5
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.createWithSession.mockResolvedValue(expectedOrder);

      const result = await createOrderUseCase.execute(input);

      expect(result.totalAmount).toBe(36.5);
      expect(mockOrderRepository.createWithSession).toHaveBeenCalledWith(
        expect.objectContaining({
          totalAmount: 36.5,
        }),
        expect.anything()
      );
      expect(mockOutboxRepository.save).toHaveBeenCalledTimes(1);
      expect(mockOutboxRepository.save).toHaveBeenCalledWith(
        {
          eventType: "order.created",
          eventPayload: {
            orderId: expectedOrder.id,
            customerId: expectedOrder.customerId,
            totalAmount: expectedOrder.totalAmount,
            status: expectedOrder.status,
            items: expectedOrder.items,
            createdAt: expectedOrder.createdAt,
          },
        },
        expect.anything()
      );
    });

    it("should set status to PENDING for new orders", async () => {
      const input = {
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 1,
            unitPrice: 10.0,
          },
        ] as OrderItem[],
      };

      const expectedOrder: Order = {
        id: "order-123",
        customerId: input.customerId,
        items: input.items,
        status: "CRIADO",
        totalAmount: 10.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.createWithSession.mockResolvedValue(expectedOrder);

      await createOrderUseCase.execute(input);

      expect(mockOrderRepository.createWithSession).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "CRIADO",
        }),
        expect.anything()
      );
      expect(mockOutboxRepository.save).toHaveBeenCalledTimes(1);
      expect(mockOutboxRepository.save).toHaveBeenCalledWith(
        {
          eventType: "order.created",
          eventPayload: {
            orderId: expectedOrder.id,
            customerId: expectedOrder.customerId,
            totalAmount: expectedOrder.totalAmount,
            status: expectedOrder.status,
            items: expectedOrder.items,
            createdAt: expectedOrder.createdAt,
          },
        },
        expect.anything()
      );
    });

    it("should throw an error when items array is empty", async () => {
      const input = {
        customerId: "customer-123",
        items: [] as OrderItem[],
      };

      await expect(createOrderUseCase.execute(input)).rejects.toThrow(
        "Order must have at least one item"
      );
      expect(mockOrderRepository.createWithSession).not.toHaveBeenCalled();
      expect(mockOutboxRepository.save).not.toHaveBeenCalled();
    });

    it("should throw an error when items is null", async () => {
      const input = {
        customerId: "customer-123",
        items: null as unknown as OrderItem[],
      };

      await expect(createOrderUseCase.execute(input)).rejects.toThrow(
        "Order must have at least one item"
      );
      expect(mockOrderRepository.createWithSession).not.toHaveBeenCalled();
      expect(mockOutboxRepository.save).not.toHaveBeenCalled();
    });

    it("should throw an error when items is undefined", async () => {
      const input = {
        customerId: "customer-123",
        items: undefined as unknown as OrderItem[],
      };

      await expect(createOrderUseCase.execute(input)).rejects.toThrow(
        "Order must have at least one item"
      );
      expect(mockOrderRepository.createWithSession).not.toHaveBeenCalled();
      expect(mockOutboxRepository.save).not.toHaveBeenCalled();
    });

    it("should handle zero quantity items correctly", async () => {
      const input = {
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 0,
            unitPrice: 10.0,
          },
        ] as OrderItem[],
      };

      const expectedOrder: Order = {
        id: "order-123",
        customerId: input.customerId,
        items: input.items,
        status: "CRIADO",
        totalAmount: 0.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.createWithSession.mockResolvedValue(expectedOrder);

      const result = await createOrderUseCase.execute(input);

      expect(result.totalAmount).toBe(0.0);
      expect(mockOrderRepository.createWithSession).toHaveBeenCalledWith(
        expect.objectContaining({
          totalAmount: 0.0,
        }),
        expect.anything()
      );
      expect(mockOutboxRepository.save).toHaveBeenCalledTimes(1);
      expect(mockOutboxRepository.save).toHaveBeenCalledWith(
        {
          eventType: "order.created",
          eventPayload: {
            orderId: expectedOrder.id,
            customerId: expectedOrder.customerId,
            totalAmount: expectedOrder.totalAmount,
            status: expectedOrder.status,
            items: expectedOrder.items,
            createdAt: expectedOrder.createdAt,
          },
        },
        expect.anything()
      );
    });

    it("should publish order created event when order is successfully created", async () => {
      const input = {
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 2,
            unitPrice: 10.0,
          },
        ] as OrderItem[],
      };

      const expectedOrder: Order = {
        id: "order-123",
        customerId: input.customerId,
        items: input.items,
        status: "CRIADO",
        totalAmount: 20.0,
        createdAt: new Date("2024-01-01T10:00:00Z"),
        updatedAt: new Date("2024-01-01T10:00:00Z"),
      };

      mockOrderRepository.createWithSession.mockResolvedValue(expectedOrder);

      await createOrderUseCase.execute(input);

      expect(mockOutboxRepository.save).toHaveBeenCalledTimes(1);
      expect(mockOutboxRepository.save).toHaveBeenCalledWith(
        {
          eventType: "order.created",
          eventPayload: {
            orderId: expectedOrder.id,
            customerId: expectedOrder.customerId,
            totalAmount: expectedOrder.totalAmount,
            status: expectedOrder.status,
            items: expectedOrder.items,
            createdAt: expectedOrder.createdAt,
          },
        },
        expect.anything()
      );
    });

    it("should not save event to outbox when repository throws an error", async () => {
      const input = {
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 1,
            unitPrice: 10.0,
          },
        ] as OrderItem[],
      };

      const error = new Error("Database error");
      mockOrderRepository.createWithSession.mockRejectedValue(error);

      await expect(createOrderUseCase.execute(input)).rejects.toThrow(
        "Database error"
      );

      expect(mockOrderRepository.createWithSession).toHaveBeenCalled();
      expect(mockOutboxRepository.save).not.toHaveBeenCalled();
    });
  });
});
