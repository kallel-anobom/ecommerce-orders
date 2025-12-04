import { Request, Response, NextFunction } from "express";
import { CreateOrderUseCase } from "../../application/create-order.usecase";
import { ListOrdersByCustomerUseCase } from "../../application/list-orders.usecase";
import { GetOrderByIdUseCase } from "../../application/get-order-by-id.usecase";
import { UpdateOrderStatusUseCase } from "../../application/update-order-status.usecase";
import { HttpResponse } from "../../../../core/http/HttpResponse";
import { logger } from "../../../../core/logger";

export class OrderController {
  constructor(
    private readonly createOrderUseCase: CreateOrderUseCase,
    private readonly listOrdersByCustomerUseCase: ListOrdersByCustomerUseCase,
    private readonly getOrderByIdUseCase: GetOrderByIdUseCase,
    private readonly updateOrderStatusUseCase: UpdateOrderStatusUseCase
  ) {}

  async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const { customerId, items } = req.body;

      if (!customerId || !items) {
        return HttpResponse.badRequest(
          res,
          "Customer ID and items are required"
        );
      }

      const order = await this.createOrderUseCase.execute({
        customerId,
        items,
      });

      return HttpResponse.created(res, order);
    } catch (error) {
      logger.error({
        type: "order_creation_error",
        error:
          error instanceof Error
            ? {
                message: error.message,
                stack: error.stack,
                name: error.name,
              }
            : String(error),
      });
      next(error);
    }
  }

  async listOrdersByCustomer(req: Request, res: Response, next: NextFunction) {
    try {
      const { customerId } = req.params;
      if (!customerId) {
        return HttpResponse.badRequest(res, "Customer ID is required");
      }
      const orders = await this.listOrdersByCustomerUseCase.execute(customerId);
      return HttpResponse.ok(res, orders);
    } catch (error) {
      next(error);
    }
  }

  async getOrderById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      if (!id) {
        return HttpResponse.badRequest(res, "Order ID is required");
      }
      const order = await this.getOrderByIdUseCase.execute(id);
      return HttpResponse.ok(res, order);
    } catch (error) {
      next(error);
    }
  }

  async updateOrderStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!id) {
        return HttpResponse.badRequest(res, "Order ID is required");
      }

      if (!status) {
        return HttpResponse.badRequest(res, "Status is required");
      }

      const order = await this.updateOrderStatusUseCase.execute({
        orderId: id,
        status,
      });

      return HttpResponse.ok(res, order);
    } catch (error) {
      next(error);
    }
  }
}
