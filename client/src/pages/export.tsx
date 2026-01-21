import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { format, subDays, subMonths } from "date-fns";
import { 
  Download, 
  FileSpreadsheet, 
  Calendar as CalendarIcon, 
  CheckCircle2,
  Activity,
  Pill,
  Moon,
  Cloud,
  Shield,
} from "lucide-react";

export default function ExportPage() {
  const { toast } = useToast();
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: subMonths(new Date(), 1),
    to: new Date(),
  });
  const [includeSymptoms, setIncludeSymptoms] = useState(true);
  const [includeMedications, setIncludeMedications] = useState(true);
  const [includeLifestyle, setIncludeLifestyle] = useState(true);
  const [includeEnvironmental, setIncludeEnvironmental] = useState(true);

  const exportMutation = useMutation({
    mutationFn: async () => {
      const params = new URLSearchParams({
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        symptoms: includeSymptoms.toString(),
        medications: includeMedications.toString(),
        lifestyle: includeLifestyle.toString(),
        environmental: includeEnvironmental.toString(),
      });
      
      const response = await fetch(`/api/export?${params}`, {
        credentials: "include",
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("401: Unauthorized");
        }
        throw new Error("Export failed");
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `health-data-${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
    onSuccess: () => {
      toast({
        title: "Export Complete",
        description: "Your health data has been downloaded as CSV.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session expired",
          description: "Please log in again.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Export Failed",
        description: "Unable to export your data. Please try again.",
        variant: "destructive",
      });
    },
  });

  const quickRanges = [
    { label: "Last 7 days", days: 7 },
    { label: "Last 30 days", days: 30 },
    { label: "Last 90 days", days: 90 },
    { label: "Last year", days: 365 },
  ];

  const dataTypes = [
    { id: "symptoms", label: "Symptoms", icon: Activity, checked: includeSymptoms, onChange: setIncludeSymptoms, color: "text-destructive" },
    { id: "medications", label: "Medications", icon: Pill, checked: includeMedications, onChange: setIncludeMedications, color: "text-primary" },
    { id: "lifestyle", label: "Lifestyle", icon: Moon, checked: includeLifestyle, onChange: setIncludeLifestyle, color: "text-chart-4" },
    { id: "environmental", label: "Environmental", icon: Cloud, checked: includeEnvironmental, onChange: setIncludeEnvironmental, color: "text-chart-2" },
  ];

  const anySelected = includeSymptoms || includeMedications || includeLifestyle || includeEnvironmental;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Export Data</h1>
        <p className="text-muted-foreground">
          Download your complete health history as a CSV file
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Export Options */}
        <div className="lg:col-span-2 space-y-6">
          {/* Date Range */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Date Range</CardTitle>
              <CardDescription>
                Select the time period for your data export
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Quick Ranges */}
              <div className="flex flex-wrap gap-2">
                {quickRanges.map((range) => (
                  <Button
                    key={range.days}
                    variant="outline"
                    size="sm"
                    onClick={() => setDateRange({
                      from: subDays(new Date(), range.days),
                      to: new Date(),
                    })}
                    data-testid={`button-range-${range.days}`}
                  >
                    {range.label}
                  </Button>
                ))}
              </div>

              {/* Date Pickers */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="space-y-2">
                  <Label>From</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-[180px] justify-start" data-testid="button-from-date">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(dateRange.from, "MMM d, yyyy")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={dateRange.from}
                        onSelect={(date) => date && setDateRange({ ...dateRange, from: date })}
                        disabled={(date) => date > dateRange.to || date > new Date()}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>To</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-[180px] justify-start" data-testid="button-to-date">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(dateRange.to, "MMM d, yyyy")}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={dateRange.to}
                        onSelect={(date) => date && setDateRange({ ...dateRange, to: date })}
                        disabled={(date) => date < dateRange.from || date > new Date()}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Data Types */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Data to Include</CardTitle>
              <CardDescription>
                Choose which types of data to export
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                {dataTypes.map((type) => (
                  <div
                    key={type.id}
                    className="flex items-center space-x-3 rounded-lg border p-4"
                  >
                    <Checkbox
                      id={type.id}
                      checked={type.checked}
                      onCheckedChange={(checked) => type.onChange(!!checked)}
                      data-testid={`checkbox-${type.id}`}
                    />
                    <div className="flex items-center gap-2">
                      <type.icon className={`h-4 w-4 ${type.color}`} />
                      <Label htmlFor={type.id} className="cursor-pointer">
                        {type.label}
                      </Label>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Export Button */}
          <Button
            size="lg"
            className="w-full"
            disabled={!anySelected || exportMutation.isPending}
            onClick={() => exportMutation.mutate()}
            data-testid="button-export"
          >
            {exportMutation.isPending ? (
              "Preparing Export..."
            ) : (
              <>
                <Download className="mr-2 h-5 w-5" />
                Download CSV
              </>
            )}
          </Button>
        </div>

        {/* Info Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5" />
                Export Format
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Your data will be exported as a CSV file that can be opened in:
              </p>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Microsoft Excel
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Google Sheets
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Apple Numbers
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Any spreadsheet app
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Your Privacy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                The exported file contains your personal health data. 
                Please store it securely and be mindful when sharing with others.
              </p>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="pt-6">
              <p className="text-sm">
                <strong>Tip:</strong> Share your exported data with your healthcare 
                provider to help them understand your health patterns and make 
                informed decisions about your care.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
