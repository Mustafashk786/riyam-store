import React from 'react';
import { EditableText } from './EditableText';
import { ProductCard, ProductSkeleton } from '../ProductCard';
import { FilterPanel } from '../FilterPanel';
import { Link } from 'react-router-dom';
import { useSearchFilter } from '../../context/SearchFilterContext';
import { filterProducts, getPriceRange } from '../../services/filterService';
import { db } from '../../firebase';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';

export interface BuilderSectionProps {
  id: string;
  type: string;
  data: any;
  isEditing: boolean;
  updateData: (id: string, newData: any) => void;
  context: {
    categories: any[];
    products: any[];
    recentlyViewed: any[];
    isLoadingProducts: boolean;
  };
}

export const HeroSection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData }) => (
  <section className="hero fade-up visible">
    <div className="hero-content">
      <div className="hero-badge">New Arrivals</div>
      <h1>
        <EditableText tag="span" value={data.title} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, title: val })} />
        <br />
        <EditableText tag="em" value={data.highlight} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, highlight: val })} />
      </h1>
      <EditableText tag="p" value={data.tagline} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, tagline: val })} />
      <div className="hero-btns">
        <EditableText tag="a" href={data.primaryBtnLink} className="btn-primary" value={data.primaryBtnText} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, primaryBtnText: val })} style={{ display: 'inline-block' }} />
        <EditableText tag="a" href={data.secondaryBtnLink} className="btn-outline" value={data.secondaryBtnText} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, secondaryBtnText: val })} style={{ display: 'inline-block' }} />
      </div>
    </div>
  </section>
);

export const TrustBarSection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData }) => (
  <div className="trust-bar fade-up visible">
    <div className="trust-inner">
      {(data.items || []).map((item: any, i: number) => (
        <div className="trust-item" key={i}>
          <i className={item.icon}></i>
          <EditableText tag="span" value={item.text} isEditing={isEditing} onSave={(val) => {
            const newItems = [...data.items];
            newItems[i].text = val;
            updateData(id, { ...data, items: newItems });
          }} />
        </div>
      ))}
    </div>
  </div>
);

export const CategoryGridSection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData, context }) => (
  <section className="section categories" id="categories">
    <div className="container">
      <div className="section-header fade-up visible">
        <EditableText tag="span" className="section-label" value={data.label} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, label: val })} />
        <EditableText tag="h2" className="section-title" value={data.title} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, title: val })} />
      </div>
      <div className="cat-grid fade-up visible">
        {context.categories.map(cat => (
          <a href={`#${cat.slug}`} key={cat.slug} className="cat-card">
            <div className="cat-icon" style={{ padding: 0, overflow: 'hidden', background: 'transparent' }}>
              {cat.image ? 
                <img src={cat.image} alt={cat.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> :
                <span>✨</span>
              }
            </div>
            <div className="cat-name">{cat.name}</div>
          </a>
        ))}
      </div>
    </div>
  </section>
);

export const BoxGridSection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData }) => (
  <section className="section" style={{ background: 'var(--white)' }}>
    <div className="container">
      <div className="section-header fade-up visible">
        <EditableText tag="span" className="section-label" value={data.label} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, label: val })} />
        <EditableText tag="h2" className="section-title" value={data.title} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, title: val })} />
      </div>
      <div className="box-grid fade-up visible">
        {[{p:'₹299',l:'Pay Day Sale',d:'Pick your favourite pieces'}, {p:'₹499',l:'Buy 6 Pieces',d:'Mix and match styles'}, {p:'₹799',l:'Buy 3 Premium',d:'Premium selections'}, {p:'₹998',l:'Buy 13 Pieces',d:'Best for gifting'}, {p:'₹1499',l:'Bestseller Box',d:'Our most loved pieces'}].map((b, i) => (
          <a href="#" className="box-card" key={i}>
            <div className="price-big">{b.p}</div><div className="box-label">{b.l}</div><div className="box-desc">{b.d}</div>
          </a>
        ))}
      </div>
    </div>
  </section>
);

export const ProductDisplaySection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData, context }) => {
  const { filters } = useSearchFilter();
  
  // Get max price from products for price range filter
  const maxPrice = Math.ceil(Math.max(...context.products.map(p => p.price || 0), 5000));
  
  // Apply filters to all products
  const filteredProducts = filterProducts(
    context.products,
    filters.searchQuery,
    filters.selectedCategory,
    filters.priceRange
  );

  console.log('Filtered products count:', filteredProducts.length, 'search:', filters.searchQuery, 'category:', filters.selectedCategory);

  // Group filtered products by category for display
  const filteredByCategory = context.categories.map(cat => {
    if (data.categorySlug && data.categorySlug !== cat.slug && data.categorySlug !== '') return null;
    const categoryProducts = filteredProducts.filter(
      p => String(p.category || '').toLowerCase() === String(cat.slug || '').toLowerCase()
    );

    console.log('Category slug:', cat.slug, 'products:', categoryProducts.length);

    return {
      category: cat,
      products: categoryProducts,
    };
  }).filter(Boolean);

  return (
    <section className="section" style={{ background: 'var(--pink-pale)' }}>
      <div className="container">
        <div className="section-header fade-up visible">
          <EditableText tag="span" className="section-label" value={data.label} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, label: val })} />
          <EditableText tag="h2" className="section-title" value={data.title} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, title: val })} />
        </div>

        {/* Show filter panel only on non-editing mode */}
        {!isEditing && <FilterPanel categories={context.categories} maxPrice={maxPrice} />}

        {/* Show filtered results or no results message */}
        {filteredByCategory.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🔍</div>
            <h3 style={{ fontSize: '24px', marginBottom: '10px' }}>No products found</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
              Try adjusting your filters or search query.
            </p>
            {(filters.searchQuery || filters.selectedCategory || filters.priceRange[0] > 0 || filters.priceRange[1] < maxPrice) && (
              <button
                onClick={() => {
                  // Reset would need to be called via context - showing in filter panel
                }}
                className="btn-outline"
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          filteredByCategory.map((item: any) => (
            <div
              key={`${id}-${item.category.slug}`}
              id={item.category.slug}
              style={{ marginBottom: '60px', scrollMarginTop: '100px' }}
            >
              <h3
                style={{
                  fontSize: '28px',
                  fontFamily: '"Cormorant Garamond", serif',
                  marginBottom: '24px',
                  textTransform: 'capitalize',
                  color: 'var(--dark)',
                }}
              >
                {item.category.name}
              </h3>
              {context.isLoadingProducts ? (
                <div className="product-grid fade-up visible">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <ProductSkeleton key={`skel-${item.category.slug}-${i}`} />
                  ))}
                </div>
              ) : item.products.length > 0 ? (
                <div className="product-grid fade-up visible">
                  {item.products.map(product => (
                    <ProductCard key={product.id} {...product} />
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    border: '1px dashed var(--border)',
                    borderRadius: '12px',
                    padding: '24px',
                    textAlign: 'center',
                    background: 'var(--white)',
                    color: 'var(--text-muted)'
                  }}
                >
                  No products available in this category
                </div>
              )}
            </div>
          ))
        )}

        {filteredByCategory.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <a href="#" className="btn-primary fade-up visible">
              View All Products
            </a>
          </div>
        )}
      </div>
    </section>
  );
};

export const PromoBannerSection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData }) => (
  <section className="promo-banner fade-up visible" style={data.backgroundImage ? { backgroundImage: `url(${data.backgroundImage})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundBlendMode: 'overlay', backgroundColor: 'rgba(0,0,0,0.4)' } : undefined}>
    <EditableText tag="h2" value={data.title} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, title: val })} />
    <EditableText tag="p" value={data.subtext} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, subtext: val })} />
    <EditableText tag="a" href={data.buttonLink} className="btn-white" value={data.buttonText} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, buttonText: val })} style={{ display: 'inline-block' }} />
  </section>
);

export const ReviewsSection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData }) => (
  <section className="section reviews">
    <div className="container">
      <div className="section-header fade-up visible">
        <EditableText tag="span" className="section-label" value={data.label} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, label: val })} />
        <EditableText tag="h2" className="section-title" value={data.title} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, title: val })} />
      </div>
      <div className="review-grid fade-up visible">
        <div className="review-card">
          <div className="review-header"><div><div className="reviewer-name">Priya S.</div><div className="stars" style={{ marginBottom: 0 }}><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i></div></div><div className="review-date">Jan 2025</div></div>
          <div className="review-body">"Absolutely love the quality! The earrings look exactly like the pictures and the packaging was so cute. Will definitely order again!"</div>
          <div className="verified-badge"><i className="fas fa-check-circle"></i> Verified Purchase</div>
        </div>
        <div className="review-card">
          <div className="review-header"><div><div className="reviewer-name">Anjali M.</div><div className="stars" style={{ marginBottom: 0 }}><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i></div></div><div className="review-date">Feb 2025</div></div>
          <div className="review-body">"The anti-tarnish collection is amazing! My bracelets still look new after 3 months. Fast delivery and great customer service too."</div>
          <div className="verified-badge"><i className="fas fa-check-circle"></i> Verified Purchase</div>
        </div>
        <div className="review-card">
          <div className="review-header"><div><div className="reviewer-name">Sneha R.</div><div className="stars" style={{ marginBottom: 0 }}><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star-half-alt"></i></div></div><div className="review-date">Mar 2025</div></div>
          <div className="review-body">"Ordered the build-your-own box and I'm so impressed! Got 6 pieces for just ₹499 and every single one is gorgeous. The quality is insane for the price!"</div>
          <div className="verified-badge"><i className="fas fa-check-circle"></i> Verified Purchase</div>
        </div>
      </div>
    </div>
  </section>
);

export const NewsletterSection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData }) => {
  const [email, setEmail] = React.useState('');
  const [isSubscribing, setIsSubscribing] = React.useState(false);

  const isValidEmail = (value: string) => {
    const normalized = value.trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log('Newsletter submit clicked:', email);

    if (isEditing) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      toast.error('Invalid email');
      return;
    }

    setIsSubscribing(true);
    try {
      const subscriberId = encodeURIComponent(normalizedEmail);
      const subscriberRef = doc(db, 'subscribers', subscriberId);
      const existing = await getDoc(subscriberRef);

      if (existing.exists()) {
        console.log('Subscriber already exists:', normalizedEmail);
        toast.info('Email already exists');
        return;
      }

      const payload = {
        email: normalizedEmail,
        createdAt: serverTimestamp(),
        source: 'newsletter',
        marketingOptIn: true,
      };

      await setDoc(subscriberRef, payload);
      console.log('Subscriber saved to Firestore:', payload);
      toast.success('Subscribed successfully 🎉');
      setEmail('');
    } catch (error) {
      console.error('Newsletter subscription failed:', error);
      toast.error('Failed to subscribe. Please try again.');
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <section className="newsletter fade-up visible">
      <div className="container">
        <EditableText tag="h2" value={data.title} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, title: val })} />
        <EditableText tag="p" value={data.subtitle} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, subtitle: val })} />
        <form className="newsletter-form" onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Enter your email address"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isEditing || isSubscribing}
          />
          <button type="submit" disabled={isEditing || isSubscribing}>
            {isSubscribing ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
        <EditableText tag="p" value={data.footer} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, footer: val })} style={{ fontSize: '12px', opacity: 0.5, marginTop: '14px' }} />
      </div>
    </section>
  );
};

export const CustomBlockSection: React.FC<BuilderSectionProps> = ({ id, data, isEditing, updateData }) => (
  <section className="section" style={{ background: data.background || 'var(--white)' }}>
    <div className="container">
      {data.label && <EditableText tag="span" className="section-label fade-up visible" value={data.label} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, label: val })} style={{textAlign: 'center', display: 'block'}} />}
      {data.title && <EditableText tag="h2" className="section-title fade-up visible" value={data.title} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, title: val })} style={{textAlign: 'center'}} />}
      <EditableText tag="div" value={data.content} isEditing={isEditing} onSave={(val) => updateData(id, { ...data, content: val })} style={{ maxWidth: '800px', margin: '0 auto', fontSize: '16px', lineHeight: 1.6 }} className="fade-up visible" />
    </div>
  </section>
);

export const RenderBuilderSection: React.FC<BuilderSectionProps> = (props) => {
  switch (props.type) {
    case 'hero': return <HeroSection {...props} />;
    case 'trust-bar': return <TrustBarSection {...props} />;
    case 'category-grid': return <CategoryGridSection {...props} />;
    case 'box-grid': return <BoxGridSection {...props} />;
    case 'product-display': return <ProductDisplaySection {...props} />;
    case 'promo-banner': return <PromoBannerSection {...props} />;
    case 'reviews': return <ReviewsSection {...props} />;
    case 'newsletter': return <NewsletterSection {...props} />;
    case 'custom-block': return <CustomBlockSection {...props} />;
    default: return <div style={{padding: '20px', border: '1px solid red'}}>Unknown section type: {props.type}</div>;
  }
};
