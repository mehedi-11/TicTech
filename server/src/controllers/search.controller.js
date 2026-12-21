import { getSearchSuggestions } from '../models/product.model.js';

export const searchSuggestions = async (req, res, next) => {
  try {
    const suggestions = await getSearchSuggestions(req.query.q);
    return res.status(200).json({
      success: true,
      query: req.query.q,
      suggestions,
    });
  } catch (error) {
    return next(error);
  }
};
