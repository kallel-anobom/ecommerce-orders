import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { ListOrdersByCustomerUseCase } from "../list-orders.usecase";
import { IOrderRepository } from "../../domain/order.repository";
import { Order } from "../../domain/order.entity";

describe("ListOrdersByCustomerUseCase", () => {
  let listOrdersByCustomerUseCase: ListOrdersByCustomerUseCase;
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

    listOrdersByCustomerUseCase = new ListOrdersByCustomerUseCase(
      mockOrderRepository as unknown as IOrderRepository
    );
  });

  describe("execute", () => {
    it("should return orders list when customer has orders", async () => {
      const customerId = "customer-123";
      const expectedOrders: Order[] = [
        {
          id: "order-1",
          customerId,
          items: [
            {
              productId: "product-1",
              quantity: 2,
              unitPrice: 10.0,
            },
          ],
          status: "EM_PROCESSAMENTO",
          totalAmount: 20.0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "order-2",
          customerId,
          items: [
            {
              productId: "product-2",
              quantity: 1,
              unitPrice: 15.0,
            },
          ],
          status: "CRIADO",
          totalAmount: 15.0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockOrderRepository.listByCustomer.mockResolvedValue(expectedOrders);

      const result = await listOrdersByCustomerUseCase.execute(customerId);

      expect(result).toEqual(expectedOrders);
      expect(mockOrderRepository.listByCustomer).toHaveBeenCalledTimes(1);
      expect(mockOrderRepository.listByCustomer).toHaveBeenCalledWith(
        customerId
      );
    });

    it("should return empty array when customer has no orders", async () => {
      const customerId = "customer-123";
      const emptyOrders: Order[] = [];

      mockOrderRepository.listByCustomer.mockResolvedValue(emptyOrders);

      const result = await listOrdersByCustomerUseCase.execute(customerId);

      expect(result).toEqual([]);
      expect(mockOrderRepository.listByCustomer).toHaveBeenCalledWith(
        customerId
      );
    });

    it("should return empty array when repository returns null", async () => {
      const customerId = "customer-123";

      mockOrderRepository.listByCustomer.mockResolvedValue(null);

      const result = await listOrdersByCustomerUseCase.execute(customerId);

      expect(result).toEqual([]);
      expect(mockOrderRepository.listByCustomer).toHaveBeenCalledWith(
        customerId
      );
    });

    it("should throw an error when customerId is empty string", async () => {
      const customerId = "";

      await expect(
        listOrdersByCustomerUseCase.execute(customerId)
      ).rejects.toThrow("Customer ID is required");
      expect(mockOrderRepository.listByCustomer).not.toHaveBeenCalled();
    });

    it("should throw an error when customerId is null", async () => {
      const customerId = null as unknown as string;

      await expect(
        listOrdersByCustomerUseCase.execute(customerId)
      ).rejects.toThrow("Customer ID is required");
      expect(mockOrderRepository.listByCustomer).not.toHaveBeenCalled();
    });

    it("should throw an error when customerId is undefined", async () => {
      const customerId = undefined as unknown as string;

      await expect(
        listOrdersByCustomerUseCase.execute(customerId)
      ).rejects.toThrow("Customer ID is required");
      expect(mockOrderRepository.listByCustomer).not.toHaveBeenCalled();
    });

    it("should return orders even with single order", async () => {
      const customerId = "customer-123";
      const expectedOrders: Order[] = [
        {
          id: "order-1",
          customerId,
          items: [
            {
              productId: "product-1",
              quantity: 1,
              unitPrice: 10.0,
            },
          ],
          status: "EM_PROCESSAMENTO",
          totalAmount: 10.0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockOrderRepository.listByCustomer.mockResolvedValue(expectedOrders);

      const result = await listOrdersByCustomerUseCase.execute(customerId);

      expect(result).toEqual(expectedOrders);
      expect(result.length).toBe(1);
      expect(mockOrderRepository.listByCustomer).toHaveBeenCalledWith(
        customerId
      );
    });
  });
});
