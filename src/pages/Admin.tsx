import React, { useState, useEffect } from 'react';
import { Home } from './Home';
import { defaultProducts, defaultCategories, defaultNav, defaultContent, defaultSiteSettings, defaultAnnouncements } from '../cmsData';
import { db, storage, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { PRESET_THEMES } from '../services/themeService';

export const Admin: React.FC = () => {
  const { isAuthenticated, isAuthReady, user } = useAuth();
  const { currentTheme, setTheme, updateThemeColor } = useTheme();
  const navigate = useNavigate();

  const role = user?.role || 'user';
  const isSuperAdmin = role === 'superAdmin';
  const isAdmin = role === 'admin' || isSuperAdmin;
  const isEditor = role === 'editor' || isAdmin;

  useEffect(() => {
    if (!isAuthReady) return;

    if (!isAuthenticated) {
      navigate('/account');
      toast.error('Please login to access the admin panel');
      return;
    }

    if (!isAdmin) {
      navigate('/');
      toast.error('Admin access required');
    }
  }, [isAdmin, isAuthenticated, isAuthReady, navigate]);

  const [activeTab, setActiveTab] = useState(isAdmin ? 'overview' : 'builder');
  const [showPreview, setShowPreview] = useState(false);

  // Products State
  const [products, setProducts] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '', price: '', originalPrice: '', imagePrimary: '', category: 'earrings', stock: ''
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Categories State
  const [categories, setCategories] = useState<any[]>([]);
  const [catForm, setCatForm] = useState({ name: '', slug: '', image: '' });
  const [catImageFile, setCatImageFile] = useState<File | null>(null);

  // Nav State
  const [navItems, setNavItems] = useState<any[]>([]);
  const [navForm, setNavForm] = useState({ label: '', link: '' });
  const [editingNavIdx, setEditingNavIdx] = useState<number | null>(null);

  // Removed unused content state

  // Site Settings State
  const [siteSettings, setSiteSettings] = useState(defaultSiteSettings);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>(defaultSiteSettings.logo || defaultSiteSettings.logoUrl);
  const [isLogoUploading, setIsLogoUploading] = useState(false);

  // Announcements State
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [announcementForm, setAnnouncementForm] = useState({ message: '', startDate: '', endDate: '', active: true, priority: 1 });
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);

  // Offers State
  const [offers, setOffers] = useState<any[]>([]);
  const [offerForm, setOfferForm] = useState({ productId: '', discountPercentage: '', startTime: '', endTime: '', active: true });
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);

  // Users State
  const [users, setUsers] = useState<any[]>([]);

  // Analytics State
  const [analytics, setAnalytics] = useState<any>({ productView: 0, addToCart: 0, purchase: 0, purchaseGlobal: 0 });

  // Theme State
  const [themeColorForm, setThemeColorForm] = useState({
    primary: currentTheme.colors.primary,
    background: currentTheme.colors.background,
    'card-bg': currentTheme.colors['card-bg'],
    text: currentTheme.colors.text,
  });

  const triggerUpdate = () => {
    window.dispatchEvent(new Event('cms_updated'));
  };

  useEffect(() => {
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(prods.length ? prods : defaultProducts);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'products'));

    const unsubCategories = onSnapshot(collection(db, 'categories'), (snapshot) => {
      const cats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCategories(cats.length ? cats : defaultCategories);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'categories'));

    const unsubNav = onSnapshot(collection(db, 'nav'), (snapshot) => {
      const navs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNavItems(navs.length ? navs : defaultNav);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'nav'));

    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        const settings = { ...defaultSiteSettings, ...docSnap.data() } as any;
        setSiteSettings(settings);
        setLogoPreview(settings.logo || settings.logoUrl || defaultSiteSettings.logo || defaultSiteSettings.logoUrl);
      } else {
        // init default
        setDoc(doc(db, 'settings', 'global'), defaultSiteSettings);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, 'settings/global'));

    const unsubAnnouncements = onSnapshot(collection(db, 'announcements'), (snapshot) => {
      const anns = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAnnouncements(anns.length ? anns : defaultAnnouncements);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'announcements'));

    let unsubOffers = () => {};
    let unsubUsers = () => {};
    let unsubAnalytics = () => {};

    if (isAdmin) {
      unsubOffers = onSnapshot(collection(db, 'offers'), (snapshot) => {
        setOffers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'offers'));
      
      unsubAnalytics = onSnapshot(doc(db, 'analytics', 'overview'), (docSnap) => {
        if (docSnap.exists()) setAnalytics(docSnap.data());
      });
    }

    if (isSuperAdmin) {
      unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
        const usersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        console.log('👥 Users fetched:', usersList);
        setUsers(usersList);
      }, (err) => {
        console.error('❌ Error fetching users:', err);
        handleFirestoreError(err, OperationType.LIST, 'users');
        setUsers([]);
      });
    }

    return () => {
      unsubProducts();
      unsubCategories();
      unsubNav();
      unsubSettings();
      unsubAnnouncements();
      unsubOffers();
      unsubUsers();
      unsubAnalytics();
    };
  }, []);

  // --- Product Handlers ---
  const handleProductChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
      // Create local preview
      const url = URL.createObjectURL(e.target.files[0]);
      setFormData({ ...formData, imagePrimary: url });
    }
  };

  const handleProductEdit = (product: any) => {
    setEditingId(product.id);
    setFormData({
      name: product.name,
      price: product.price.toString(),
      originalPrice: product.originalPrice.toString(),
      imagePrimary: product.imagePrimary,
      category: product.category,
      stock: (product.stock || 0).toString()
    });
    setImageFile(null);
  };

  const cancelProductEdit = () => {
    setEditingId(null);
    setFormData({ name: '', price: '', originalPrice: '', imagePrimary: '', category: categories[0]?.slug || 'earrings', stock: '' });
    setImageFile(null);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(formData.price);
    const originalPriceNum = Number(formData.originalPrice) || priceNum;
    
    if (priceNum > originalPriceNum) {
      toast.error('Price cannot be greater than original price');
      return;
    }

    setIsUploading(true);
    let imageUrl = formData.imagePrimary;

    try {
      if (imageFile) {
        const imageRef = ref(storage, `products/${Date.now()}_${imageFile.name}`);
        await uploadBytes(imageRef, imageFile);
        imageUrl = await getDownloadURL(imageRef);
      }

      const discountCalc = originalPriceNum > priceNum 
        ? Math.round((1 - priceNum / originalPriceNum) * 100) + '%' 
        : '0%';

      const productId = editingId || 'p' + Date.now();
      const stockNum = Number(formData.stock) || 0;
      const productData = {
        name: formData.name,
        price: priceNum,
        originalPrice: originalPriceNum,
        discount: discountCalc,
        imagePrimary: imageUrl,
        imageHover: imageUrl,
        category: formData.category,
        reviews: editingId ? products.find(p => p.id === editingId)?.reviews || 0 : 0,
        rating: editingId ? products.find(p => p.id === editingId)?.rating || 5 : 5,
        stock: stockNum
      };

      await setDoc(doc(db, 'products', productId), productData);
      toast.success(editingId ? 'Product updated!' : 'Product added!');
      cancelProductEdit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    } finally {
      setIsUploading(false);
    }
  };

  const handleProductDelete = async (id: string) => {
    if(window.confirm('Delete this product?')) {
      try {
        await deleteDoc(doc(db, 'products', id));
        toast.success('Product deleted');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
      }
    }
  };

  // --- Category Handlers ---
  const handleCatImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCatImageFile(e.target.files[0]);
      setCatForm({ ...catForm, image: URL.createObjectURL(e.target.files[0]) });
    }
  };

  const handleCatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    let imageUrl = catForm.image;
    try {
      if (catImageFile) {
        const imageRef = ref(storage, `categories/${Date.now()}_${catImageFile.name}`);
        await uploadBytes(imageRef, catImageFile);
        imageUrl = await getDownloadURL(imageRef);
      }
      const dataToSave = { ...catForm, image: imageUrl };
      await setDoc(doc(db, 'categories', catForm.slug), dataToSave);
      setCatForm({ name: '', slug: '', image: '' });
      setCatImageFile(null);
      toast.success('Category added');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'categories');
    } finally {
      setIsUploading(false);
    }
  };
  const handleCatDelete = async (slug: string) => {
    try {
      await deleteDoc(doc(db, 'categories', slug));
      toast.success('Category deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `categories/${slug}`);
    }
  };

  // --- Nav Handlers ---
  const handleNavSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const navId = editingNavIdx !== null ? navItems[editingNavIdx].id : 'nav_' + Date.now();
      await setDoc(doc(db, 'nav', navId), navForm);
      setNavForm({ label: '', link: '' });
      setEditingNavIdx(null);
      toast.success('Navigation updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'nav');
    }
  };
  const handleNavEdit = (idx: number) => {
    setEditingNavIdx(idx);
    setNavForm({ label: navItems[idx].label, link: navItems[idx].link });
  };
  const handleNavDelete = async (idx: number) => {
    try {
      await deleteDoc(doc(db, 'nav', navItems[idx].id));
      toast.success('Navigation item deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `nav/${navItems[idx].id}`);
    }
  };

  // --- Settings Handlers ---
  const handleSettingsChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const updated = {
      ...siteSettings,
      [e.target.name]: e.target.value,
      ...(e.target.name === 'logoUrl' ? { logo: e.target.value } : {}),
    };
    setSiteSettings(updated);
    if (e.target.name === 'logoUrl') {
      setLogoPreview(e.target.value);
    }
    try {
      await setDoc(doc(db, 'settings', 'global'), updated);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/global');
    }
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setLogoFile(file);

    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setLogoPreview(previewUrl);
      console.log('Logo file selected:', file.name);
    }
  };

  const handleLogoUpload = async () => {
    if (!logoFile) {
      toast.error('Please choose a logo image first');
      return;
    }

    setIsLogoUploading(true);
    try {
      console.log('Uploading logo file:', logoFile.name);
      const logoRef = ref(storage, `logos/${Date.now()}_${logoFile.name}`);
      await uploadBytes(logoRef, logoFile);
      const downloadUrl = await getDownloadURL(logoRef);

      const updatedSettings = {
        ...siteSettings,
        logo: downloadUrl,
        logoUrl: downloadUrl,
      };

      await setDoc(doc(db, 'settings', 'global'), updatedSettings, { merge: true });
      setSiteSettings(updatedSettings);
      setLogoPreview(downloadUrl);
      setLogoFile(null);
      toast.success('Logo uploaded successfully');
      console.log('Logo uploaded URL:', downloadUrl);
    } catch (err) {
      console.error('Logo upload failed:', err);
      toast.error('Logo upload failed');
    } finally {
      setIsLogoUploading(false);
    }
  };

  // --- Theme Handlers ---
  const handleThemeColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setThemeColorForm(prev => ({ ...prev, [name]: value }));
    updateThemeColor(name, value);
  };

  const handleThemeChange = (themeId: string) => {
    setTheme(themeId);
    const theme = PRESET_THEMES[themeId];
    if (theme) {
      setThemeColorForm({
        primary: theme.colors.primary,
        background: theme.colors.background,
        'card-bg': theme.colors['card-bg'],
        text: theme.colors.text,
      });
    }
  };

  // --- Announcement Handlers ---
  const handleAnnouncementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const id = editingAnnId || `ann_${Date.now()}`;
      await setDoc(doc(db, 'announcements', id), {
        ...announcementForm,
        priority: Number(announcementForm.priority)
      });
      setAnnouncementForm({ message: '', startDate: '', endDate: '', active: true, priority: 1 });
      setEditingAnnId(null);
      toast.success('Announcement saved');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'announcements');
    }
  };

  const handleAnnouncementEdit = (ann: any) => {
    setEditingAnnId(ann.id);
    setAnnouncementForm({
      message: ann.message || '',
      startDate: ann.startDate || '',
      endDate: ann.endDate || '',
      active: ann.active ?? true,
      priority: ann.priority ?? 1
    });
  };

  const handleAnnouncementDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'announcements', id));
      toast.success('Announcement deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
    }
  };

  // --- Offer Handlers ---
  const handleOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const id = editingOfferId || `offer_${Date.now()}`;
      await setDoc(doc(db, 'offers', id), {
        ...offerForm,
        discountPercentage: Number(offerForm.discountPercentage)
      });
      setOfferForm({ productId: '', discountPercentage: '', startTime: '', endTime: '', active: true });
      setEditingOfferId(null);
      toast.success('Offer saved');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'offers');
    }
  };

  const handleOfferDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'offers', id));
      toast.success('Offer deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `offers/${id}`);
    }
  };

  // --- User Role Handlers ---
  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await setDoc(doc(db, 'users', userId), { role: newRole }, { merge: true });
      toast.success('User role updated');
    } catch (err) {
      toast.error('Failed to update role');
    }
  };

  if (!isAuthReady) {
    return <div style={{ padding: '100px', textAlign: 'center' }}>Loading...</div>;
  }

  if (!isAuthenticated || !isAdmin) {
    return null;
  }

  return (
    <div className="container" style={{ padding: '60px 24px', minHeight: '70vh' }}>
      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
        <div style={{ textAlign: 'left' }}>
          <h2 className="section-title">CMS Admin Panel</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '10px' }}>Manage products, categories, navigation, and content.</p>
        </div>
        <button onClick={() => setShowPreview(!showPreview)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <i className={showPreview ? "fas fa-eye-slash" : "fas fa-eye"}></i>
          {showPreview ? 'Close Live Preview' : 'Open Live Preview'}
        </button>
      </div>

      <div style={{ display: 'flex', gap: '30px', alignItems: 'flex-start', flexDirection: showPreview ? 'row' : 'column' }}>
        <div style={{ flex: showPreview ? '1' : '100%', width: '100%', transition: 'all 0.3s' }}>
          <div className="tab-bar" style={{ marginBottom: '24px', flexWrap: 'wrap', gap: '8px' }}>
            {isAdmin && <button className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Overview</button>}
            {isAdmin && <button className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>Products</button>}
            {isAdmin && <button className={`tab-btn ${activeTab === 'categories' ? 'active' : ''}`} onClick={() => setActiveTab('categories')}>Categories</button>}
            {isAdmin && <button className={`tab-btn ${activeTab === 'offers' ? 'active' : ''}`} onClick={() => setActiveTab('offers')}>Offers</button>}
            {isEditor && <button className={`tab-btn ${activeTab === 'nav' ? 'active' : ''}`} onClick={() => setActiveTab('nav')}>Navigation</button>}
            {isEditor && <button className={`tab-btn ${activeTab === 'builder' ? 'active' : ''}`} onClick={() => setActiveTab('builder')}>Website Builder</button>}
            {isEditor && <button className={`tab-btn ${activeTab === 'announcements' ? 'active' : ''}`} onClick={() => setActiveTab('announcements')}>Anns</button>}
            {isAdmin && <button className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>Settings</button>}
            {isAdmin && <button className={`tab-btn ${activeTab === 'theme' ? 'active' : ''}`} onClick={() => setActiveTab('theme')}>Theme</button>}
            {isSuperAdmin && <button className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>Users</button>}
          </div>

          {activeTab === 'overview' && isAdmin && (
            <div className="admin-container" style={{ gridTemplateColumns: '1fr' }}>
              <div className="admin-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                <div style={{ padding: '20px', background: 'var(--white)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <h4 style={{ color: 'var(--text-muted)' }}>Total Product Views</h4>
                  <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{analytics.productView || 0}</p>
                </div>
                <div style={{ padding: '20px', background: 'var(--white)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <h4 style={{ color: 'var(--text-muted)' }}>Add to Carts</h4>
                  <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{analytics.addToCart || 0}</p>
                </div>
                <div style={{ padding: '20px', background: 'var(--white)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <h4 style={{ color: 'var(--text-muted)' }}>Checkout Events</h4>
                  <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{analytics.purchaseGlobal || 0}</p>
                </div>
                <div style={{ padding: '20px', background: 'var(--white)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                  <h4 style={{ color: 'var(--text-muted)' }}>Products in Catalog</h4>
                  <p style={{ fontSize: '32px', fontWeight: 'bold' }}>{products.length}</p>
                </div>
              </div>

              <div className="admin-card" style={{ marginTop: '20px' }}>
                <h3 style={{ marginBottom: '20px' }}>Engagement Funnel</h3>
                <div style={{ height: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      { name: 'Views', count: analytics.productView || 0 },
                      { name: 'Carts', count: analytics.addToCart || 0 },
                      { name: 'Purchases', count: analytics.purchaseGlobal || 0 }
                    ]}>
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip cursor={{fill: 'transparent'}} />
                      <Bar dataKey="count" fill="#ff4757" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && isAdmin && (
            <div className="admin-container" style={{ gridTemplateColumns: showPreview ? '1fr' : '1fr 2fr' }}>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>{editingId ? 'Edit Product' : 'Add New Product'}</h3>
                <form className="admin-form" onSubmit={handleProductSubmit}>
                  <div className="form-group">
                    <label>Product Name</label>
                    <input type="text" name="name" value={formData.name} onChange={handleProductChange} required />
                  </div>
                  <div className="form-group">
                    <label>Price (₹)</label>
                    <input type="number" name="price" value={formData.price} onChange={handleProductChange} required />
                  </div>
                  <div className="form-group">
                    <label>Original Price (₹)</label>
                    <input type="number" name="originalPrice" value={formData.originalPrice} onChange={handleProductChange} required />
                  </div>
                  <div className="form-group">
                    <label>Image Upload</label>
                    <input type="file" accept="image/*" onChange={handleImageChange} />
                    {formData.imagePrimary && (
                      <div style={{ marginTop: '10px' }}>
                        <img src={formData.imagePrimary} alt="Preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }} />
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label>Or Image URL</label>
                    <input type="url" name="imagePrimary" value={formData.imagePrimary} onChange={handleProductChange} placeholder="https://..." />
                  </div>
                  <div className="form-group">
                    <label>Category</label>
                    <select name="category" value={formData.category} onChange={handleProductChange}>
                      {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Stock Available</label>
                    <input type="number" name="stock" value={formData.stock} onChange={handleProductChange} min="0" placeholder="0" />
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={isUploading}>
                      {isUploading ? 'Uploading...' : (editingId ? 'Update' : 'Add')}
                    </button>
                    {editingId && <button type="button" onClick={cancelProductEdit} className="btn-outline" style={{ flex: 1 }}>Cancel</button>}
                  </div>
                </form>
              </div>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Existing Products ({products.length})</h3>
                <div className="admin-list">
                  {products.map(product => (
                    <div key={product.id} className="admin-list-item" style={editingId === product.id ? { border: '2px solid var(--pink)' } : {}}>
                      <img src={product.imagePrimary} alt={product.name} />
                      <div className="admin-list-info">
                        <h4>{product.name}</h4>
                        <p>{product.category} • ₹{product.price} • Stock: {product.stock || 0}</p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => handleProductEdit(product)} className="btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }}><i className="fas fa-edit"></i></button>
                        <button onClick={() => handleProductDelete(product.id)} className="btn-danger"><i className="fas fa-trash"></i></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'categories' && isAdmin && (
            <div className="admin-container" style={{ gridTemplateColumns: showPreview ? '1fr' : '1fr 2fr' }}>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Add Category</h3>
                <form className="admin-form" onSubmit={handleCatSubmit}>
                  <div className="form-group">
                    <label>Category Name</label>
                    <input type="text" value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} required />
                  </div>
                  <div className="form-group">
                    <label>Slug (Auto-generated)</label>
                    <input type="text" value={catForm.slug} readOnly style={{ background: 'var(--pink-pale)' }} />
                  </div>
                  <div className="form-group">
                    <label>Category Image</label>
                    <input type="file" accept="image/*" onChange={handleCatImageChange} />
                    {catForm.image && (
                      <div style={{ marginTop: '10px' }}>
                        <img src={catForm.image} alt="Preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '50%' }} />
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label>Or Image URL</label>
                    <input type="url" value={catForm.image} onChange={e => setCatForm({...catForm, image: e.target.value})} placeholder="https://..." />
                  </div>
                  <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={isUploading}>{isUploading ? 'Uploading...' : 'Add Category'}</button>
                </form>
              </div>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Existing Categories</h3>
                <div className="admin-list">
                  {categories.map(cat => (
                    <div key={cat.slug} className="admin-list-item">
                      {cat.image ? <img src={cat.image} alt={cat.name} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} /> : <div style={{width:'40px', height:'40px', background:'#eee', borderRadius:'50%'}}></div>}
                      <div className="admin-list-info">
                        <h4>{cat.name}</h4>
                        <p>Slug: {cat.slug}</p>
                      </div>
                      <button onClick={() => handleCatDelete(cat.slug)} className="btn-danger"><i className="fas fa-trash"></i></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'offers' && isAdmin && (
            <div className="admin-container" style={{ gridTemplateColumns: showPreview ? '1fr' : '1fr 2fr' }}>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>{editingOfferId ? 'Edit Offer' : 'Create Offer'}</h3>
                <form className="admin-form" onSubmit={handleOfferSubmit}>
                  <div className="form-group">
                    <label>Target Product</label>
                    <select value={offerForm.productId} onChange={e => setOfferForm({...offerForm, productId: e.target.value})} required>
                      <option value="">Select a product...</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Discount Percentage (%)</label>
                    <input type="number" min="1" max="99" value={offerForm.discountPercentage} onChange={e => setOfferForm({...offerForm, discountPercentage: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label>Start Time</label>
                    <input type="datetime-local" value={offerForm.startTime ? new Date(offerForm.startTime).toISOString().slice(0, 16) : ''} onChange={e => setOfferForm({...offerForm, startTime: e.target.value ? new Date(e.target.value).toISOString() : ''})} required />
                  </div>
                  <div className="form-group">
                    <label>End Time</label>
                    <input type="datetime-local" value={offerForm.endTime ? new Date(offerForm.endTime).toISOString().slice(0, 16) : ''} onChange={e => setOfferForm({...offerForm, endTime: e.target.value ? new Date(e.target.value).toISOString() : ''})} required />
                  </div>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input type="checkbox" checked={offerForm.active} onChange={e => setOfferForm({...offerForm, active: e.target.checked})} style={{ width: 'auto', margin: 0 }} />
                    <label style={{ margin: 0 }}>Active</label>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" className="btn-primary" style={{ flex: 1 }}>{editingOfferId ? 'Update Offer' : 'Save Offer'}</button>
                    {editingOfferId && <button type="button" onClick={() => { setEditingOfferId(null); setOfferForm({productId:'', discountPercentage:'', startTime:'', endTime:'', active:true}); }} className="btn-outline" style={{ flex: 1 }}>Cancel</button>}
                  </div>
                </form>
              </div>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Active & Scheduled Offers</h3>
                <div className="admin-list">
                  {offers.map(offer => (
                    <div key={offer.id} className="admin-list-item" style={{ opacity: offer.active ? 1 : 0.5 }}>
                      <div className="admin-list-info">
                        <h4 style={{ fontSize: '14px' }}>{products.find(p => p.id === offer.productId)?.name || 'Unknown Product'} - {offer.discountPercentage}% OFF</h4>
                        <p style={{ fontSize: '11px' }}>
                          Start: {new Date(offer.startTime).toLocaleString()} <br/> End: {new Date(offer.endTime).toLocaleString()}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => { setEditingOfferId(offer.id); setOfferForm(offer); }} className="btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }}><i className="fas fa-edit"></i></button>
                        <button onClick={() => handleOfferDelete(offer.id)} className="btn-danger"><i className="fas fa-trash"></i></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'nav' && isEditor && (
            <div className="admin-container" style={{ gridTemplateColumns: showPreview ? '1fr' : '1fr 2fr' }}>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>{editingNavIdx !== null ? 'Edit Link' : 'Add Link'}</h3>
                <form className="admin-form" onSubmit={handleNavSubmit}>
                  <div className="form-group">
                    <label>Label</label>
                    <input type="text" value={navForm.label} onChange={e => setNavForm({...navForm, label: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label>Link / Slug</label>
                    <input type="text" value={navForm.link} onChange={e => setNavForm({...navForm, link: e.target.value})} required placeholder="#earrings or /page" />
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" className="btn-primary" style={{ flex: 1 }}>{editingNavIdx !== null ? 'Update' : 'Add'}</button>
                    {editingNavIdx !== null && <button type="button" onClick={() => { setEditingNavIdx(null); setNavForm({label:'', link:''}); }} className="btn-outline" style={{ flex: 1 }}>Cancel</button>}
                  </div>
                </form>
              </div>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Navigation Links</h3>
                <div className="admin-list">
                  {navItems.map((item, idx) => (
                    <div key={idx} className="admin-list-item" style={editingNavIdx === idx ? { border: '2px solid var(--pink)' } : {}}>
                      <div className="admin-list-info">
                        <h4>{item.label}</h4>
                        <p>{item.link}</p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => handleNavEdit(idx)} className="btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }}><i className="fas fa-edit"></i></button>
                        <button onClick={() => handleNavDelete(idx)} className="btn-danger"><i className="fas fa-trash"></i></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'builder' && isEditor && (
            <div className="admin-card" style={{ padding: 0, overflow: 'hidden', height: '80vh' }}>
              <div style={{ padding: '15px 20px', background: 'var(--dark)', color: '#fff' }}>
                <h3 style={{ margin: 0, fontSize: '18px' }}><i className="fas fa-magic"></i> Live Website Builder</h3>
                <p style={{ margin: '5px 0 0 0', fontSize: '12px', opacity: 0.8 }}>Drag sections to reorder. Click text to edit inline. Changes auto-save.</p>
              </div>
              <div style={{ height: 'calc(100% - 60px)', overflowY: 'auto', background: '#f5f5f5' }}>
                <Home isEditing={true} />
              </div>
            </div>
          )}

          {activeTab === 'settings' && isAdmin && (
            <div className="admin-card">
              <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Global Settings</h3>
              <div className="admin-form" style={{ display: 'grid', gap: '20px', gridTemplateColumns: showPreview ? '1fr' : '1fr 1fr' }}>
                <div className="form-group">
                  <label>Site Name</label>
                  <input type="text" name="siteName" value={siteSettings.siteName || ''} onChange={handleSettingsChange} />
                </div>
                <div className="form-group">
                  <label>Logo Upload</label>
                  <input type="file" accept="image/*" onChange={handleLogoFileChange} />
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleLogoUpload}
                    disabled={isLogoUploading || !logoFile}
                    style={{ marginTop: '10px', width: '100%' }}
                  >
                    {isLogoUploading ? 'Uploading...' : 'Upload Logo'}
                  </button>
                  {logoPreview && (
                    <div style={{ marginTop: '12px', padding: '12px', border: '1px solid var(--border)', borderRadius: '10px', background: 'var(--white)' }}>
                      <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-muted)' }}>Preview</div>
                      <img src={logoPreview} alt="Logo preview" style={{ height: '56px', objectFit: 'contain', display: 'block' }} />
                    </div>
                  )}
                  <div style={{ marginTop: '10px' }}>
                    <label style={{ display: 'block', marginBottom: '8px' }}>Or Logo URL</label>
                    <input type="text" name="logoUrl" value={siteSettings.logoUrl || ''} onChange={handleSettingsChange} placeholder="https://..." />
                  </div>
                </div>
                <div className="form-group">
                  <label>Contact Email</label>
                  <input type="email" name="contactEmail" value={siteSettings.contactEmail || ''} onChange={handleSettingsChange} />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input type="text" name="phoneNumber" value={siteSettings.phoneNumber || ''} onChange={handleSettingsChange} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label>Shop Address</label>
                  <input type="text" name="shopAddress" value={siteSettings.shopAddress || ''} onChange={handleSettingsChange} />
                </div>
                <div className="form-group">
                  <label>Opening Hours</label>
                  <input type="text" name="openingHours" value={siteSettings.openingHours || ''} onChange={handleSettingsChange} />
                </div>
                <div className="form-group">
                  <label>Instagram URL</label>
                  <input type="text" name="instagram" value={siteSettings.instagram || ''} onChange={handleSettingsChange} />
                </div>
                <div className="form-group">
                  <label>WhatsApp URL</label>
                  <input type="text" name="whatsapp" value={siteSettings.whatsapp || ''} onChange={handleSettingsChange} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'theme' && isAdmin && (
            <div className="admin-container" style={{ gridTemplateColumns: showPreview ? '1fr' : '1fr 2fr' }}>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Theme Customization</h3>
                
                <div className="admin-form" style={{ gap: '20px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '12px', fontSize: '14px', fontWeight: 600 }}>Preset Themes</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      {Object.values(PRESET_THEMES).map(theme => (
                        <button
                          key={theme.id}
                          onClick={() => handleThemeChange(theme.id)}
                          style={{
                            padding: '12px',
                            background: currentTheme.id === theme.id ? 'var(--pink-pale)' : 'var(--background-alt)',
                            border: `2px solid ${currentTheme.id === theme.id ? 'var(--primary)' : 'var(--border)'}`,
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: 500,
                            transition: 'all 0.2s',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <div style={{ width: '14px', height: '14px', background: theme.colors.primary, borderRadius: '50%' }} />
                          {theme.name}
                          {currentTheme.id === theme.id && <i className="fas fa-check" style={{ marginLeft: 'auto' }} />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
                    <h4 style={{ marginBottom: '16px', fontSize: '14px', fontWeight: 600 }}>Custom Colors</h4>
                    <div className="form-group">
                      <label>Primary Color</label>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input
                          type="color"
                          name="primary"
                          value={themeColorForm.primary}
                          onChange={handleThemeColorChange}
                          style={{ width: '50px', height: '40px', cursor: 'pointer', borderRadius: '6px' }}
                        />
                        <input
                          type="text"
                          value={themeColorForm.primary}
                          onChange={handleThemeColorChange}
                          name="primary"
                          style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px' }}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Background Color</label>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input
                          type="color"
                          name="background"
                          value={themeColorForm.background}
                          onChange={handleThemeColorChange}
                          style={{ width: '50px', height: '40px', cursor: 'pointer', borderRadius: '6px' }}
                        />
                        <input
                          type="text"
                          value={themeColorForm.background}
                          onChange={handleThemeColorChange}
                          name="background"
                          style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px' }}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Text Color</label>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input
                          type="color"
                          name="text"
                          value={themeColorForm.text}
                          onChange={handleThemeColorChange}
                          style={{ width: '50px', height: '40px', cursor: 'pointer', borderRadius: '6px' }}
                        />
                        <input
                          type="text"
                          value={themeColorForm.text}
                          onChange={handleThemeColorChange}
                          name="text"
                          style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Preview</h3>
                <div style={{ padding: '20px', background: `var(--card-bg)`, borderRadius: '8px', textAlign: 'center' }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '12px' }}>Current Theme:</p>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--primary)', marginBottom: '20px' }}>
                    {currentTheme.name}
                  </div>
                  <button className="btn-primary" style={{ marginRight: '10px' }}>
                    Primary Button
                  </button>
                  <button className="btn-outline">Outline Button</button>
                  <div style={{ marginTop: '30px', padding: '20px', background: 'var(--pink-pale)', borderRadius: '8px', color: 'var(--text)' }}>
                    <p>Sample card text color</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'announcements' && isEditor && (
            <div className="admin-container" style={{ gridTemplateColumns: showPreview ? '1fr' : '1fr 2fr' }}>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>{editingAnnId ? 'Edit Announcement' : 'Add Announcement'}</h3>
                <form className="admin-form" onSubmit={handleAnnouncementSubmit}>
                  <div className="form-group">
                    <label>Message</label>
                    <input type="text" value={announcementForm.message} onChange={e => setAnnouncementForm({...announcementForm, message: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label>Start Date (optional)</label>
                    <input type="datetime-local" value={announcementForm.startDate ? new Date(announcementForm.startDate).toISOString().slice(0, 16) : ''} onChange={e => setAnnouncementForm({...announcementForm, startDate: e.target.value ? new Date(e.target.value).toISOString() : ''})} />
                  </div>
                  <div className="form-group">
                    <label>End Date (optional)</label>
                    <input type="datetime-local" value={announcementForm.endDate ? new Date(announcementForm.endDate).toISOString().slice(0, 16) : ''} onChange={e => setAnnouncementForm({...announcementForm, endDate: e.target.value ? new Date(e.target.value).toISOString() : ''})} />
                  </div>
                  <div className="form-group">
                    <label>Priority (Higher number = shows first)</label>
                    <input type="number" min="1" max="100" value={announcementForm.priority} onChange={e => setAnnouncementForm({...announcementForm, priority: Number(e.target.value)})} required />
                  </div>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input type="checkbox" checked={announcementForm.active} onChange={e => setAnnouncementForm({...announcementForm, active: e.target.checked})} style={{ width: 'auto', margin: 0 }} />
                    <label style={{ margin: 0 }}>Active</label>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="submit" className="btn-primary" style={{ flex: 1 }}>{editingAnnId ? 'Update' : 'Add'}</button>
                    {editingAnnId && <button type="button" onClick={() => { setEditingAnnId(null); setAnnouncementForm({message:'', startDate:'', endDate:'', active:true, priority:1}); }} className="btn-outline" style={{ flex: 1 }}>Cancel</button>}
                  </div>
                </form>
              </div>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Existing Announcements</h3>
                <div className="admin-list">
                  {announcements.map((ann, idx) => (
                    <div key={idx} className="admin-list-item" style={editingAnnId === ann.id ? { border: '2px solid var(--pink)' } : { opacity: ann.active ? 1 : 0.5 }}>
                      <div className="admin-list-info">
                        <h4 style={{ fontSize: '14px' }}>{ann.message} (Priority: {ann.priority || 1})</h4>
                        <p style={{ fontSize: '11px' }}>
                          {ann.startDate ? new Date(ann.startDate).toLocaleDateString() : 'Always'} - {ann.endDate ? new Date(ann.endDate).toLocaleDateString() : 'Forever'}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => handleAnnouncementEdit(ann)} className="btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }}><i className="fas fa-edit"></i></button>
                        <button onClick={() => handleAnnouncementDelete(ann.id)} className="btn-danger"><i className="fas fa-trash"></i></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {activeTab === 'users' && isSuperAdmin && (
            <div className="admin-container" style={{ gridTemplateColumns: '1fr' }}>
              <div className="admin-card">
                <h3 style={{ marginBottom: '20px', fontSize: '18px' }}>Manage User Roles ({users.length})</h3>
                {users.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <i className="fas fa-users" style={{ fontSize: '32px', marginBottom: '12px', display: 'block', opacity: 0.5 }}></i>
                    <p style={{ fontSize: '14px', marginBottom: '8px' }}>No users found</p>
                    <p style={{ fontSize: '12px' }}>Users will appear here after they sign up and verify their email.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border)' }}>
                          <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)' }}>Email</th>
                          <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)' }}>Name</th>
                          <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)' }}>Current Role</th>
                          <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)' }}>Change Role</th>
                          <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)' }}>Joined</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map(u => (
                          <tr key={u.id} style={{ borderBottom: '1px solid var(--border)', backgroundColor: u.id === user?.id ? 'var(--pink-pale)' : 'transparent' }}>
                            <td style={{ padding: '12px', fontSize: '13px' }}>
                              <code style={{ background: 'var(--border)', padding: '2px 6px', borderRadius: '3px', fontFamily: 'monospace' }}>{u.email || 'N/A'}</code>
                            </td>
                            <td style={{ padding: '12px', fontSize: '13px' }}>{u.name || u.email?.split('@')[0] || 'Anonymous'}</td>
                            <td style={{ padding: '12px', fontSize: '13px' }}>
                              <span style={{
                                display: 'inline-block',
                                padding: '4px 10px',
                                borderRadius: '12px',
                                fontSize: '11px',
                                fontWeight: '600',
                                backgroundColor: u.role === 'superAdmin' ? '#ffcccb' : u.role === 'admin' ? '#fff4a3' : u.role === 'editor' ? '#cce5ff' : '#e8e8e8',
                                color: u.role === 'superAdmin' ? '#8b0000' : u.role === 'admin' ? '#b8860b' : u.role === 'editor' ? '#00008b' : '#333'
                              }}>
                                {u.role || 'user'}
                              </span>
                            </td>
                            <td style={{ padding: '12px', fontSize: '13px' }}>
                              <select 
                                value={u.role || 'user'} 
                                onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                disabled={u.id === user?.id}
                                title={u.id === user?.id ? "You can't change your own role" : "Select new role"}
                                style={{ 
                                  padding: '6px 10px', 
                                  borderRadius: '4px', 
                                  border: '1px solid var(--border)',
                                  background: 'var(--white)',
                                  color: 'var(--text)',
                                  cursor: u.id === user?.id ? 'not-allowed' : 'pointer',
                                  opacity: u.id === user?.id ? 0.6 : 1
                                }}
                              >
                                <option value="user">User</option>
                                <option value="editor">Editor</option>
                                <option value="admin">Admin</option>
                                <option value="superAdmin">Super Admin</option>
                              </select>
                            </td>
                            <td style={{ padding: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {showPreview && (
          <div style={{ flex: '1.2', border: '4px solid var(--dark)', borderRadius: '20px', overflow: 'hidden', height: '80vh', position: 'sticky', top: '100px', background: 'var(--white)', boxShadow: '0 20px 40px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ background: 'var(--dark)', color: '#fff', padding: '10px', textAlign: 'center', fontSize: '13px', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span><i className="fas fa-mobile-alt" style={{ marginRight: '8px' }}></i> Live Preview</span>
              <span style={{ fontSize: '10px', background: 'var(--pink)', padding: '2px 8px', borderRadius: '10px' }}>Auto-syncing</span>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', pointerEvents: 'none' }}>
              <div style={{ pointerEvents: 'auto' }}>
                <Home />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
