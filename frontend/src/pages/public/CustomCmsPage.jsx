import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import SectionRenderer from '../../components/common/SectionRenderer';
import { PageLoader } from '../../components/common/LoadingSkeleton';
import { api } from '../../services/api';

export default function CustomCmsPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/pages/${slug}`)
      .then((res) => {
        if (!active) return;
        setPage(res.page);
        setSections(res.sections || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Page not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) return <PageLoader />;
  if (error || !page) {
    return (
      <div className="container-luxury py-20 text-center">
        <h1 className="font-serif text-3xl text-charcoal mb-3">Page Not Found</h1>
        <p className="text-sm text-neutral-500 mb-6">{error}</p>
        <Link to="/" className="btn-primary">Back to Home</Link>
      </div>
    );
  }

  return (
    <>
      <SEO title={page.seoTitle || page.title} description={page.seoDescription || page.subtitle} image={page.heroImage} />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-10 sm:py-12">
          <Breadcrumbs items={[{ label: page.title }]} />
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-charcoal mt-4">{page.title}</h1>
          {page.subtitle && <p className="text-sm text-neutral-500 mt-2 max-w-2xl">{page.subtitle}</p>}
        </div>
      </div>

      {(page.heroImage || page.body) && (
        <div className="container-luxury py-12 max-w-4xl space-y-8">
          {page.heroImage && (
            <img src={page.heroImage} alt={page.title} className="w-full max-h-[460px] object-cover shadow-luxury" />
          )}
          {page.body && (
            <div className="bg-white border border-softgray p-7 sm:p-10 text-sm sm:text-base text-neutral-700 leading-relaxed whitespace-pre-line">
              {page.body}
            </div>
          )}
        </div>
      )}

      {sections.length > 0 && <SectionRenderer sections={sections} />}
    </>
  );
}
