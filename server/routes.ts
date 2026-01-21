import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertHealthLogSchema, insertUserSettingsSchema } from "@shared/schema";
import { fetchEnvironmentalData } from "./environmental";
import { subDays, format, startOfDay, endOfDay } from "date-fns";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Set up authentication
  await setupAuth(app);
  registerAuthRoutes(app);

  // Dashboard stats
  app.get("/api/dashboard/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sevenDaysAgo = subDays(new Date(), 7);
      
      const logs = await storage.getHealthLogs(userId, sevenDaysAgo, new Date());
      const recentLogs = logs.slice(0, 5);
      
      const symptomCount = logs.filter(l => l.logType === "symptom").length;
      const medicationCount = logs.filter(l => l.logType === "medication").length;
      const lifestyleCount = logs.filter(l => l.logType === "lifestyle").length;
      
      const latestEnvironmental = await storage.getLatestEnvironmentalData(userId);
      
      res.json({
        totalLogs: logs.length,
        symptomCount,
        medicationCount,
        lifestyleCount,
        recentLogs,
        latestEnvironmental,
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Health logs
  app.get("/api/health-logs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const from = req.query.from ? new Date(req.query.from) : undefined;
      const to = req.query.to ? new Date(req.query.to) : undefined;
      
      const logs = await storage.getHealthLogs(userId, from, to);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching health logs:", error);
      res.status(500).json({ message: "Failed to fetch health logs" });
    }
  });

  app.get("/api/health-logs/recent", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const logs = await storage.getRecentHealthLogs(userId);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching recent health logs:", error);
      res.status(500).json({ message: "Failed to fetch recent health logs" });
    }
  });

  app.post("/api/health-logs", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertHealthLogSchema.parse({
        ...req.body,
        userId,
      });
      
      const log = await storage.createHealthLog(validatedData);
      res.status(201).json(log);
    } catch (error) {
      console.error("Error creating health log:", error);
      res.status(400).json({ message: "Invalid health log data" });
    }
  });

  app.delete("/api/health-logs/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteHealthLog(req.params.id, userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting health log:", error);
      res.status(500).json({ message: "Failed to delete health log" });
    }
  });

  // User settings
  app.get("/api/settings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let settings = await storage.getUserSettings(userId);
      
      if (!settings) {
        settings = await storage.upsertUserSettings({
          userId,
          city: "New York",
          timezone: "America/New_York",
        });
      }
      
      res.json(settings);
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.put("/api/settings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { city, timezone } = req.body;
      
      const settings = await storage.upsertUserSettings({
        userId,
        city,
        timezone,
      });
      
      // Fetch new environmental data for the updated city
      if (city) {
        const envData = await fetchEnvironmentalData(city);
        if (envData) {
          await storage.createEnvironmentalData({
            userId,
            city,
            recordedDate: format(new Date(), "yyyy-MM-dd"),
            temperature: envData.temperature,
            humidity: envData.humidity,
            pressure: envData.pressure,
            weatherDescription: envData.weatherDescription,
            airQualityIndex: envData.airQualityIndex,
            pm25: envData.pm25,
            pm10: envData.pm10,
          });
        }
      }
      
      res.json(settings);
    } catch (error) {
      console.error("Error updating settings:", error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  // Environmental data
  app.post("/api/environmental/refresh", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const settings = await storage.getUserSettings(userId);
      
      if (!settings?.city) {
        return res.status(400).json({ message: "No city configured" });
      }
      
      const envData = await fetchEnvironmentalData(settings.city);
      
      if (!envData) {
        return res.status(400).json({ message: "Could not fetch environmental data" });
      }
      
      const data = await storage.createEnvironmentalData({
        userId,
        city: settings.city,
        recordedDate: format(new Date(), "yyyy-MM-dd"),
        temperature: envData.temperature,
        humidity: envData.humidity,
        pressure: envData.pressure,
        weatherDescription: envData.weatherDescription,
        airQualityIndex: envData.airQualityIndex,
        pm25: envData.pm25,
        pm10: envData.pm10,
      });
      
      res.json(data);
    } catch (error) {
      console.error("Error refreshing environmental data:", error);
      res.status(500).json({ message: "Failed to refresh environmental data" });
    }
  });

  // Analytics
  app.get("/api/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const days = parseInt(req.query.days || "7");
      const from = subDays(new Date(), days);
      
      const logs = await storage.getHealthLogs(userId, from, new Date());
      const envData = await storage.getEnvironmentalData(userId, from, new Date());
      
      // Calculate symptom trends
      const symptomsByDate = new Map<string, { total: number; count: number }>();
      logs
        .filter(l => l.logType === "symptom" && l.value)
        .forEach(log => {
          const date = format(new Date(log.loggedAt), "yyyy-MM-dd");
          const existing = symptomsByDate.get(date) || { total: 0, count: 0 };
          symptomsByDate.set(date, {
            total: existing.total + (log.value || 0),
            count: existing.count + 1,
          });
        });
      
      const symptomTrends = Array.from(symptomsByDate.entries())
        .map(([date, data]) => ({
          date,
          avgSeverity: data.total / data.count,
          count: data.count,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
      
      // Calculate lifestyle trends
      const lifestyleByDate = new Map<string, { sleepTotal: number; sleepCount: number; stressTotal: number; stressCount: number }>();
      logs
        .filter(l => l.logType === "lifestyle" && l.value)
        .forEach(log => {
          const date = format(new Date(log.loggedAt), "yyyy-MM-dd");
          const existing = lifestyleByDate.get(date) || { sleepTotal: 0, sleepCount: 0, stressTotal: 0, stressCount: 0 };
          
          if (log.category === "sleep") {
            existing.sleepTotal += log.value || 0;
            existing.sleepCount += 1;
          } else if (log.category === "stress") {
            existing.stressTotal += log.value || 0;
            existing.stressCount += 1;
          }
          
          lifestyleByDate.set(date, existing);
        });
      
      const lifestyleTrends = Array.from(lifestyleByDate.entries())
        .map(([date, data]) => ({
          date,
          avgSleep: data.sleepCount > 0 ? data.sleepTotal / data.sleepCount : 0,
          avgStress: data.stressCount > 0 ? data.stressTotal / data.stressCount : 0,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
      
      // Environmental trends
      const environmentalTrends = envData.map(env => ({
        date: env.recordedDate,
        temperature: env.temperature || 0,
        humidity: env.humidity || 0,
        airQuality: env.airQualityIndex || 0,
      })).sort((a, b) => a.date.localeCompare(b.date));
      
      // Symptom by category
      const categoryStats = new Map<string, { total: number; count: number }>();
      logs
        .filter(l => l.logType === "symptom")
        .forEach(log => {
          const existing = categoryStats.get(log.category) || { total: 0, count: 0 };
          categoryStats.set(log.category, {
            total: existing.total + (log.value || 0),
            count: existing.count + 1,
          });
        });
      
      const symptomByCategory = Array.from(categoryStats.entries())
        .map(([category, data]) => ({
          category,
          count: data.count,
          avgSeverity: data.count > 0 ? data.total / data.count : 0,
        }))
        .sort((a, b) => b.count - a.count);
      
      // Calculate correlations (simplified)
      const correlations: Array<{
        factor1: string;
        factor2: string;
        correlation: number;
        interpretation: string;
      }> = [];
      
      if (symptomTrends.length >= 5 && environmentalTrends.length >= 5) {
        // Simple correlation between symptoms and air quality
        const matchingDates = symptomTrends.filter(s => 
          environmentalTrends.some(e => e.date === s.date)
        );
        
        if (matchingDates.length >= 3) {
          const symptomValues = matchingDates.map(s => s.avgSeverity);
          const aqiValues = matchingDates.map(s => {
            const env = environmentalTrends.find(e => e.date === s.date);
            return env?.airQuality || 0;
          });
          
          const correlation = calculateCorrelation(symptomValues, aqiValues);
          
          if (!isNaN(correlation)) {
            correlations.push({
              factor1: "Symptom Severity",
              factor2: "Air Quality Index",
              correlation,
              interpretation: correlation > 0.3 
                ? "Higher AQI tends to coincide with worse symptoms"
                : correlation < -0.3
                ? "Higher AQI tends to coincide with better symptoms"
                : "No strong relationship detected",
            });
          }
        }
      }
      
      if (lifestyleTrends.length >= 5 && symptomTrends.length >= 5) {
        const matchingDates = symptomTrends.filter(s => 
          lifestyleTrends.some(l => l.date === s.date)
        );
        
        if (matchingDates.length >= 3) {
          const symptomValues = matchingDates.map(s => s.avgSeverity);
          const sleepValues = matchingDates.map(s => {
            const lifestyle = lifestyleTrends.find(l => l.date === s.date);
            return lifestyle?.avgSleep || 0;
          });
          
          const correlation = calculateCorrelation(symptomValues, sleepValues);
          
          if (!isNaN(correlation) && sleepValues.some(v => v > 0)) {
            correlations.push({
              factor1: "Symptom Severity",
              factor2: "Sleep Quality",
              correlation,
              interpretation: correlation > 0.3 
                ? "Better sleep tends to coincide with worse symptoms"
                : correlation < -0.3
                ? "Better sleep tends to coincide with fewer symptoms"
                : "No strong relationship detected",
            });
          }
        }
      }
      
      res.json({
        symptomTrends,
        lifestyleTrends,
        environmentalTrends,
        correlations,
        symptomByCategory,
      });
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // CSV Export
  app.get("/api/export", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const from = req.query.from ? new Date(req.query.from as string) : subDays(new Date(), 30);
      const to = req.query.to ? new Date(req.query.to as string) : new Date();
      const includeSymptoms = req.query.symptoms !== "false";
      const includeMedications = req.query.medications !== "false";
      const includeLifestyle = req.query.lifestyle !== "false";
      const includeEnvironmental = req.query.environmental !== "false";
      
      const logs = await storage.getHealthLogs(userId, from, to);
      const envData = await storage.getEnvironmentalData(userId, from, to);
      
      // Build CSV
      const rows: string[] = [];
      
      // Header
      rows.push("Date,Time,Type,Category,Name,Value,Unit,Notes");
      
      // Health logs
      logs.forEach(log => {
        if (
          (log.logType === "symptom" && includeSymptoms) ||
          (log.logType === "medication" && includeMedications) ||
          (log.logType === "lifestyle" && includeLifestyle)
        ) {
          const date = format(new Date(log.loggedAt), "yyyy-MM-dd");
          const time = format(new Date(log.loggedAt), "HH:mm:ss");
          const notes = log.notes ? `"${log.notes.replace(/"/g, '""')}"` : "";
          rows.push(`${date},${time},${log.logType},${log.category},${log.name},${log.value || ""},${log.unit || ""},${notes}`);
        }
      });
      
      // Environmental data
      if (includeEnvironmental) {
        rows.push("");
        rows.push("Environmental Data");
        rows.push("Date,City,Temperature (C),Humidity (%),Pressure (hPa),Weather,AQI,PM2.5,PM10");
        
        envData.forEach(env => {
          rows.push(`${env.recordedDate},${env.city},${env.temperature || ""},${env.humidity || ""},${env.pressure || ""},${env.weatherDescription || ""},${env.airQualityIndex || ""},${env.pm25 || ""},${env.pm10 || ""}`);
        });
      }
      
      const csv = rows.join("\n");
      
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="health-data-${format(new Date(), "yyyy-MM-dd")}.csv"`);
      res.send(csv);
    } catch (error) {
      console.error("Error exporting data:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  return httpServer;
}

// Helper function to calculate Pearson correlation
function calculateCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0 || n !== y.length) return NaN;
  
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((total, xi, i) => total + xi * y[i], 0);
  const sumX2 = x.reduce((total, xi) => total + xi * xi, 0);
  const sumY2 = y.reduce((total, yi) => total + yi * yi, 0);
  
  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  
  if (denominator === 0) return 0;
  return numerator / denominator;
}
