import { IOrderRepository } from "../../domain/order.repository";
import { Order } from "../../domain/order.entity";
import { OrderModel } from "./order.model";
import mongoose, { type ClientSession } from "mongoose";

export class MongoOrderRepository implements IOrderRepository {
  async create(
    order: Omit<Order, "id" | "createdAt" | "updatedAt" | "deletedAt">
  ): Promise<Order> {
    try {
    const newOrder = await OrderModel.create(order);
    return this.toDomain(newOrder);
    } catch (error) {
      console.error("Error creating order in repository:", error);
      throw error;
    }
  }

  async createWithSession(
    order: Omit<Order, "id" | "createdAt" | "updatedAt" | "deletedAt">,
    session: ClientSession
  ): Promise<Order> {
    try {
      const newOrder = await OrderModel.create([order], { session });
      return this.toDomain(newOrder[0]);
    } catch (error) {
      console.error("Error creating order in repository:", error);
      throw error;
    }
  }

  async findById(id: string): Promise<Order | null> {
    const order = await OrderModel.findById(id);
    return order ? this.toDomain(order) : null;
  }

  async listByCustomer(customerId: string): Promise<Order[]> {
    const orders = await OrderModel.find({ customerId });
    return orders.map(this.toDomain);
  }

  async findAll(): Promise<Order[]> {
    const orders = await OrderModel.find();
    return orders.map((order) => this.toDomain(order));
  }

  async update(id: string, order: Order): Promise<Order | null> {
    const updatedOrder = await OrderModel.findByIdAndUpdate(id, order, {
      new: true,
    });
    return updatedOrder ? this.toDomain(updatedOrder) : null;
  }

  async delete(id: string): Promise<void> {
    await OrderModel.findByIdAndDelete(id);
  }

  private toDomain(doc: any): Order {
    return {
      id: doc._id?.toString() || doc.id,
      customerId: doc.customerId,
      items: doc.items,
      status: doc.status,
      totalAmount: doc.totalAmount,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }
}
