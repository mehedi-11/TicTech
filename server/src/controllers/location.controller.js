import { getAllBdLocations, getDeliveryFeeSettings } from '../models/location.model.js';

export const getLocationsAndDeliveryFees = async (req, res, next) => {
  try {
    const [locations, deliveryFees] = await Promise.all([
      getAllBdLocations(),
      getDeliveryFeeSettings(),
    ]);

    return res.status(200).json({
      success: true,
      locations,
      deliveryFees,
    });
  } catch (error) {
    return next(error);
  }
};
