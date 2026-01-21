import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { z } from "zod";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/auth-utils";
import { 
  Activity, 
  Pill, 
  Moon,
  Clock,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { 
  LOG_TYPES, 
  SYMPTOM_CATEGORIES, 
  MEDICATION_CATEGORIES, 
  LIFESTYLE_CATEGORIES,
  type HealthLog 
} from "@shared/schema";

const logFormSchema = z.object({
  logType: z.enum(["symptom", "medication", "lifestyle"]),
  category: z.string().min(1, "Please select a category"),
  name: z.string().min(1, "Please enter a name").max(100),
  value: z.number().optional(),
  unit: z.string().optional(),
  notes: z.string().max(500).optional(),
});

type LogFormData = z.infer<typeof logFormSchema>;

const symptomPresets = [
  { name: "Headache", category: "pain" },
  { name: "Back Pain", category: "pain" },
  { name: "Joint Pain", category: "pain" },
  { name: "Fatigue", category: "fatigue" },
  { name: "Low Energy", category: "fatigue" },
  { name: "Anxiety", category: "mood" },
  { name: "Low Mood", category: "mood" },
  { name: "Nausea", category: "digestive" },
  { name: "Bloating", category: "digestive" },
  { name: "Shortness of Breath", category: "respiratory" },
  { name: "Brain Fog", category: "neurological" },
  { name: "Dizziness", category: "neurological" },
];

const medicationPresets = [
  { name: "Ibuprofen", category: "over-the-counter", unit: "mg" },
  { name: "Acetaminophen", category: "over-the-counter", unit: "mg" },
  { name: "Vitamin D", category: "supplement", unit: "IU" },
  { name: "Omega-3", category: "supplement", unit: "mg" },
  { name: "Magnesium", category: "supplement", unit: "mg" },
];

const lifestylePresets = [
  { name: "Sleep Duration", category: "sleep", unit: "hours" },
  { name: "Sleep Quality", category: "sleep", unit: "1-10" },
  { name: "Walking", category: "exercise", unit: "minutes" },
  { name: "Running", category: "exercise", unit: "minutes" },
  { name: "Water Intake", category: "hydration", unit: "glasses" },
  { name: "Stress Level", category: "stress", unit: "1-10" },
];

export default function LogEntryPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initialType = params.get("type") as "symptom" | "medication" | "lifestyle" || "symptom";
  
  const [activeTab, setActiveTab] = useState<string>(initialType);
  const { toast } = useToast();

  const form = useForm<LogFormData>({
    resolver: zodResolver(logFormSchema),
    defaultValues: {
      logType: initialType,
      category: "",
      name: "",
      value: undefined,
      unit: "",
      notes: "",
    },
  });

  const { data: recentLogs, isLoading: logsLoading } = useQuery<HealthLog[]>({
    queryKey: ["/api/health-logs/recent"],
  });

  const createLogMutation = useMutation({
    mutationFn: async (data: LogFormData) => {
      const response = await apiRequest("POST", "/api/health-logs", data);
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Entry Logged",
        description: "Your health entry has been saved successfully.",
      });
      form.reset({
        logType: activeTab as "symptom" | "medication" | "lifestyle",
        category: "",
        name: "",
        value: undefined,
        unit: "",
        notes: "",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/health-logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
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
        title: "Error",
        description: "Failed to save entry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteLogMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/health-logs/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Entry Deleted",
        description: "The entry has been removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/health-logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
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
        title: "Error",
        description: "Failed to delete entry.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    form.setValue("logType", activeTab as "symptom" | "medication" | "lifestyle");
    form.setValue("category", "");
    form.setValue("name", "");
    form.setValue("value", undefined);
    form.setValue("unit", "");
  }, [activeTab, form]);

  const onSubmit = (data: LogFormData) => {
    createLogMutation.mutate(data);
  };

  const handlePresetClick = (preset: any) => {
    form.setValue("name", preset.name);
    form.setValue("category", preset.category);
    if (preset.unit) {
      form.setValue("unit", preset.unit);
    }
  };

  const getCategories = () => {
    switch (activeTab) {
      case "symptom":
        return SYMPTOM_CATEGORIES;
      case "medication":
        return MEDICATION_CATEGORIES;
      case "lifestyle":
        return LIFESTYLE_CATEGORIES;
      default:
        return [];
    }
  };

  const getPresets = () => {
    switch (activeTab) {
      case "symptom":
        return symptomPresets;
      case "medication":
        return medicationPresets;
      case "lifestyle":
        return lifestylePresets;
      default:
        return [];
    }
  };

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

  const showValueSlider = activeTab === "symptom" || 
    (activeTab === "lifestyle" && (form.watch("category") === "sleep" || form.watch("category") === "stress"));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Log Entry</h1>
        <p className="text-muted-foreground">
          Record symptoms, medications, or lifestyle factors
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Entry Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>New Entry</CardTitle>
              <CardDescription>
                Select the type of entry and fill in the details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-3 mb-6">
                  <TabsTrigger value="symptom" data-testid="tab-symptom">
                    <Activity className="mr-2 h-4 w-4" />
                    Symptom
                  </TabsTrigger>
                  <TabsTrigger value="medication" data-testid="tab-medication">
                    <Pill className="mr-2 h-4 w-4" />
                    Medication
                  </TabsTrigger>
                  <TabsTrigger value="lifestyle" data-testid="tab-lifestyle">
                    <Moon className="mr-2 h-4 w-4" />
                    Lifestyle
                  </TabsTrigger>
                </TabsList>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Quick Presets */}
                    <div>
                      <Label className="text-sm text-muted-foreground mb-3 block">
                        Quick Add
                      </Label>
                      <div className="flex flex-wrap gap-2">
                        {getPresets().map((preset) => (
                          <Badge
                            key={preset.name}
                            variant="outline"
                            className="cursor-pointer hover-elevate"
                            onClick={() => handlePresetClick(preset)}
                            data-testid={`preset-${preset.name.toLowerCase().replace(/\s+/g, '-')}`}
                          >
                            <Plus className="mr-1 h-3 w-3" />
                            {preset.name}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Category */}
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-category">
                                <SelectValue placeholder="Select a category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {getCategories().map((cat) => (
                                <SelectItem key={cat} value={cat}>
                                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Name */}
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {activeTab === "symptom" && "Symptom Name"}
                            {activeTab === "medication" && "Medication Name"}
                            {activeTab === "lifestyle" && "Activity Name"}
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder={
                                activeTab === "symptom" ? "e.g., Headache, Back Pain" :
                                activeTab === "medication" ? "e.g., Ibuprofen, Vitamin D" :
                                "e.g., Walking, Sleep"
                              }
                              {...field}
                              data-testid="input-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Value - Severity Slider for symptoms, or number input */}
                    {showValueSlider ? (
                      <FormField
                        control={form.control}
                        name="value"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {activeTab === "symptom" ? "Severity" : "Rating"} (1-10)
                            </FormLabel>
                            <FormControl>
                              <div className="space-y-3">
                                <Slider
                                  min={1}
                                  max={10}
                                  step={1}
                                  value={[field.value || 5]}
                                  onValueChange={(vals) => {
                                    field.onChange(vals[0]);
                                    form.setValue("unit", "1-10 scale");
                                  }}
                                  data-testid="slider-severity"
                                />
                                <div className="flex justify-between text-xs text-muted-foreground">
                                  <span>Mild</span>
                                  <span className="font-medium text-foreground">
                                    {field.value || 5}
                                  </span>
                                  <span>Severe</span>
                                </div>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="value"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {activeTab === "medication" ? "Dosage" : "Amount"}
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  type="number"
                                  placeholder="Enter value"
                                  {...field}
                                  onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                                  value={field.value ?? ""}
                                  data-testid="input-value"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="unit"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Unit</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="e.g., mg, hours, glasses"
                                  {...field}
                                  data-testid="input-unit"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {/* Notes */}
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notes (Optional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Add any additional details..."
                              className="resize-none"
                              rows={3}
                              {...field}
                              data-testid="input-notes"
                            />
                          </FormControl>
                          <FormDescription>
                            Any additional context that might be helpful
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button 
                      type="submit" 
                      className="w-full"
                      disabled={createLogMutation.isPending}
                      data-testid="button-submit-log"
                    >
                      {createLogMutation.isPending ? "Saving..." : "Save Entry"}
                    </Button>
                  </form>
                </Form>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Recent Entries */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Today's Entries</CardTitle>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-24 mb-1" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentLogs && recentLogs.length > 0 ? (
                <div className="space-y-3">
                  {recentLogs.slice(0, 8).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center gap-3 group"
                      data-testid={`recent-log-${log.id}`}
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-muted">
                        {getLogIcon(log.logType)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{log.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {log.value && `${log.value}${log.unit ? ` ${log.unit}` : ''}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(log.loggedAt), "h:mm a")}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => deleteLogMutation.mutate(log.id)}
                          data-testid={`button-delete-${log.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center">
                  <Clock className="mx-auto mb-3 h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">No entries today</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
