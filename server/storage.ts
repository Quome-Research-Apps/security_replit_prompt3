import { 
  healthLogs, 
  environmentalData, 
  userSettings,
  type HealthLog, 
  type InsertHealthLog,
  type EnvironmentalData,
  type InsertEnvironmentalData,
  type UserSettings,
  type InsertUserSettings,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Health Logs
  getHealthLogs(userId: string, from?: Date, to?: Date): Promise<HealthLog[]>;
  getRecentHealthLogs(userId: string, limit?: number): Promise<HealthLog[]>;
  createHealthLog(log: InsertHealthLog): Promise<HealthLog>;
  deleteHealthLog(id: string, userId: string): Promise<void>;
  
  // Environmental Data
  getEnvironmentalData(userId: string, from?: Date, to?: Date): Promise<EnvironmentalData[]>;
  getLatestEnvironmentalData(userId: string): Promise<EnvironmentalData | undefined>;
  createEnvironmentalData(data: InsertEnvironmentalData): Promise<EnvironmentalData>;
  
  // User Settings
  getUserSettings(userId: string): Promise<UserSettings | undefined>;
  upsertUserSettings(settings: InsertUserSettings): Promise<UserSettings>;
}

export class DatabaseStorage implements IStorage {
  // Health Logs
  async getHealthLogs(userId: string, from?: Date, to?: Date): Promise<HealthLog[]> {
    const conditions = [eq(healthLogs.userId, userId)];
    if (from) conditions.push(gte(healthLogs.loggedAt, from));
    if (to) conditions.push(lte(healthLogs.loggedAt, to));
    
    return await db
      .select()
      .from(healthLogs)
      .where(and(...conditions))
      .orderBy(desc(healthLogs.loggedAt));
  }

  async getRecentHealthLogs(userId: string, limit: number = 10): Promise<HealthLog[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return await db
      .select()
      .from(healthLogs)
      .where(and(
        eq(healthLogs.userId, userId),
        gte(healthLogs.loggedAt, today)
      ))
      .orderBy(desc(healthLogs.loggedAt))
      .limit(limit);
  }

  async createHealthLog(log: InsertHealthLog): Promise<HealthLog> {
    const [result] = await db
      .insert(healthLogs)
      .values(log)
      .returning();
    return result;
  }

  async deleteHealthLog(id: string, userId: string): Promise<void> {
    await db
      .delete(healthLogs)
      .where(and(eq(healthLogs.id, id), eq(healthLogs.userId, userId)));
  }

  // Environmental Data
  async getEnvironmentalData(userId: string, from?: Date, to?: Date): Promise<EnvironmentalData[]> {
    const conditions = [eq(environmentalData.userId, userId)];
    if (from) conditions.push(gte(environmentalData.fetchedAt, from));
    if (to) conditions.push(lte(environmentalData.fetchedAt, to));
    
    return await db
      .select()
      .from(environmentalData)
      .where(and(...conditions))
      .orderBy(desc(environmentalData.fetchedAt));
  }

  async getLatestEnvironmentalData(userId: string): Promise<EnvironmentalData | undefined> {
    const [result] = await db
      .select()
      .from(environmentalData)
      .where(eq(environmentalData.userId, userId))
      .orderBy(desc(environmentalData.fetchedAt))
      .limit(1);
    return result;
  }

  async createEnvironmentalData(data: InsertEnvironmentalData): Promise<EnvironmentalData> {
    const [result] = await db
      .insert(environmentalData)
      .values(data)
      .returning();
    return result;
  }

  // User Settings
  async getUserSettings(userId: string): Promise<UserSettings | undefined> {
    const [result] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId));
    return result;
  }

  async upsertUserSettings(settings: InsertUserSettings): Promise<UserSettings> {
    const [result] = await db
      .insert(userSettings)
      .values(settings)
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: {
          city: settings.city,
          timezone: settings.timezone,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }
}

export const storage = new DatabaseStorage();
