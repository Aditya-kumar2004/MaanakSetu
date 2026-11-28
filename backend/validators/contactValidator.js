const { z } = require("zod");

const contactSchema = z.object({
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
  subject: z.string().trim().min(1, "Please select a subject").max(200),
  message: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters")
    .max(500, "Message cannot exceed 500 characters"),
});

module.exports = { contactSchema };
