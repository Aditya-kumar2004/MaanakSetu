const { z } = require("zod");

const grievanceSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  mobile: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => val === "" || /^[6-9]\d{9}$/.test(val),
      "Enter a valid 10-digit mobile number",
    ),
  certificateId: z
    .string()
    .trim()
    .max(64, "Certificate / Instrument ID cannot exceed 64 characters")
    .optional()
    .default(""),
  category: z.string().trim().min(1, "Please select a grievance category").max(200),
  message: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters describing the grievance")
    .max(1500, "Complaint details cannot exceed 1500 characters"),
  emailVerificationToken: z.string().trim().optional().default(""),
});

module.exports = { grievanceSchema };
