import {
  getProductBySlug,
  getProductsForComparison,
  listProducts,
} from '../models/product.model.js';
import { getProductReviewsSummary } from '../models/review.model.js';

export const getProducts = async (req, res, next) => {
  try {
    const result = await listProducts(req.query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getProductDetails = async (req, res, next) => {
  try {
    const data = await getProductBySlug(req.params.slug);
    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const reviewsSummary = await getProductReviewsSummary(data.product.id);

    return res.status(200).json({
      success: true,
      ...data,
      reviewsSummary,
    });
  } catch (error) {
    return next(error);
  }
};

export const compareProducts = async (req, res, next) => {
  try {
    const rawIds = String(req.query.ids || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const products = await getProductsForComparison(rawIds);
    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    return next(error);
  }
};
