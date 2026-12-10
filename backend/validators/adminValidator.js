const { z } = require("zod");

const STAFF_ROLES = ["OFFICER", "GATC", "CONTROLLER", "ADMIN"];
const USER_ACCOUNT_STATUSES = ["ACTIVE", "SUSPENDED"];
const TEST_CENTRE_STATUSES = ["ACTIVE", "INACTIVE"];
const GRIEVANCE_STATUSES = ["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"];
const NOTICE_CATEGORIES = [
  "Circulars & Orders",
  "Verification Drives",
  "GATC Empanelment",
  "Public Advisories",
];
const ADMIN_BUSINESS_INITIAL_STATUSES = ["ACTIVE", "PENDING"];

const createStaffUserSchema = z.object({
  fullName: z.string().trim().min(3, "Full name must be at least 3 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  role: z.enum(STAFF_ROLES, { message: "Choose a valid staff role" }),
  employeeId: z
    .string()
    .trim()
    .min(3, "Employee ID must be at least 3 characters")
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, "Employee ID may contain only letters, digits, '-' or '_'"),
  designation: z.string().trim().min(2, "Enter a designation").max(120),
  department: z.string().trim().min(2, "Enter a department").max(120),
  state: z.string().trim().min(2, "Enter a state").max(80),
  district: z.string().trim().min(2, "Enter a district").max(80),
  testCentreId: z
    .union([z.number().int().positive(), z.string().trim(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || v === "") return null;
      const n = Number(v);
      return Number.isInteger(n) && n > 0 ? n : NaN;
    })
    .refine((v) => v === null || !Number.isNaN(v), "Choose a valid test centre"),
});

const updateUserStatusSchema = z.object({
  status: z.enum(USER_ACCOUNT_STATUSES, { message: "Status must be ACTIVE or SUSPENDED" }),
  reason: z.string().trim().min(3, "Please provide a reason (at least 3 characters)").max(500),
});

const testCentreSchema = z.object({
  name: z.string().trim().min(3, "Centre name must be at least 3 characters").max(200),
  licenceNumber: z
    .string()
    .trim()
    .min(3, "Licence number must be at least 3 characters")
    .max(64),
  state: z.string().trim().min(2, "Enter a state").max(80),
  district: z.string().trim().min(2, "Enter a district").max(80),
  address: z.string().trim().min(5, "Enter the full centre address").max(500),
  contactEmail: z.string().trim().email("Enter a valid contact email").max(255),
  contactMobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  status: z.enum(TEST_CENTRE_STATUSES).optional().default("ACTIVE"),
});

const updateTestCentreSchema = testCentreSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  "Provide at least one field to update",
);

const updateGrievanceStatusSchema = z.object({
  status: z.enum(GRIEVANCE_STATUSES, { message: "Choose a valid grievance status" }),
  remarks: z.string().trim().min(3, "Please add remarks (at least 3 characters)").max(1000),
});

const noticeSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(250),
  body: z.string().trim().min(10, "Notice content must be at least 10 characters").max(5000),
  category: z.enum(NOTICE_CATEGORIES, { message: "Choose a valid notice category" }),
  isPublished: z.boolean().optional().default(false),
});

const updateNoticeSchema = noticeSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  "Provide at least one field to update",
);

const replyContactMessageSchema = z.object({
  subject: z
    .string()
    .trim()
    .max(200, "Reply subject must be 200 characters or less")
    .optional()
    .default(""),
  message: z
    .string()
    .trim()
    .min(5, "Reply message must be at least 5 characters")
    .max(3000, "Reply message must be 3000 characters or less"),
});

const createBusinessAdminSchema = z.object({
  fullName: z.string().trim().min(3, "Owner full name must be at least 3 characters").max(120),
  email: z.string().trim().email("Enter a valid owner email address").max(255),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  businessName: z.string().trim().min(2, "Business name must be at least 2 characters").max(180),
  businessType: z.string().trim().min(2, "Select or enter a business type").max(80),
  registrationNumber: z.string().trim().max(64).optional().default(""),
  address: z.string().trim().min(5, "Enter complete business address").max(500),
  state: z.string().trim().min(2, "Enter a state").max(80),
  district: z.string().trim().min(2, "Enter a district").max(80),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  accountStatus: z.enum(ADMIN_BUSINESS_INITIAL_STATUSES).optional().default("ACTIVE"),
});

module.exports = {
  STAFF_ROLES,
  USER_ACCOUNT_STATUSES,
  ADMIN_BUSINESS_INITIAL_STATUSES,
  TEST_CENTRE_STATUSES,
  GRIEVANCE_STATUSES,
  NOTICE_CATEGORIES,
  createStaffUserSchema,
  createBusinessAdminSchema,
  updateUserStatusSchema,
  testCentreSchema,
  updateTestCentreSchema,
  updateGrievanceStatusSchema,
  noticeSchema,
  updateNoticeSchema,
  replyContactMessageSchema,
};
