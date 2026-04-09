import { Button } from "@/components/ui/button";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Radio, Shield } from "lucide-react";
import { useEffect } from "react";

export default function LoginPage() {
  const { login, clear, identity, isLoggingIn, isLoginError } =
    useInternetIdentity();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (identity) {
      void navigate({ to: "/dashboard" });
    }
  }, [identity, navigate]);

  const handleLogin = async () => {
    try {
      await login();
    } catch (err: unknown) {
      const error = err as Error;
      if (error.message === "User is already authenticated") {
        await clear();
        queryClient.clear();
        setTimeout(() => login(), 300);
      } else {
        console.error("Login error:", error);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background dark flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="flex flex-col items-center gap-4 mb-10">
          <div className="flex items-center justify-center w-14 h-14 rounded-md bg-primary/20 border border-primary/40 shadow-lg">
            <Radio size={28} className="text-primary" />
          </div>
          <div className="text-center">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              UltraTracking
            </h1>
            <p className="text-xs text-muted-foreground font-mono mt-1">
              TELEMATICS MANAGEMENT PLATFORM
            </p>
          </div>
        </div>

        {/* Login card */}
        <div className="device-card p-6 space-y-5">
          <div className="flex items-start gap-3">
            <Shield size={16} className="text-primary mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Secure Access
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Authenticate with Internet Identity to access the fleet
                management portal.
              </p>
            </div>
          </div>

          <div className="border-t border-border" />

          <Button
            className="w-full font-mono text-xs tracking-wider"
            onClick={handleLogin}
            disabled={isLoggingIn}
            data-ocid="btn-login"
          >
            {isLoggingIn ? "CONNECTING…" : "LOGIN WITH INTERNET IDENTITY"}
          </Button>

          {isLoginError && (
            <p
              className="text-xs text-destructive text-center"
              data-ocid="login-error"
            >
              Authentication failed. Please try again.
            </p>
          )}

          <p className="text-[10px] text-muted-foreground text-center">
            Your identity is secured by the Internet Computer.
          </p>
        </div>
      </div>
    </div>
  );
}
