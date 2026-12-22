import SEO from '../../components/common/SEO';
import SectionRenderer from '../../components/common/SectionRenderer';
import { useStore } from '../../contexts/StoreContext';
import { PageLoader } from '../../components/common/LoadingSkeleton';

export default function HomePage() {
  const { homeSections, settings, loading } = useStore();

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.store_name || "Zuby's Collection",
    url: window.location.origin,
    description: settings.store_description || 'Premium Pakistani Fashion E-Commerce Store',
  };

  return (
    <>
      <SEO
        title={settings.seo_default_title ? settings.seo_default_title.replace(/\s*\|\s*Zuby's Collection$/i, '') : 'Premium Pakistani Fashion — Ladies, Gents & Western'}
        description={settings.seo_default_description}
        jsonLd={orgJsonLd}
      />

      {loading && homeSections.length === 0 ? (
        <PageLoader />
      ) : (
        <SectionRenderer sections={homeSections} />
      )}
    </>
  );
}
