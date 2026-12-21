import {
  getUserWishlist,
  removeWishlistItem,
  toggleWishlistItem,
} from '../models/wishlist.model.js';

export const listWishlist = async (req, res, next) => {
  try {
    const items = await getUserWishlist(req.user.id);
    return res.status(200).json({ success: true, items });
  } catch (error) {
    return next(error);
  }
};

export const toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;
    const result = await toggleWishlistItem(req.user.id, productId);
    const items = await getUserWishlist(req.user.id);
    return res.status(200).json({
      success: true,
      added: result.added,
      message: result.added ? 'Added to wishlist' : 'Removed from wishlist',
      items,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteWishlistItem = async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    await removeWishlistItem(req.user.id, productId);
    const items = await getUserWishlist(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Removed from wishlist',
      items,
    });
  } catch (error) {
    return next(error);
  }
};
