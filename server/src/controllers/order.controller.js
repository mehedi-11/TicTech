import {
  cancelOrderTransaction,
  createOrderTransaction,
  getOrderByNumberForUser,
  getUserOrders,
  trackOrderPublic,
} from '../models/order.model.js';
import {
  getCartDetails,
  getOrCreateCartId,
  getProductStockAndPrice,
  upsertCartItem,
} from '../models/cart.model.js';
import { sendOrderConfirmationNotification } from '../services/sms.service.js';
import { streamOrderInvoicePdf } from '../services/invoice.service.js';

export const trackOrder = async (req, res, next) => {
  try {
    const { orderNumber, phone } = req.query;
    if (!orderNumber || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Both orderNumber and phone are required',
      });
    }
    const data = await trackOrderPublic(String(orderNumber), String(phone));
    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'No order found matching that order number and phone number',
      });
    }
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return next(error);
  }
};

export const placeOrder = async (req, res, next) => {
  try {
    const { order, items } = await createOrderTransaction({
      userId: req.user.id,
      ...req.body,
    });

    if (order.payment_method === 'cod' || order.payment_method === 'manual') {
      await sendOrderConfirmationNotification({
        order,
        userEmail: req.user.email,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order,
      items,
    });
  } catch (error) {
    return next(error);
  }
};

export const listMyOrders = async (req, res, next) => {
  try {
    const orders = await getUserOrders(req.user.id);
    return res.status(200).json({ success: true, orders });
  } catch (error) {
    return next(error);
  }
};

export const getOrderDetails = async (req, res, next) => {
  try {
    const data = await getOrderByNumberForUser(req.params.orderNumber, req.user.id);
    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }
    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    return next(error);
  }
};

export const cancelOrder = async (req, res, next) => {
  try {
    const data = await cancelOrderTransaction(req.params.orderNumber, req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Order cancelled and stock restored',
      ...data,
    });
  } catch (error) {
    return next(error);
  }
};

export const reorderOrder = async (req, res, next) => {
  try {
    const data = await getOrderByNumberForUser(req.params.orderNumber, req.user.id);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const cartId = await getOrCreateCartId(req.user.id);
    let addedCount = 0;

    for (const item of data.items) {
      const stockInfo = await getProductStockAndPrice(
        item.product_id,
        item.variant_id || null
      );
      if (!stockInfo || stockInfo.availableStock <= 0) continue;

      const qty = Math.min(Number(item.quantity), stockInfo.availableStock);
      try {
        await upsertCartItem({
          cartId,
          productId: item.product_id,
          variantId: item.variant_id || null,
          quantity: qty,
          availableStock: stockInfo.availableStock,
        });
        addedCount += 1;
      } catch {
        // Skip items that exceed available stock
      }
    }

    if (addedCount === 0) {
      return res.status(400).json({
        success: false,
        message: 'None of the items from this order are currently in stock',
      });
    }

    const cart = await getCartDetails(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Items added to your cart',
      ...cart,
    });
  } catch (error) {
    return next(error);
  }
};

export const downloadInvoice = async (req, res, next) => {
  try {
    const data = await getOrderByNumberForUser(req.params.orderNumber, req.user.id);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    return streamOrderInvoicePdf(res, data.order, data.items);
  } catch (error) {
    return next(error);
  }
};
