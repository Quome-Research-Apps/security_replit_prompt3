import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { 
  Activity, 
  Pill, 
  Moon, 
  Cloud, 
  PlusCircle,
  TrendingUp,
  Calendar,
  ChevronRight,
} from "lucide-react";
import { format, subDays } from "date-fns";
import type { HealthLog, EnvironmentalData } from "@shared/schema";

interface DashboardStats {
  totalLogs: number;
  symptomCount: number;
  medicationCount: number;
  lifestyleCount: number;
  recentLogs: HealthLog[];
  latestEnvironmental: EnvironmentalData | null;
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const getLogIcon = (logType: string) => {
    switch (logType) {
      case "symptom":
        return <Activity className="h-4 w-4 text-destructive" />;
      case "medication":
        return <Pill className="h-4 w-4 text-primary" />;
      case "lifestyle":
        return <Moon className="h-4 w-4 text-chart-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getLogTypeBadge = (logType: string) => {
    const variants: Record<string, string> = {
      symptom: "bg-destructive/10 text-destructive",
      medication: "bg-primary/10 text-primary",
      lifestyle: "bg-chart-4/10 text-chart-4",
    };
    return variants[logType] || "bg-muted text-muted-foreground";
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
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
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of your health tracking for the past 7 days
          </p>
        </div>
        <Button asChild data-testid="button-new-entry">
          <Link href="/log">
            <PlusCircle className="mr-2 h-4 w-4" />
            New Entry
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card data-testid="card-total-logs">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Logs
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalLogs || 0}</div>
            <p className="text-xs text-muted-foreground">Past 7 days</p>
          </CardContent>
        </Card>

        <Card data-testid="card-symptoms">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Symptoms Logged
            </CardTitle>
            <Activity className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.symptomCount || 0}</div>
            <p className="text-xs text-muted-foreground">Tracking patterns</p>
          </CardContent>
        </Card>

        <Card data-testid="card-medications">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Medications Taken
            </CardTitle>
            <Pill className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.medicationCount || 0}</div>
            <p className="text-xs text-muted-foreground">Adherence tracking</p>
          </CardContent>
        </Card>

        <Card data-testid="card-lifestyle">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lifestyle Entries
            </CardTitle>
            <Moon className="h-4 w-4 text-chart-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.lifestyleCount || 0}</div>
            <p className="text-xs text-muted-foreground">Sleep, diet, exercise</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Logs */}
        <Card data-testid="card-recent-logs">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-lg">Recent Entries</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/log">
                View All
                <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {stats?.recentLogs && stats.recentLogs.length > 0 ? (
              <div className="space-y-3">
                {stats.recentLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center gap-3 rounded-lg border p-3"
                    data-testid={`log-entry-${log.id}`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
                      {getLogIcon(log.logType)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">{log.name}</span>
                        <Badge variant="secondary" className={`shrink-0 text-xs ${getLogTypeBadge(log.logType)}`}>
                          {log.logType}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {log.value && `${log.value}${log.unit ? ` ${log.unit}` : ''}`}
                        {log.value && log.category && ' · '}
                        {log.category}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {format(new Date(log.loggedAt), "MMM d, h:mm a")}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Activity className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">No entries yet</p>
                <Button variant="link" asChild className="mt-2">
                  <Link href="/log">Log your first entry</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Environmental Data */}
        <Card data-testid="card-environmental">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-lg">Today's Environment</CardTitle>
            <Cloud className="h-5 w-5 text-chart-2" />
          </CardHeader>
          <CardContent>
            {stats?.latestEnvironmental ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Location</span>
                  <span className="font-medium">{stats.latestEnvironmental.city}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Weather</span>
                  <span className="font-medium capitalize">
                    {stats.latestEnvironmental.weatherDescription || "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Temperature</span>
                  <span className="font-medium">
                    {stats.latestEnvironmental.temperature 
                      ? `${Math.round(stats.latestEnvironmental.temperature)}°C`
                      : "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Humidity</span>
                  <span className="font-medium">
                    {stats.latestEnvironmental.humidity 
                      ? `${Math.round(stats.latestEnvironmental.humidity)}%`
                      : "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Air Quality Index</span>
                  <Badge 
                    variant="secondary"
                    className={
                      stats.latestEnvironmental.airQualityIndex 
                        ? stats.latestEnvironmental.airQualityIndex <= 50 
                          ? "bg-green-500/10 text-green-600 dark:text-green-400"
                          : stats.latestEnvironmental.airQualityIndex <= 100
                          ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400"
                          : "bg-red-500/10 text-red-600 dark:text-red-400"
                        : ""
                    }
                  >
                    {stats.latestEnvironmental.airQualityIndex || "N/A"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Last updated: {format(new Date(stats.latestEnvironmental.fetchedAt), "MMM d, h:mm a")}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Cloud className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  No environmental data available
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Set your location in Settings
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <Button variant="outline" asChild className="h-auto flex-col gap-2 py-4" data-testid="button-quick-symptom">
              <Link href="/log?type=symptom">
                <Activity className="h-5 w-5 text-destructive" />
                <span>Log Symptom</span>
              </Link>
            </Button>
            <Button variant="outline" asChild className="h-auto flex-col gap-2 py-4" data-testid="button-quick-medication">
              <Link href="/log?type=medication">
                <Pill className="h-5 w-5 text-primary" />
                <span>Log Medication</span>
              </Link>
            </Button>
            <Button variant="outline" asChild className="h-auto flex-col gap-2 py-4" data-testid="button-quick-lifestyle">
              <Link href="/log?type=lifestyle">
                <Moon className="h-5 w-5 text-chart-4" />
                <span>Log Lifestyle</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
