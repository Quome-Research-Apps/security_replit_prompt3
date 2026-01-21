import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";
import { format, subDays } from "date-fns";
import { 
  TrendingUp, 
  Activity, 
  Cloud, 
  ArrowUpRight, 
  ArrowDownRight,
  Minus,
  Info,
} from "lucide-react";
import type { HealthLog, EnvironmentalData } from "@shared/schema";

interface AnalyticsData {
  symptomTrends: Array<{
    date: string;
    avgSeverity: number;
    count: number;
  }>;
  lifestyleTrends: Array<{
    date: string;
    avgSleep: number;
    avgStress: number;
  }>;
  environmentalTrends: Array<{
    date: string;
    temperature: number;
    humidity: number;
    airQuality: number;
  }>;
  correlations: Array<{
    factor1: string;
    factor2: string;
    correlation: number;
    interpretation: string;
  }>;
  symptomByCategory: Array<{
    category: string;
    count: number;
    avgSeverity: number;
  }>;
}

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState("7");
  const [selectedSymptom, setSelectedSymptom] = useState<string>("all");

  const { data: analytics, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics", timeRange],
    queryFn: async () => {
      const response = await fetch(`/api/analytics?days=${timeRange}`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`${response.status}: ${response.statusText}`);
      }
      return response.json();
    },
  });

  const getCorrelationColor = (value: number) => {
    if (value >= 0.5) return "text-green-600 dark:text-green-400";
    if (value >= 0.3) return "text-yellow-600 dark:text-yellow-400";
    if (value <= -0.3) return "text-red-600 dark:text-red-400";
    return "text-muted-foreground";
  };

  const getCorrelationIcon = (value: number) => {
    if (value >= 0.3) return <ArrowUpRight className="h-4 w-4" />;
    if (value <= -0.3) return <ArrowDownRight className="h-4 w-4" />;
    return <Minus className="h-4 w-4" />;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-background p-3 shadow-md">
          <p className="text-sm font-medium mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-32 mb-2" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground">
            Visualize trends and discover correlations in your health data
          </p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-[160px]" data-testid="select-time-range">
            <SelectValue placeholder="Time range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Past 7 days</SelectItem>
            <SelectItem value="14">Past 14 days</SelectItem>
            <SelectItem value="30">Past 30 days</SelectItem>
            <SelectItem value="90">Past 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="trends">
        <TabsList>
          <TabsTrigger value="trends" data-testid="tab-trends">
            <TrendingUp className="mr-2 h-4 w-4" />
            Trends
          </TabsTrigger>
          <TabsTrigger value="correlations" data-testid="tab-correlations">
            <Activity className="mr-2 h-4 w-4" />
            Correlations
          </TabsTrigger>
          <TabsTrigger value="environmental" data-testid="tab-environmental">
            <Cloud className="mr-2 h-4 w-4" />
            Environmental
          </TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Symptom Severity Trend */}
            <Card data-testid="card-symptom-trends">
              <CardHeader>
                <CardTitle className="text-lg">Symptom Severity</CardTitle>
                <CardDescription>
                  Average symptom severity over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                {analytics?.symptomTrends && analytics.symptomTrends.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={analytics.symptomTrends}>
                      <defs>
                        <linearGradient id="severityGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), "MMM d")}
                        className="text-xs"
                      />
                      <YAxis domain={[0, 10]} className="text-xs" />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="avgSeverity"
                        name="Avg Severity"
                        stroke="hsl(var(--destructive))"
                        fill="url(#severityGradient)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    <p>No symptom data available for this period</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Symptom Count by Category */}
            <Card data-testid="card-symptom-categories">
              <CardHeader>
                <CardTitle className="text-lg">Symptoms by Category</CardTitle>
                <CardDescription>
                  Distribution and severity of logged symptoms
                </CardDescription>
              </CardHeader>
              <CardContent>
                {analytics?.symptomByCategory && analytics.symptomByCategory.length > 0 ? (
                  <div className="space-y-4">
                    {analytics.symptomByCategory.map((cat) => (
                      <div key={cat.category} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium capitalize">{cat.category}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">
                              {cat.count} entries
                            </Badge>
                            <Badge 
                              variant="outline" 
                              className={
                                cat.avgSeverity >= 7 
                                  ? "border-destructive/50 text-destructive"
                                  : cat.avgSeverity >= 4
                                  ? "border-yellow-500/50 text-yellow-600 dark:text-yellow-400"
                                  : "border-green-500/50 text-green-600 dark:text-green-400"
                              }
                            >
                              Avg: {cat.avgSeverity.toFixed(1)}
                            </Badge>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div 
                            className="h-full rounded-full bg-destructive/70 transition-all"
                            style={{ width: `${(cat.avgSeverity / 10) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    <p>No category data available</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Lifestyle Trends */}
            <Card data-testid="card-lifestyle-trends">
              <CardHeader>
                <CardTitle className="text-lg">Lifestyle Factors</CardTitle>
                <CardDescription>
                  Sleep quality and stress levels over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                {analytics?.lifestyleTrends && analytics.lifestyleTrends.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={analytics.lifestyleTrends}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), "MMM d")}
                        className="text-xs"
                      />
                      <YAxis domain={[0, 10]} className="text-xs" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="avgSleep"
                        name="Sleep Quality"
                        stroke="hsl(var(--chart-2))"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="avgStress"
                        name="Stress Level"
                        stroke="hsl(var(--chart-4))"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    <p>No lifestyle data available for this period</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Environmental Overlay */}
            <Card data-testid="card-environmental-overlay">
              <CardHeader>
                <CardTitle className="text-lg">Symptoms vs Environment</CardTitle>
                <CardDescription>
                  Compare symptoms with environmental factors
                </CardDescription>
              </CardHeader>
              <CardContent>
                {analytics?.symptomTrends && analytics.environmentalTrends && 
                 analytics.symptomTrends.length > 0 && analytics.environmentalTrends.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), "MMM d")}
                        className="text-xs"
                        data={analytics.symptomTrends}
                      />
                      <YAxis yAxisId="left" domain={[0, 10]} className="text-xs" />
                      <YAxis yAxisId="right" orientation="right" domain={[0, 200]} className="text-xs" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        data={analytics.symptomTrends}
                        dataKey="avgSeverity"
                        name="Symptom Severity"
                        stroke="hsl(var(--destructive))"
                        strokeWidth={2}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        data={analytics.environmentalTrends}
                        dataKey="airQuality"
                        name="Air Quality Index"
                        stroke="hsl(var(--chart-3))"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    <p>Not enough data to compare</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="correlations" className="mt-6">
          <Card data-testid="card-correlations">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                Discovered Correlations
                <Badge variant="secondary" className="text-xs">Beta</Badge>
              </CardTitle>
              <CardDescription>
                Potential relationships between your health data and environmental factors
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analytics?.correlations && analytics.correlations.length > 0 ? (
                <div className="space-y-4">
                  {analytics.correlations.map((corr, index) => (
                    <div 
                      key={index}
                      className="flex items-start gap-4 rounded-lg border p-4"
                      data-testid={`correlation-${index}`}
                    >
                      <div className={`mt-1 ${getCorrelationColor(corr.correlation)}`}>
                        {getCorrelationIcon(corr.correlation)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{corr.factor1}</span>
                          <span className="text-muted-foreground">&</span>
                          <span className="font-medium">{corr.factor2}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {corr.interpretation}
                        </p>
                        <Badge 
                          variant="outline"
                          className={getCorrelationColor(corr.correlation)}
                        >
                          Correlation: {corr.correlation.toFixed(2)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Info className="mb-4 h-12 w-12 text-muted-foreground/50" />
                  <p className="text-muted-foreground mb-2">
                    Not enough data to calculate correlations
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Keep logging your symptoms and lifestyle factors for at least 14 days
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mt-6 rounded-lg border bg-muted/30 p-4">
            <div className="flex gap-3">
              <Info className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium mb-1">About Correlations</p>
                <p className="text-sm text-muted-foreground">
                  Correlations show potential relationships between factors, but do not prove cause and effect. 
                  Always discuss patterns with your healthcare provider before making treatment decisions.
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="environmental" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Weather Trends */}
            <Card data-testid="card-weather-trends">
              <CardHeader>
                <CardTitle className="text-lg">Weather Conditions</CardTitle>
                <CardDescription>
                  Temperature and humidity trends
                </CardDescription>
              </CardHeader>
              <CardContent>
                {analytics?.environmentalTrends && analytics.environmentalTrends.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={analytics.environmentalTrends}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), "MMM d")}
                        className="text-xs"
                      />
                      <YAxis yAxisId="temp" className="text-xs" />
                      <YAxis yAxisId="humidity" orientation="right" domain={[0, 100]} className="text-xs" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Line
                        yAxisId="temp"
                        type="monotone"
                        dataKey="temperature"
                        name="Temperature (°C)"
                        stroke="hsl(var(--chart-4))"
                        strokeWidth={2}
                      />
                      <Line
                        yAxisId="humidity"
                        type="monotone"
                        dataKey="humidity"
                        name="Humidity (%)"
                        stroke="hsl(var(--chart-2))"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    <p>No environmental data available</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Air Quality Trends */}
            <Card data-testid="card-air-quality">
              <CardHeader>
                <CardTitle className="text-lg">Air Quality</CardTitle>
                <CardDescription>
                  Air Quality Index over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                {analytics?.environmentalTrends && analytics.environmentalTrends.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={analytics.environmentalTrends}>
                      <defs>
                        <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--chart-3))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--chart-3))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), "MMM d")}
                        className="text-xs"
                      />
                      <YAxis domain={[0, 200]} className="text-xs" />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="airQuality"
                        name="AQI"
                        stroke="hsl(var(--chart-3))"
                        fill="url(#aqiGradient)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-64 items-center justify-center text-muted-foreground">
                    <p>No air quality data available</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* AQI Legend */}
          <Card className="mt-6">
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-4 justify-center">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-green-500" />
                  <span className="text-sm">Good (0-50)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-yellow-500" />
                  <span className="text-sm">Moderate (51-100)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-orange-500" />
                  <span className="text-sm">Unhealthy for Sensitive (101-150)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-red-500" />
                  <span className="text-sm">Unhealthy (151+)</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
