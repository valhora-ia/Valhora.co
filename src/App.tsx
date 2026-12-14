import { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazyWithRetry as lazy } from "@/lib/lazyWithRetry";

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    if (!sessionStorage.getItem("chunk-reload-attempted")) {
      event.preventDefault();
      sessionStorage.setItem("chunk-reload-attempted", "1");
      window.location.reload();
    }
  });
}

const Index = lazy(() => import("./pages/Index"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PipelineRoutePage = lazy(() => import("./app/pipeline/page"));
const PipelineLogin = lazy(() => import("./pages/PipelineLogin"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Terms = lazy(() => import("./pages/Terms"));
const CookiesPolicy = lazy(() => import("./pages/CookiesPolicy"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
              Cargando...
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<PipelineLogin />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/pipeline" element={<PipelineRoutePage />} />
            <Route path="/politica-de-privacidad" element={<PrivacyPolicy />} />
            <Route path="/terminos-y-condiciones" element={<Terms />} />
            <Route path="/politica-de-cookies" element={<CookiesPolicy />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
