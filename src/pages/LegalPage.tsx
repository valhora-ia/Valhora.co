import { Link } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useSEO } from '@/lib/seo';

export type LegalSection = {
  id: string;
  title: string;
  paragraphs?: string[];
  items?: string[];
};

type LegalPageProps = {
  title: string;
  description: string;
  path: string;
  updatedAt?: string;
  intro: string;
  sections: LegalSection[];
};

const UPDATED_AT = '30 de septiembre de 2026';

const LegalPage = ({ title, description, path, updatedAt = UPDATED_AT, intro, sections }: LegalPageProps) => {
  useSEO({ title: `${title} | VALHORA`, description, path });

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Navbar />
      <main className="pt-32 pb-24">
        <article className="section-container max-w-4xl">
          <header className="mb-10">
            <p className="text-sm text-valhora-light-purple mb-4">Información legal</p>
            <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-5">{title}</h1>
            <p className="text-muted-foreground leading-relaxed max-w-3xl">{intro}</p>
            <p className="text-sm text-muted-foreground mt-5">Última actualización: {updatedAt}</p>
          </header>

          <nav className="glass rounded-2xl p-6 mb-10" aria-label="Tabla de contenidos">
            <h2 className="text-lg font-bold text-foreground mb-4">Contenido</h2>
            <ol className="space-y-2 list-decimal list-inside">
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="text-sm text-muted-foreground hover:text-valhora-light-purple transition-colors">
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-10 text-muted-foreground leading-relaxed">
            {sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-28">
                <h2 className="text-xl md:text-2xl font-bold text-foreground mb-4">{section.title}</h2>
                {section.paragraphs?.map((paragraph) => <p key={paragraph} className="mb-4">{paragraph}</p>)}
                {section.items ? (
                  <ul className="list-disc pl-6 space-y-2">
                    {section.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>

          <div className="glass rounded-2xl p-6 mt-12">
            <p className="text-sm text-muted-foreground">
              Si tienes preguntas sobre este documento, escríbenos a{' '}
              <a className="text-valhora-light-purple hover:underline" href="mailto:valhora.ia@gmail.com">valhora.ia@gmail.com</a>.
            </p>
            <Link to="/" className="inline-block mt-4 text-sm text-valhora-light-purple hover:underline">
              Volver al inicio
            </Link>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default LegalPage;
