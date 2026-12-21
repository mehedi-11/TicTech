import { getActiveBanners } from '../models/banner.model.js';
import { getHomeProductsData } from '../models/product.model.js';

export const getHomePageData = async (req, res, next) => {
  try {
    const [banners, productSections] = await Promise.all([
      getActiveBanners(),
      getHomeProductsData(),
    ]);

    return res.status(200).json({
      success: true,
      banners,
      ...productSections,
    });
  } catch (error) {
    return next(error);
  }
};
