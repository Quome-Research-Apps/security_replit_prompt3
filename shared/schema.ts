import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, real, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

// Health Logs - unified table for all types of entries
export const healthLogs = pgTable("health_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  logType: text("log_type").notNull(), // 'symptom' | 'medication' | 'lifestyle'
  category: text("category").notNull(), // e.g., 'pain', 'fatigue', 'diet', 'exercise', 'sleep'
  name: text("name").notNull(), // e.g., 'Headache', 'Ibuprofen', 'Walking'
  value: real("value"), // numeric value (1-10 for severity, mg for dosage, hours for sleep, etc.)
  unit: text("unit"), // 'mg', 'hours', 'minutes', '1-10 scale'
  notes: text("notes"),
  loggedAt: timestamp("logged_at").notNull().defaultNow(),
});

// Relations removed - not needed for this MVP as we query by userId directly

// Environmental Data - stored daily per user location
export const environmentalData = pgTable("environmental_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  city: text("city").notNull(),
  recordedDate: date("recorded_date").notNull(),
  temperature: real("temperature"), // Celsius
  humidity: real("humidity"), // percentage
  pressure: real("pressure"), // hPa
  weatherDescription: text("weather_description"),
  airQualityIndex: integer("air_quality_index"),
  pm25: real("pm25"),
  pm10: real("pm10"),
  fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
});

// User Settings - store user preferences like location
export const userSettings = pgTable("user_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  city: text("city").default("New York"),
  timezone: text("timezone").default("America/New_York"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Insert schemas
export const insertHealthLogSchema = createInsertSchema(healthLogs).omit({
  id: true,
  loggedAt: true,
});

export const insertEnvironmentalDataSchema = createInsertSchema(environmentalData).omit({
  id: true,
  fetchedAt: true,
});

export const insertUserSettingsSchema = createInsertSchema(userSettings).omit({
  id: true,
  updatedAt: true,
});

// Types
export type HealthLog = typeof healthLogs.$inferSelect;
export type InsertHealthLog = z.infer<typeof insertHealthLogSchema>;

export type EnvironmentalData = typeof environmentalData.$inferSelect;
export type InsertEnvironmentalData = z.infer<typeof insertEnvironmentalDataSchema>;

export type UserSettings = typeof userSettings.$inferSelect;
export type InsertUserSettings = z.infer<typeof insertUserSettingsSchema>;

// Log type constants
export const LOG_TYPES = {
  SYMPTOM: 'symptom',
  MEDICATION: 'medication',
  LIFESTYLE: 'lifestyle',
} as const;

export const SYMPTOM_CATEGORIES = [
  'pain',
  'fatigue',
  'mood',
  'digestive',
  'respiratory',
  'neurological',
  'other',
] as const;

export const MEDICATION_CATEGORIES = [
  'prescription',
  'over-the-counter',
  'supplement',
  'other',
] as const;

export const LIFESTYLE_CATEGORIES = [
  'sleep',
  'exercise',
  'diet',
  'hydration',
  'stress',
  'other',
] as const;
