import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import {
  findOrderByTranId,
  getOrderByNumberForUser,
  markOrderPaymentFailed,
  markOrderPaymentPaid,
  setOrderTransactionId,
} from '../models/order.model.js';
import {
  initiateSslcommerzPayment,
  validateSslcommerzPayment,
} from '../services/sslcommerz.service.js';
import { sendOrderConfirmationNotification } from '../services/sms.service.js';

export const getManualPaymentMethods = async (req, res, next) => {
  try {
    const [methods] = await pool.query(
      `SELECT id, provider_name, account_number, account_type, instructions
       FROM manual_payment_methods
       WHERE is_active = 1
       ORDER BY sort_order ASC, id ASC`
    );
    return res.status(200).json({ success: true, methods });
  } catch (error) {
    return next(error);
  }
};

export const initSslcommerz = async (req, res, next) => {
  try {
    const { orderNumber } = req.body;
    const data = await getOrderByNumberForUser(orderNumber, req.user.id);

    if (!data?.order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const { order } = data;
    if (order.payment_method !== 'sslcommerz') {
      return res.status(400).json({
        success: false,
        message: 'Order payment method is not SSLCommerz',
      });
    }

    if (order.payment_status === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Order is already paid',
      });
    }

    const tranId = `${order.order_number}-${Date.now()}`;
    await setOrderTransactionId(order.id, tranId);

    const session = await initiateSslcommerzPayment({
      order,
      user: req.user,
      tranId,
    });

    return res.status(200).json({
      success: true,
      gatewayUrl: session.GatewayPageURL,
      tranId,
    });
  } catch (error) {
    return next(error);
  }
};

export const sslcommerzSuccess = async (req, res) => {
  const tranId = req.body?.tran_id || req.query?.tran_id;
  const valId = req.body?.val_id || req.query?.val_id;

  if (!tranId || !valId) {
    return res.redirect(`${env.clientUrl}/`);
  }

  try {
    const order = await findOrderByTranId(tranId);
    if (!order) {
      return res.redirect(`${env.clientUrl}/`);
    }

    // Never trust callback body alone: verify via SSLCommerz Validation API
    const validation = await validateSslcommerzPayment(valId);
    const isValidStatus =
      validation.status === 'VALID' || validation.status === 'VALIDATED';
    const amountMatches =
      Math.abs(Number(validation.amount) - Number(order.total)) < 1;

    if (!isValidStatus || !amountMatches) {
      await markOrderPaymentFailed(order.id);
      return res.redirect(
        `${env.clientUrl}/payment-failed/${order.order_number}?reason=validation_failed`
      );
    }

    if (order.payment_status !== 'paid') {
      const updatedOrder = await markOrderPaymentPaid({
        orderId: order.id,
        valId,
      });
      await sendOrderConfirmationNotification({
        order: updatedOrder,
        userEmail: order.user_email,
      });
    }

    return res.redirect(
      `${env.clientUrl}/order-success/${order.order_number}?payment=success`
    );
  } catch {
    return res.redirect(`${env.clientUrl}/`);
  }
};

export const sslcommerzFail = async (req, res) => {
  const tranId = req.body?.tran_id || req.query?.tran_id;
  if (!tranId) return res.redirect(`${env.clientUrl}/`);

  const order = await findOrderByTranId(tranId);
  if (!order) return res.redirect(`${env.clientUrl}/`);

  await markOrderPaymentFailed(order.id);
  return res.redirect(
    `${env.clientUrl}/payment-failed/${order.order_number}?reason=failed`
  );
};

export const sslcommerzCancel = async (req, res) => {
  const tranId = req.body?.tran_id || req.query?.tran_id;
  if (!tranId) return res.redirect(`${env.clientUrl}/`);

  const order = await findOrderByTranId(tranId);
  if (!order) return res.redirect(`${env.clientUrl}/`);

  await markOrderPaymentFailed(order.id);
  return res.redirect(
    `${env.clientUrl}/payment-failed/${order.order_number}?reason=cancelled`
  );
};

export const sslcommerzIpn = async (req, res) => {
  const { tran_id: tranId, val_id: valId, status } = req.body || {};

  if (!tranId) {
    return res.status(400).json({ success: false, message: 'Missing tran_id' });
  }

  try {
    const order = await findOrderByTranId(tranId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if ((status === 'VALID' || status === 'VALIDATED') && valId) {
      const validation = await validateSslcommerzPayment(valId);
      const isValidStatus =
        validation.status === 'VALID' || validation.status === 'VALIDATED';
      const amountMatches =
        Math.abs(Number(validation.amount) - Number(order.total)) < 1;

      if (isValidStatus && amountMatches && order.payment_status !== 'paid') {
        const updatedOrder = await markOrderPaymentPaid({
          orderId: order.id,
          valId,
        });
        await sendOrderConfirmationNotification({
          order: updatedOrder,
          userEmail: order.user_email,
        });
      }
    } else if (status === 'FAILED' || status === 'CANCELLED') {
      await markOrderPaymentFailed(order.id);
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
