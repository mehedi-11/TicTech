import {
  createReview,
  findProductIdBySlug,
  findUserReviewForProduct,
  getProductReviews,
  getProductReviewsSummary,
  hasUserPurchasedProduct,
} from '../models/review.model.js';

export const listProductReviews = async (req, res, next) => {
  try {
    const product = await findProductIdBySlug(req.params.slug);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const [listResult, summary] = await Promise.all([
      getProductReviews(product.id, req.query),
      getProductReviewsSummary(product.id),
    ]);

    return res.status(200).json({
      success: true,
      summary,
      ...listResult,
    });
  } catch (error) {
    return next(error);
  }
};

export const addProductReview = async (req, res, next) => {
  try {
    const product = await findProductIdBySlug(req.params.slug);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const existing = await findUserReviewForProduct(req.user.id, product.id);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already reviewed this product',
      });
    }

    const isVerifiedPurchase = await hasUserPurchasedProduct(req.user.id, product.id);
    const review = await createReview({
      userId: req.user.id,
      productId: product.id,
      rating: req.body.rating,
      comment: req.body.comment,
      isVerifiedPurchase,
    });

    const summary = await getProductReviewsSummary(product.id);

    return res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      review,
      summary,
    });
  } catch (error) {
    return next(error);
  }
};
