import {
  createAddress,
  deleteAddressForUser,
  getUserAddresses,
  setDefaultAddressForUser,
  updateAddressForUser,
} from '../models/address.model.js';

export const listAddresses = async (req, res, next) => {
  try {
    const addresses = await getUserAddresses(req.user.id);
    return res.status(200).json({ success: true, addresses });
  } catch (error) {
    return next(error);
  }
};

export const addAddress = async (req, res, next) => {
  try {
    const address = await createAddress(req.user.id, req.body);
    return res.status(201).json({
      success: true,
      message: 'Address saved',
      address,
    });
  } catch (error) {
    return next(error);
  }
};

export const removeAddress = async (req, res, next) => {
  try {
    const deleted = await deleteAddressForUser(Number(req.params.id), req.user.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Address deleted',
    });
  } catch (error) {
    return next(error);
  }
};

export const editAddress = async (req, res, next) => {
  try {
    const address = await updateAddressForUser(
      Number(req.params.id),
      req.user.id,
      req.body
    );
    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Address updated',
      address,
    });
  } catch (error) {
    return next(error);
  }
};

export const makeDefaultAddress = async (req, res, next) => {
  try {
    const address = await setDefaultAddressForUser(Number(req.params.id), req.user.id);
    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Default address updated',
      address,
    });
  } catch (error) {
    return next(error);
  }
};
