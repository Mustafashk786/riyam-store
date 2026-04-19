import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { ProductCard } from '../components/ProductCard';
import { trackEvent } from '../services/analyticsService';
import { getAllProducts } from '../services/productService';
import { createOrder, reduceProductStock } from '../services/orderService';

type CheckoutStep = 'idle' | 'processing-payment' | 'creating-order' | 'success' | 'error';

export const Cart: React.FC = () => {
  const { cart, removeFromCart, updateQuantity, cartTotal, clearCart } = useCart();
  const { isAuthenticated, isAuthReady, requireAuth, user } = useAuth();
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [recommendedProducts, setRecommendedProducts] = useState<any[]>([]);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>('idle');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthReady && !isAuthenticated) {
      navigate('/');
      setTimeout(() => {
        requireAuth(() => navigate('/cart'));
      }, 100);
    }
  }, [isAuthenticated, isAuthReady, navigate, requireAuth]);

  useEffect(() => {
    const fetchAndSetRecommendations = async () => {
      try {
        setIsLoadingProducts(true);
        setProductsError(null);
        const allProducts = await getAllProducts();

        const cartItemIds = cart.map(item => item.id);
        const availableProducts = allProducts.filter((p: any) => !cartItemIds.includes(p.id));

        const cartCategories = cart.map(item => {
          const p = allProducts.find((prod: any) => prod.id === item.id);
          return p ? p.category : null;
        }).filter(Boolean);

        const shuffle = (array: any[]) => [...array].sort(() => 0.5 - Math.random());

        let recommendations = [];

        if (cartCategories.length > 0) {
          const matchingCategory = availableProducts.filter((p: any) => cartCategories.includes(p.category));
          const others = availableProducts.filter((p: any) => !cartCategories.includes(p.category));
          recommendations = [...shuffle(matchingCategory), ...shuffle(others)];
        } else {
          recommendations = shuffle(availableProducts);
        }

        setRecommendedProducts(recommendations.slice(0, 4));
      } catch (error) {
        console.error('Error fetching products:', error);
        setProductsError('Failed to load recommendations. Please try again.');
      } finally {
        setIsLoadingProducts(false);
      }
    };

    fetchAndSetRecommendations();
  }, [cart]);

  /**
   * Create order in Firestore with real checkout flow
   * Steps: Processing Payment → Creating Order → Success
   */
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    if (!user?.id) {
      toast.error('User not authenticated');
      setCheckoutError('Please log in to complete your order');
      return;
    }
    
    setCheckoutError(null);
    setCheckoutStep('processing-payment');
    
    try {
      // Step 1: Simulate payment processing (2 seconds)
      console.log('Step 1: Processing payment...');
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Step 2: Create order in Firestore
      console.log('Step 2: Creating order in Firestore...');
      setCheckoutStep('creating-order');

      const orderItems = cart.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        quantity: item.quantity,
      }));

      const orderId = await createOrder({
        userId: user.id,
        items: orderItems,
        total: cartTotal,
        status: 'completed', // Order is immediately completed after payment
      });

      console.log('Order created successfully:', orderId);

      // Step 3: Reduce stock for ordered items
      console.log('Step 3: Reducing product stock...');
      await reduceProductStock(orderItems);

      // Step 4: Track analytics events (non-blocking)
      try {
        trackEvent('purchaseGlobal', {
          orderId,
          amount: cartTotal,
          itemCount: cart.length,
        });
        cart.forEach(item => {
          trackEvent('purchase', item.id, {
            orderId,
            quantity: item.quantity,
            price: item.price,
          });
        });
      } catch (e) {
        console.warn('Analytics tracking failed (non-critical):', e);
      }

      // Step 5: Clear cart and show success
      setCheckoutStep('success');
      clearCart();
      
      // Show success message with order ID
      toast.success(`Payment successful! Order #${orderId.substring(0, 8)} placed. 🎉`);
      
      // Redirect to order history
      setTimeout(() => {
        navigate(`/orders`);
      }, 1000);
    } catch (error) {
      console.error('Checkout error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Checkout failed. Please try again.';
      setCheckoutStep('error');
      setCheckoutError(errorMessage);
      toast.error(errorMessage);
    }
  };

  if (!isAuthenticated) return null;

  const isCheckingOut = checkoutStep !== 'idle';

  return (
    <div className="container" style={{ padding: '40px 24px', minHeight: '60vh' }}>
      {cart.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>🛒</div>
          <h2 style={{ fontSize: '28px', marginBottom: '10px' }}>Your cart is empty</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>Looks like you haven’t added anything yet.</p>
          <Link to="/" className="btn-primary">Start Shopping</Link>
        </div>
      ) : (
        <>
          <h1 className="section-title">Your Cart 🛒</h1>

          <div className="cart-grid">
            {cart.map(item => (
              <div key={item.id} className="cart-item">
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <img src={item.image} alt={item.name} style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '10px', flexShrink: 0 }} />
                  <div>
                    <h3>{item.name}</h3>
                    <p>₹{item.price}</p>
                    <div className="qty-controls">
                      <button type="button" onClick={() => updateQuantity(item.id, -1)}>-</button>
                      <span>Qty: {item.quantity}</span>
                      <button type="button" onClick={() => updateQuantity(item.id, 1)}>+</button>
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontWeight: 600, marginBottom: '10px' }}>Subtotal: ₹{item.price * item.quantity}</p>
                  <button 
                    type="button" 
                    onClick={() => removeFromCart(item.id)}
                    style={{ background: 'none', border: 'none', color: '#ff4757', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h2 style={{ fontSize: '24px', marginBottom: '20px' }}>Total: ₹{cartTotal}</h2>
            
            {checkoutError && checkoutStep === 'error' && (
              <div style={{ 
                marginBottom: '20px', 
                padding: '12px 16px', 
                background: '#ffe0e0', 
                border: '1px solid #ff6b6b', 
                borderRadius: '8px', 
                color: '#c92a2a'
              }}>
                <p style={{ margin: 0, fontSize: '14px' }}>{checkoutError}</p>
              </div>
            )}
            
            <button 
              className="btn-primary" 
              onClick={handleCheckout}
              disabled={checkoutStep !== 'idle'}
              style={{ 
                width: '100%', 
                maxWidth: '300px', 
                opacity: checkoutStep !== 'idle' ? 0.7 : 1,
                cursor: checkoutStep !== 'idle' ? 'not-allowed' : 'pointer'
              }}
            >
              {checkoutStep === 'idle' && 'Checkout Securely'}
              {checkoutStep === 'processing-payment' && 'Processing Payment...'}
              {checkoutStep === 'creating-order' && 'Creating Order...'}
              {checkoutStep === 'success' && 'Order Placed! ✓'}
              {checkoutStep === 'error' && 'Retry Checkout'}
            </button>
          </div>

          <Link to="/" className="back-link">← Continue Shopping</Link>
        </>
      )}

      {/* You May Also Like Section */}
      {isLoadingProducts && !productsError && (
        <div style={{ marginTop: '80px', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)' }}>Loading recommendations...</p>
        </div>
      )}

      {productsError && (
        <div style={{ marginTop: '80px', padding: '20px', background: '#fee', borderRadius: '8px', color: '#c33' }}>
          <p>{productsError}</p>
        </div>
      )}

      {recommendedProducts.length > 0 && !isLoadingProducts && (
        <div style={{ marginTop: '80px' }}>
          <div className="section-header">
            <h2 className="section-title" style={{ fontSize: '28px' }}>You may also like</h2>
          </div>
          <div className="product-grid">
            {recommendedProducts.map(product => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
