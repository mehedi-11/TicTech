import { getAllCategoriesWithCounts, buildCategoryTree } from '../models/category.model.js';

export const getCategories = async (req, res, next) => {
  try {
    const rows = await getAllCategoriesWithCounts();
    const tree = buildCategoryTree(rows);
    return res.status(200).json({
      success: true,
      categories: tree,
    });
  } catch (error) {
    return next(error);
  }
};
