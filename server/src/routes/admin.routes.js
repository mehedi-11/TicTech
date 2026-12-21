import { Router } from 'express';
import {
  adminAnswerQuestion,
  adminCreateBanner,
  adminCreateBrand,
  adminCreateCategory,
  adminCreateCoupon,
  adminCreatePaymentMethod,
  adminCreateProduct,
  adminDeleteBanner,
  adminDeleteBrand,
  adminDeleteCategory,
  adminDeleteCoupon,
  adminDeletePaymentMethod,
  adminDeleteProduct,
  adminDeleteQuestion,
  adminDeleteReview,
  adminDispatchCourier,
  adminExportProductsCsv,
  adminGetOrderDetail,
  adminGetOrders,
  adminGetProduct,
  adminGetProducts,
  adminGetSettings,
  adminImportProductsCsv,
  adminListBanners,
  adminListBrands,
  adminListCategories,
  adminListCoupons,
  adminListCustomers,
  adminListPaymentMethods,
  adminListQuestions,
  adminListReviews,
  adminPrintInvoice,
  adminToggleCustomerStatus,
  adminUpdateBanner,
  adminUpdateBrand,
  adminUpdateCategory,
  adminUpdateCoupon,
  adminUpdateOrderStatus,
  adminUpdatePaymentMethod,
  adminUpdateProduct,
  adminUpdateSettings,
  adminUpdateStock,
  getDashboard,
  uploadProductImages,
} from '../controllers/admin.controller.js';
import { adminOnly, authRequired } from '../middleware/auth.middleware.js';
import { uploadImages } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  adminAnswerQuestionSchema,
  adminBannerSchema,
  adminBrandSchema,
  adminCategorySchema,
  adminCouponSchema,
  adminCourierDispatchSchema,
  adminCsvImportSchema,
  adminCustomerStatusSchema,
  adminOrderStatusSchema,
  adminPaymentMethodSchema,
  adminProductSchema,
  adminSettingsSchema,
  adminStockSchema,
} from '../validators/admin.validator.js';

const router = Router();

router.use(authRequired, adminOnly);

// Dashboard
router.get('/dashboard', getDashboard);

// Upload
router.post('/upload', uploadImages.array('images', 8), uploadProductImages);

// Products
router.get('/products', adminGetProducts);
router.get('/products/export/csv', adminExportProductsCsv);
router.post('/products/import/csv', validate(adminCsvImportSchema), adminImportProductsCsv);
router.get('/products/:id', adminGetProduct);
router.post('/products', validate(adminProductSchema), adminCreateProduct);
router.put('/products/:id', validate(adminProductSchema), adminUpdateProduct);
router.patch('/products/:id/stock', validate(adminStockSchema), adminUpdateStock);
router.delete('/products/:id', adminDeleteProduct);

// Categories
router.get('/categories', adminListCategories);
router.post('/categories', validate(adminCategorySchema), adminCreateCategory);
router.put('/categories/:id', validate(adminCategorySchema), adminUpdateCategory);
router.delete('/categories/:id', adminDeleteCategory);

// Brands
router.get('/brands', adminListBrands);
router.post('/brands', validate(adminBrandSchema), adminCreateBrand);
router.put('/brands/:id', validate(adminBrandSchema), adminUpdateBrand);
router.delete('/brands/:id', adminDeleteBrand);

// Banners
router.get('/banners', adminListBanners);
router.post('/banners', validate(adminBannerSchema), adminCreateBanner);
router.put('/banners/:id', validate(adminBannerSchema), adminUpdateBanner);
router.delete('/banners/:id', adminDeleteBanner);

// Coupons
router.get('/coupons', adminListCoupons);
router.post('/coupons', validate(adminCouponSchema), adminCreateCoupon);
router.put('/coupons/:id', validate(adminCouponSchema), adminUpdateCoupon);
router.delete('/coupons/:id', adminDeleteCoupon);

// Orders
router.get('/orders', adminGetOrders);
router.get('/orders/:orderNumber', adminGetOrderDetail);
router.patch('/orders/:orderNumber/status', validate(adminOrderStatusSchema), adminUpdateOrderStatus);
router.post('/orders/:orderNumber/courier', validate(adminCourierDispatchSchema), adminDispatchCourier);
router.get('/orders/:orderNumber/invoice', adminPrintInvoice);

// Customers
router.get('/customers', adminListCustomers);
router.patch('/customers/:id/status', validate(adminCustomerStatusSchema), adminToggleCustomerStatus);

// Reviews & Q&A
router.get('/reviews', adminListReviews);
router.delete('/reviews/:id', adminDeleteReview);
router.get('/questions', adminListQuestions);
router.patch('/questions/:id/answer', validate(adminAnswerQuestionSchema), adminAnswerQuestion);
router.delete('/questions/:id', adminDeleteQuestion);

// Settings
router.get('/settings', adminGetSettings);
router.put('/settings', validate(adminSettingsSchema), adminUpdateSettings);

// Manual Payment Methods
router.get('/payment-methods', adminListPaymentMethods);
router.post('/payment-methods', validate(adminPaymentMethodSchema), adminCreatePaymentMethod);
router.put('/payment-methods/:id', validate(adminPaymentMethodSchema), adminUpdatePaymentMethod);
router.delete('/payment-methods/:id', adminDeletePaymentMethod);

export default router;
