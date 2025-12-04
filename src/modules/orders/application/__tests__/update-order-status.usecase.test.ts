import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { UpdateOrderStatusUseCase } from "../update-order-status.usecase";
import { IOrderRepository } from "../../domain/order.repository";
import { Order, OrderStatus } from "../../domain/order.entity";
import { AppError } from "../../../../core/errors";
import { IOutboxRepository } from "../../infra/db/outbox.repository";

describe("UpdateOrderStatusUseCase", () => {
  let updateOrderStatusUseCase: UpdateOrderStatusUseCase;
  let mockOrderRepository: {
    create: ReturnType<typeof jest.fn>;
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

    updateOrderStatusUseCase = new UpdateOrderStatusUseCase(
      mockOrderRepository as unknown as IOrderRepository,
      mockOutboxRepository as unknown as IOutboxRepository
    );
  });

  describe("execute", () => {
    it("should update order status from CRIADO to EM_PROCESSAMENTO", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "CRIADO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedOrder: Order = {
        ...currentOrder,
        status: "EM_PROCESSAMENTO",
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);
      mockOrderRepository.update.mockResolvedValue(updatedOrder);

      const result = await updateOrderStatusUseCase.execute({
        orderId,
        status: "EM_PROCESSAMENTO",
      });

      expect(result.status).toBe("EM_PROCESSAMENTO");
      expect(mockOrderRepository.findById).toHaveBeenCalledWith(orderId);
      expect(mockOrderRepository.update).toHaveBeenCalledWith(
        orderId,
        expect.objectContaining({ status: "EM_PROCESSAMENTO" })
      );
      expect(mockOutboxRepository.save).toHaveBeenCalledWith({
        eventType: "order.updated",
        eventPayload: expect.objectContaining({
          orderId,
          status: "EM_PROCESSAMENTO",
          previousStatus: "CRIADO",
        }),
      });
    });

    it("should update order status from EM_PROCESSAMENTO to ENVIADO", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "EM_PROCESSAMENTO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedOrder: Order = {
        ...currentOrder,
        status: "ENVIADO",
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);
      mockOrderRepository.update.mockResolvedValue(updatedOrder);

      const result = await updateOrderStatusUseCase.execute({
        orderId,
        status: "ENVIADO",
      });

      expect(result.status).toBe("ENVIADO");
      expect(mockOutboxRepository.save).toHaveBeenCalledWith({
        eventType: "order.updated",
        eventPayload: expect.objectContaining({
          orderId,
          status: "ENVIADO",
          previousStatus: "EM_PROCESSAMENTO",
        }),
      });
    });

    it("should update order status from ENVIADO to ENTREGUE", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "ENVIADO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedOrder: Order = {
        ...currentOrder,
        status: "ENTREGUE",
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);
      mockOrderRepository.update.mockResolvedValue(updatedOrder);

      const result = await updateOrderStatusUseCase.execute({
        orderId,
        status: "ENTREGUE",
      });

      expect(result.status).toBe("ENTREGUE");
      expect(mockOutboxRepository.save).toHaveBeenCalledWith({
        eventType: "order.updated",
        eventPayload: expect.objectContaining({
          orderId,
          status: "ENTREGUE",
          previousStatus: "ENVIADO",
        }),
      });
    });

    it("should throw BadRequestError when orderId is missing", async () => {
      await expect(
        updateOrderStatusUseCase.execute({
          orderId: "",
          status: "EM_PROCESSAMENTO",
        })
      ).rejects.toThrow(AppError);
      await expect(
        updateOrderStatusUseCase.execute({
          orderId: "",
          status: "EM_PROCESSAMENTO",
        })
      ).rejects.toThrow("Order ID is required");
    });

    it("should throw BadRequestError when status is missing", async () => {
      await expect(
        updateOrderStatusUseCase.execute({
          orderId: "order-123",
          status: undefined as unknown as OrderStatus,
        })
      ).rejects.toThrow(AppError);
      await expect(
        updateOrderStatusUseCase.execute({
          orderId: "order-123",
          status: undefined as unknown as OrderStatus,
        })
      ).rejects.toThrow("Status is required");
    });

    it("should throw NotFoundError when order is not found", async () => {
      const orderId = "non-existent-id";

      mockOrderRepository.findById.mockResolvedValue(null);

      await expect(
        updateOrderStatusUseCase.execute({
          orderId,
          status: "EM_PROCESSAMENTO",
        })
      ).rejects.toThrow(AppError);
      await expect(
        updateOrderStatusUseCase.execute({
          orderId,
          status: "EM_PROCESSAMENTO",
        })
      ).rejects.toThrow("Order not found");
    });

    it("should throw BadRequestError for invalid status transition from CRIADO to ENVIADO", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "CRIADO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);

      await expect(
        updateOrderStatusUseCase.execute({
          orderId,
          status: "ENVIADO",
        })
      ).rejects.toThrow(AppError);
      await expect(
        updateOrderStatusUseCase.execute({
          orderId,
          status: "ENVIADO",
        })
      ).rejects.toThrow("Cannot change status from CRIADO to ENVIADO");
    });

    it("should throw BadRequestError for invalid status transition from CANCELADO", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "CANCELADO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);

      await expect(
        updateOrderStatusUseCase.execute({
          orderId,
          status: "EM_PROCESSAMENTO",
        })
      ).rejects.toThrow(AppError);
    });

    it("should throw BadRequestError for invalid status transition from REEMBOLSADO", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "REEMBOLSADO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);

      await expect(
        updateOrderStatusUseCase.execute({
          orderId,
          status: "EM_PROCESSAMENTO",
        })
      ).rejects.toThrow(AppError);
    });

    it("should throw NotFoundError when order is not found after update", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "CRIADO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);
      mockOrderRepository.update.mockResolvedValue(null);

      await expect(
        updateOrderStatusUseCase.execute({
          orderId,
          status: "EM_PROCESSAMENTO",
        })
      ).rejects.toThrow(AppError);
      await expect(
        updateOrderStatusUseCase.execute({
          orderId,
          status: "EM_PROCESSAMENTO",
        })
      ).rejects.toThrow("Order not found after update");
    });

    it("should allow transition from CRIADO to CANCELADO", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "CRIADO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedOrder: Order = {
        ...currentOrder,
        status: "CANCELADO",
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);
      mockOrderRepository.update.mockResolvedValue(updatedOrder);

      const result = await updateOrderStatusUseCase.execute({
        orderId,
        status: "CANCELADO",
      });

      expect(result.status).toBe("CANCELADO");
      expect(mockOutboxRepository.save).toHaveBeenCalledWith({
        eventType: "order.updated",
        eventPayload: expect.objectContaining({
          orderId,
          status: "CANCELADO",
          previousStatus: "CRIADO",
        }),
      });
    });

    it("should allow transition from EM_PROCESSAMENTO to CANCELADO", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "EM_PROCESSAMENTO",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedOrder: Order = {
        ...currentOrder,
        status: "CANCELADO",
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);
      mockOrderRepository.update.mockResolvedValue(updatedOrder);

      const result = await updateOrderStatusUseCase.execute({
        orderId,
        status: "CANCELADO",
      });

      expect(result.status).toBe("CANCELADO");
      expect(mockOutboxRepository.save).toHaveBeenCalledWith({
        eventType: "order.updated",
        eventPayload: expect.objectContaining({
          orderId,
          status: "CANCELADO",
          previousStatus: "EM_PROCESSAMENTO",
        }),
      });
    });

    it("should allow transition from ENTREGUE to REEMBOLSADO", async () => {
      const orderId = "order-123";
      const currentOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [],
        status: "ENTREGUE",
        totalAmount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedOrder: Order = {
        ...currentOrder,
        status: "REEMBOLSADO",
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(currentOrder);
      mockOrderRepository.update.mockResolvedValue(updatedOrder);

      const result = await updateOrderStatusUseCase.execute({
        orderId,
        status: "REEMBOLSADO",
      });

      expect(result.status).toBe("REEMBOLSADO");
      expect(mockOutboxRepository.save).toHaveBeenCalledWith({
        eventType: "order.updated",
        eventPayload: expect.objectContaining({
          orderId,
          status: "REEMBOLSADO",
          previousStatus: "ENTREGUE",
        }),
      });
    });
  });
});
