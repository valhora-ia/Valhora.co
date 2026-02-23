import Navbar from '@/components/Navbar';
import HeroSection from '@/components/HeroSection';
import HowItWorksSection from '@/components/HowItWorksSection';
import EmployeesSection from '@/components/EmployeesSection';
import ProjectsSection from '@/components/ProjectsSection';
import CoverageSection from '@/components/CoverageSection';
import FAQSection from '@/components/FAQSection';
import BlogPreviewSection from '@/components/BlogPreviewSection';
import ContactSection from '@/components/ContactSection';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import SEOSchema from '@/components/SEOSchema';
import AIChatbot from '@/components/AIChatbot';

const Index = () => {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <SEOSchema />
      <Navbar />
      <main>
        <HeroSection />
        <HowItWorksSection />
        <EmployeesSection />
        <ProjectsSection />
        <CoverageSection />
        <FAQSection />
        <BlogPreviewSection />
        <ContactSection />
      </main>
      <Footer />
      <WhatsAppButton />
      <AIChatbot />
    </div>
  );
};

export default Index;
