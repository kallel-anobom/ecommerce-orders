import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { GetOrderByIdUseCase } from "../get-order-by-id.usecase";
import { IOrderRepository } from "../../domain/order.repository";
import { Order } from "../../domain/order.entity";
import { NotFoundError, AppError } from "../../../../core/errors";

describe("GetOrderByIdUseCase", () => {
  let getOrderByIdUseCase: GetOrderByIdUseCase;
  let mockOrderRepository: {
    create: ReturnType<typeof jest.fn>;
    findById: ReturnType<typeof jest.fn>;
    listByCustomer: ReturnType<typeof jest.fn>;
    findAll: ReturnType<typeof jest.fn>;
    update: ReturnType<typeof jest.fn>;
    delete: ReturnType<typeof jest.fn>;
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

    getOrderByIdUseCase = new GetOrderByIdUseCase(
      mockOrderRepository as unknown as IOrderRepository
    );
  });

  describe("execute", () => {
    it("should return an order when found", async () => {
      const orderId = "order-123";
      const expectedOrder: Order = {
        id: orderId,
        customerId: "customer-123",
        items: [
          {
            productId: "product-1",
            quantity: 2,
            unitPrice: 10.0,
          },
        ],
        status: "CRIADO",
        totalAmount: 20.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockOrderRepository.findById.mockResolvedValue(expectedOrder);

      const result = await getOrderByIdUseCase.execute(orderId);

      expect(result).toEqual(expectedOrder);
      expect(mockOrderRepository.findById).toHaveBeenCalledTimes(1);
      expect(mockOrderRepository.findById).toHaveBeenCalledWith(orderId);
    });

    it("should throw NotFoundError when order is not found", async () => {
      const orderId = "non-existent-id";

      mockOrderRepository.findById.mockResolvedValue(null);

      await expect(getOrderByIdUseCase.execute(orderId)).rejects.toThrow(
        AppError
      );
      await expect(getOrderByIdUseCase.execute(orderId)).rejects.toThrow(
        "Order not found"
      );
      expect(mockOrderRepository.findById).toHaveBeenCalledWith(orderId);
    });

    it("should throw an error when orderId is empty string", async () => {
      const orderId = "";

      await expect(getOrderByIdUseCase.execute(orderId)).rejects.toThrow(
        "Order ID is required"
      );
      expect(mockOrderRepository.findById).not.toHaveBeenCalled();
    });

    it("should throw an error when orderId is null", async () => {
      const orderId = null as unknown as string;

      await expect(getOrderByIdUseCase.execute(orderId)).rejects.toThrow(
        "Order ID is required"
      );
      expect(mockOrderRepository.findById).not.toHaveBeenCalled();
    });

    it("should throw an error when orderId is undefined", async () => {
      const orderId = undefined as unknown as string;

      await expect(getOrderByIdUseCase.execute(orderId)).rejects.toThrow(
        "Order ID is required"
      );
      expect(mockOrderRepository.findById).not.toHaveBeenCalled();
    });
  });
});
