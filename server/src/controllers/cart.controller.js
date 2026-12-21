import {
  clearUserCart,
  findCartItemById,
  getCartDetails,
  getOrCreateCartId,
  getProductStockAndPrice,
  removeCartItem,
  updateCartItemQuantity,
  upsertCartItem,
} from '../models/cart.model.js';

export const getCart = async (req, res, next) => {
  try {
    const cart = await getCartDetails(req.user.id);
    return res.status(200).json({ success: true, ...cart });
  } catch (error) {
    return next(error);
  }
};

export const addCartItem = async (req, res, next) => {
  try {
    const { productId, variantId = null, quantity } = req.body;
    const stockInfo = await getProductStockAndPrice(productId, variantId);

    if (!stockInfo) {
      return res.status(404).json({
        success: false,
        message: 'Product or variant not found',
      });
    }

    if (stockInfo.availableStock <= 0) {
      return res.status(400).json({
        success: false,
        message: 'This product is currently out of stock',
      });
    }

    const cartId = await getOrCreateCartId(req.user.id);
    await upsertCartItem({
      cartId,
      productId,
      variantId,
      quantity,
      availableStock: stockInfo.availableStock,
    });

    const cart = await getCartDetails(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Added to cart',
      ...cart,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateCartItem = async (req, res, next) => {
  try {
    const itemId = Number(req.params.itemId);
    const { quantity } = req.body;

    const cartId = await getOrCreateCartId(req.user.id);
    const item = await findCartItemById(itemId, cartId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found',
      });
    }

    const stockInfo = await getProductStockAndPrice(item.product_id, item.variant_id);
    if (!stockInfo || stockInfo.availableStock <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Product is out of stock',
      });
    }

    if (quantity > stockInfo.availableStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${stockInfo.availableStock} unit(s) available in stock`,
      });
    }

    await updateCartItemQuantity(itemId, quantity);
    const cart = await getCartDetails(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Cart updated',
      ...cart,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteCartItem = async (req, res, next) => {
  try {
    const itemId = Number(req.params.itemId);
    const cartId = await getOrCreateCartId(req.user.id);
    const removed = await removeCartItem(itemId, cartId);

    if (!removed) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found',
      });
    }

    const cart = await getCartDetails(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Item removed from cart',
      ...cart,
    });
  } catch (error) {
    return next(error);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    const cartId = await getOrCreateCartId(req.user.id);
    await clearUserCart(cartId);
    const cart = await getCartDetails(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Cart cleared',
      ...cart,
    });
  } catch (error) {
    return next(error);
  }
};

export const mergeGuestCart = async (req, res, next) => {
  try {
    const cartId = await getOrCreateCartId(req.user.id);
    const guestItems = req.body.items || [];

    for (const guestItem of guestItems) {
      const stockInfo = await getProductStockAndPrice(
        guestItem.productId,
        guestItem.variantId ?? null
      );
      if (!stockInfo || stockInfo.availableStock <= 0) continue;

      const clampedQty = Math.min(guestItem.quantity, stockInfo.availableStock);
      try {
        await upsertCartItem({
          cartId,
          productId: guestItem.productId,
          variantId: guestItem.variantId ?? null,
          quantity: clampedQty,
          availableStock: stockInfo.availableStock,
        });
      } catch {
        // Skip items that exceed stock when already in DB cart
      }
    }

    const cart = await getCartDetails(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Guest cart merged',
      ...cart,
    });
  } catch (error) {
    return next(error);
  }
};
