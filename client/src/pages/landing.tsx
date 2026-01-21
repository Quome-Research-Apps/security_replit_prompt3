import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { 
  Activity, 
  BarChart3, 
  Cloud, 
  Download, 
  Heart, 
  Shield,
  ArrowRight,
  Sparkles,
} from "lucide-react";

const features = [
  {
    icon: Activity,
    title: "Track Everything",
    description: "Log symptoms, medications, and lifestyle factors in one unified interface with timestamps.",
  },
  {
    icon: Cloud,
    title: "Environmental Insights",
    description: "Automatically captures weather and air quality data to correlate with your health patterns.",
  },
  {
    icon: BarChart3,
    title: "Smart Analytics",
    description: "Visualize correlations between your symptoms and external factors with interactive charts.",
  },
  {
    icon: Download,
    title: "Export Your Data",
    description: "Download your complete health history as CSV for sharing with healthcare providers.",
  },
  {
    icon: Shield,
    title: "Privacy First",
    description: "Your health data is encrypted and stored securely. You control who sees it.",
  },
  {
    icon: Heart,
    title: "Holistic View",
    description: "Get a complete picture of your health journey to make informed decisions with your care team.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold">HealthTrack</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild data-testid="button-login">
              <a href="/api/login">
                Sign In
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 md:py-32">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm backdrop-blur">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Empowering chronic care management</span>
            </div>
            <h1 className="mb-6 font-serif text-4xl font-bold tracking-tight md:text-6xl">
              Take Control of Your{" "}
              <span className="text-primary">Health Journey</span>
            </h1>
            <p className="mb-10 text-lg text-muted-foreground md:text-xl">
              A comprehensive platform designed for patients with chronic conditions to track symptoms, 
              treatments, and lifestyle factors. Discover patterns, identify triggers, and share insights 
              with your care team.
            </p>
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Button size="lg" asChild data-testid="button-get-started">
                <a href="/api/login">
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </a>
              </Button>
              <p className="text-sm text-muted-foreground">
                No credit card required
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="mb-12 text-center">
            <h2 className="mb-4 font-serif text-3xl font-bold md:text-4xl">
              Everything You Need to Manage Your Health
            </h2>
            <p className="mx-auto max-w-2xl text-muted-foreground">
              Powerful features designed specifically for chronic condition management, 
              helping you and your healthcare providers make better decisions.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <Card 
                key={feature.title} 
                className="group border-border/50 transition-all duration-300 hover:border-primary/30 hover:shadow-lg"
                data-testid={`card-feature-${index}`}
              >
                <CardContent className="p-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t bg-muted/30 py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="mb-4 font-serif text-3xl font-bold">
            Ready to Start Your Health Journey?
          </h2>
          <p className="mb-8 text-muted-foreground">
            Join thousands of patients taking control of their chronic conditions.
          </p>
          <Button size="lg" asChild data-testid="button-cta-login">
            <a href="/api/login">
              Create Free Account
              <ArrowRight className="ml-2 h-5 w-5" />
            </a>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto flex flex-col items-center gap-4 px-4 text-center text-sm text-muted-foreground md:flex-row md:justify-between md:text-left">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            <span>HealthTrack</span>
          </div>
          <p>&copy; {new Date().getFullYear()} HealthTrack. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
