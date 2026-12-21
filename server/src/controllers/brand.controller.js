import { getAllBrandsWithCounts } from '../models/brand.model.js';

export const getBrands = async (req, res, next) => {
  try {
    const brands = await getAllBrandsWithCounts();
    return res.status(200).json({
      success: true,
      brands,
    });
  } catch (error) {
    return next(error);
  }
};
