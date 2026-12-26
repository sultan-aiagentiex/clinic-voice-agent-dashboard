import { z } from "zod";

/**
 * Validation schema for clinic profile settings
 */
export const profileSchema = z.object({
  clinicName: z
    .string()
    .min(2, "Clinic name must be at least 2 characters")
    .max(100, "Clinic name must be at most 100 characters"),
  phoneNumber: z
    .string()
    .regex(/^\+?[\d\s\-()]+$/, "Invalid phone number format"),
  address: z
    .string()
    .min(5, "Address must be at least 5 characters")
    .max(200, "Address must be at most 200 characters"),
  openingHours: z
    .string()
    .min(3, "Opening hours required"),
});

/**
 * Validation schema for AI settings
 */
export const aiSettingsSchema = z.object({
  callGreeting: z
    .string()
    .max(140, "Call greeting must be at most 140 characters"),
  escalationThreshold: z
    .string()
    .refine((val) => ["1", "2", "3"].includes(val), {
      message: "Escalation threshold must be 1, 2, or 3",
    }),
});

/**
 * Combined settings validation schema
 */
export const settingsSchema = profileSchema.merge(aiSettingsSchema).extend({
  autoConfirm: z.boolean(),
  callRecording: z.boolean(),
});

export type ProfileFormData = z.infer<typeof profileSchema>;
export type AISettingsFormData = z.infer<typeof aiSettingsSchema>;
export type SettingsFormData = z.infer<typeof settingsSchema>;
