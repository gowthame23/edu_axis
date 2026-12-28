export {
  getSuperAdminDashboard,
  getAllSchools,
  getSchoolById,
  createSchool,
  updateSchool,
  deleteSchool,
  updateSchoolStatus,
  updateSchoolSubscription,
} from './superAdmin/schoolController.js';
export {
  getPricingPlansSettings,
  publishPricingPlans,
} from './superAdmin/pricingController.js';
export {
  getPlatformStatistics,
  getSubscriptionAnalytics,
  getRevenueTrends,
  getSubscriptionsList,
} from './superAdmin/analyticsController.js';
