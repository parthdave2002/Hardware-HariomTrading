import { z } from "zod";

export const LEAD_TOPICS = [
  "Product information",
  "Orders and delivery",
  "Returns and warranty",
  "Trade and bulk orders",
  "Other",
] as const;

export const leadSchema = z.object({
  name: z.string().trim().max(100, "Name must be 100 characters or fewer").optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email address").max(254, "Email is too long").transform((value) => value.toLowerCase()),
  topic: z.enum(LEAD_TOPICS).optional().or(z.literal("")),
  message: z.string().trim().min(1, "Please enter a message").max(2000, "Message must be 2,000 characters or fewer"),
});

export type LeadInput = z.infer<typeof leadSchema>;
