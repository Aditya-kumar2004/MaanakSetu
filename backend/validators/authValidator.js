const { z } = require("zod");

const BUSINESS_TYPES = [
  "Retail shop",
  "Wholesale trader",
  "Fuel station",
  "Jewellery / Bullion",
  "Weighbridge operator",
  "Manufacturer",
  "Repairer",
  "Other",
];

function passwordStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine(
    (p) => passwordStrength(p) >= 3,
    "Add upper and lower case letters, a number or a symbol",
  );

const sendEmailOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  fullName: z.string().trim().max(120).optional(),
});

const verifyEmailOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit OTP sent to your email"),
});

const forgotPasswordSendOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
});

const forgotPasswordResetSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit OTP sent to your email"),
  newPassword: strongPasswordSchema,
});

const registerSchema = z.object({
  fullName: z.string().trim().min(3, "Full name must be at least 3 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  emailVerificationToken: z
    .string({ error: "Please verify your email with OTP before registering" })
    .trim()
    .min(16, "Please verify your email with OTP before registering"),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number starting with 6-9"),
  password: strongPasswordSchema,
  businessName: z.string().trim().min(2, "Enter the business name").max(200),
  businessType: z.enum(BUSINESS_TYPES, { message: "Choose a valid business type" }),
  gst: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.toUpperCase() : null))
    .refine(
      (v) => v === null || /^[0-9A-Z]{10,15}$/.test(v),
      "GST or licence number should be 10-15 letters or digits",
    ),
  address: z.string().trim().min(10, "Enter the full address (at least 10 characters)"),
  state: z.string().trim().min(1, "Choose a state").max(80),
  district: z.string().trim().min(2, "Enter the district").max(80),
  pin: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, "PIN code must be 6 digits"),
});

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Enter your email or mobile number")
    .refine(
      (val) => /^\S+@\S+\.\S+$/.test(val) || /^[6-9]\d{9}$/.test(val),
      "Enter a valid email or 10-digit mobile number",
    ),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

module.exports = {
  registerSchema,
  loginSchema,
  sendEmailOtpSchema,
  verifyEmailOtpSchema,
  forgotPasswordSendOtpSchema,
  forgotPasswordResetSchema,
};
