import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { blogPosts } from '@/pages/Blog';

const BlogPreviewSection = () => {
  const latestPosts = blogPosts.slice(0, 3);

  return (
    <section id="blog" className="py-24 lg:py-32 relative">
      <div className="section-container">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <span className="inline-block text-xs font-semibold tracking-widest uppercase text-valhora-light-purple glass-light px-4 py-1.5 rounded-full mb-6">
            Blog
          </span>
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            <span className="text-foreground">Blog </span>
            <GradientText>VALHORA</GradientText>
          </h2>
          <p className="text-muted-foreground text-lg">
            Consejos, guías y tendencias sobre diseño web con IA y marketing digital para impulsar tu negocio en Colombia.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {latestPosts.map((post, index) => (
            <motion.article
              key={post.slug}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 * index }}
            >
              <Link
                to={`/blog/${post.slug}`}
                className="glass rounded-3xl p-6 lg:p-8 card-hover flex flex-col h-full block"
              >
                <span className="inline-block text-xs font-semibold text-valhora-light-purple glass-light px-3 py-1 rounded-full w-fit mb-4">
                  {post.category}
                </span>
                <h3 className="text-lg font-bold text-foreground mb-3 leading-tight">
                  {post.title}
                </h3>
                <p className="text-muted-foreground text-sm mb-4 flex-1">{post.excerpt}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {post.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {post.readTime}
                  </span>
                </div>
              </Link>
            </motion.article>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="text-center mt-12"
        >
          <Link
            to="/blog"
            className="btn-gradient inline-flex items-center gap-2 px-8 py-3 rounded-full text-sm font-semibold"
          >
            Más información <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default BlogPreviewSection;
