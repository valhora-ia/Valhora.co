import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import valhoraIcon from "@/assets/valhora-icon.png";
import valhoraTextLogo from "@/assets/valhora-text-logo.png";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  isAllowedPipelineEmail,
  resolvePipelineEmail,
} from "@/app/pipeline/_lib/security";
import { useSEO } from "@/lib/seo";

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;
const RATE_STORAGE_KEY = "pipeline:login-rate";

function resolveAuthErrorMessage(message?: string): string {
  const _ = (message ?? "").toLowerCase();
  return "Credenciales invalidas o acceso no autorizado.";
}

interface LoginRateState {
  failedAttempts: number;
  lockedUntil: number | null;
}

function readRateState(): LoginRateState {
  if (typeof window === "undefined") {
    return { failedAttempts: 0, lockedUntil: null };
  }

  try {
    const raw = window.localStorage.getItem(RATE_STORAGE_KEY);
    if (!raw) {
      return { failedAttempts: 0, lockedUntil: null };
    }

    const parsed = JSON.parse(raw) as Partial<LoginRateState>;
    const failedAttempts =
      typeof parsed.failedAttempts === "number" && Number.isFinite(parsed.failedAttempts)
        ? Math.max(0, parsed.failedAttempts)
        : 0;
    const lockedUntil =
      typeof parsed.lockedUntil === "number" && Number.isFinite(parsed.lockedUntil)
        ? parsed.lockedUntil
        : null;

    return { failedAttempts, lockedUntil };
  } catch {
    return { failedAttempts: 0, lockedUntil: null };
  }
}

function writeRateState(state: LoginRateState) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(RATE_STORAGE_KEY, JSON.stringify(state));
}

const PipelineLogin = () => {
  useSEO({
    title: "Acceso | VALHORA Pipeline",
    description: "Acceso restringido al panel interno de gestión de pipeline de VALHORA. Solo usuarios autorizados.",
    path: "/login",
    ogType: "website",
    noindex: true,
  });
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [rateState, setRateState] = useState<LoginRateState>(() => readRateState());
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      const { data } = await supabase.auth.getUser();
      if (!active) {
        return;
      }

      if (!data.user) {
        return;
      }

      if (isAllowedPipelineEmail(data.user.email)) {
        navigate("/pipeline", { replace: true });
        return;
      }

      await supabase.auth.signOut();
    };

    void checkSession();

    return () => {
      active = false;
    };
  }, [navigate]);

  const isLocked = useMemo(() => {
    if (!rateState.lockedUntil) {
      return false;
    }

    return now < rateState.lockedUntil;
  }, [rateState.lockedUntil, now]);

  const lockSecondsLeft = useMemo(() => {
    if (!rateState.lockedUntil) {
      return 0;
    }

    return Math.max(0, Math.ceil((rateState.lockedUntil - now) / 1000));
  }, [rateState.lockedUntil, now]);

  useEffect(() => {
    writeRateState(rateState);
  }, [rateState]);

  useEffect(() => {
    if (!rateState.lockedUntil) {
      return;
    }

    if (now >= rateState.lockedUntil) {
      setRateState({ failedAttempts: 0, lockedUntil: null });
    }
  }, [now, rateState.lockedUntil]);

  const registerFailedAttempt = () => {
    setRateState((current) => {
      const next = current.failedAttempts + 1;
      if (next >= MAX_ATTEMPTS) {
        return {
          failedAttempts: 0,
          lockedUntil: Date.now() + LOCKOUT_MS,
        };
      }

      return {
        failedAttempts: next,
        lockedUntil: current.lockedUntil,
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (isLocked) {
      setErrorMessage(`Acceso temporalmente bloqueado. Intenta en ${lockSecondsLeft}s.`);
      return;
    }

    const email = resolvePipelineEmail(username);
    if (!email || password.length < 8) {
      registerFailedAttempt();
      setErrorMessage("Credenciales invalidas.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (!error.message.toLowerCase().includes("email not confirmed")) {
          registerFailedAttempt();
        }
        setErrorMessage(resolveAuthErrorMessage(error.message));
        return;
      }

      if (!data.user || !isAllowedPipelineEmail(data.user.email)) {
        if (data.user && !isAllowedPipelineEmail(data.user.email)) {
          await supabase.auth.signOut();
        }
        registerFailedAttempt();
        setErrorMessage("Credenciales invalidas.");
        return;
      }

      setRateState({ failedAttempts: 0, lockedUntil: null });
      navigate("/pipeline", { replace: true });
    } catch {
      registerFailedAttempt();
      setErrorMessage("No se pudo iniciar sesion. Intenta de nuevo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="section-container flex min-h-screen items-center justify-center py-12">
        <Card className="w-full max-w-md border-border/60 bg-card/80 backdrop-blur">
          <CardHeader className="space-y-4">
            <div className="flex items-center gap-3">
              <img src={valhoraIcon} alt="VALHORA" className="h-10 w-10" />
              <img src={valhoraTextLogo} alt="VALHORA" className="h-6 w-auto" />
            </div>
            <div>
              <CardTitle className="text-xl">Acceso</CardTitle>
              <CardDescription>Ingresa tus credenciales.</CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage ? (
                <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {errorMessage}
                </p>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="username">Usuario</Label>
                <Input
                  id="username"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Ingresa tu usuario"
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Contrasena</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="********"
                  disabled={isSubmitting}
                />
              </div>

              {isLocked ? (
                <p className="text-xs text-destructive">
                  Demasiados intentos. Vuelve a intentar en {lockSecondsLeft} segundos.
                </p>
              ) : null}

              <Button type="submit" className="w-full" disabled={isSubmitting || isLocked}>
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verificando...
                  </span>
                ) : (
                  "Entrar"
                )}
              </Button>

              <div className="pt-2 text-center">
                <Link
                  to="/"
                  className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Volver
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PipelineLogin;
