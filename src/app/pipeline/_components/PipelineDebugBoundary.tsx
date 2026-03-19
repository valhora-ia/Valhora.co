import { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface PipelineDebugBoundaryProps {
  children: ReactNode;
  onError?: (message: string) => void;
}

interface PipelineDebugBoundaryState {
  hasError: boolean;
  message: string;
}

export class PipelineDebugBoundary extends Component<
  PipelineDebugBoundaryProps,
  PipelineDebugBoundaryState
> {
  state: PipelineDebugBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): PipelineDebugBoundaryState {
    return {
      hasError: true,
      message: error.message || "Error desconocido en el panel de edición.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const details = `${error.message} | ${info.componentStack.slice(0, 240)}`;
    this.props.onError?.(details);
  }

  reset = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed bottom-4 left-4 z-[80] w-[min(92vw,560px)] rounded-xl border border-rose-400/35 bg-[linear-gradient(150deg,rgba(34,10,26,0.95)_0%,rgba(18,9,23,0.98)_100%)] p-4 text-sm shadow-[0_22px_44px_rgba(7,4,15,0.6),inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur">
          <p className="font-medium text-destructive">Error al abrir el panel de edición</p>
          <p className="mt-2 text-muted-foreground">{this.state.message}</p>
          <Button
            size="sm"
            variant="outline"
            className="mt-3 border-valhora-light-purple/25 bg-[#111844]/72 hover:bg-[#1a2459]/78"
            onClick={this.reset}
          >
            Reintentar panel
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
