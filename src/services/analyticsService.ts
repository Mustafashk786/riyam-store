import { db } from '../firebase';
import { doc, setDoc, increment } from 'firebase/firestore';

export const trackEvent = async (eventName: string, productId?: string) => {
  try {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const globalRef = doc(db, 'analytics', 'overview');
    
    // Increment global counters
    await setDoc(globalRef, {
      [eventName]: increment(1),
      lastUpdated: new Date().toISOString()
    }, { merge: true });

    if (productId) {
      // Increment product specific counters
      const productRef = doc(db, 'analytics', `product_${productId}`);
      await setDoc(productRef, {
        productId,
        [eventName]: increment(1),
        lastUpdated: new Date().toISOString()
      }, { merge: true });
    }
  } catch (error) {
    console.error("Analytics tracking failed:", error);
  }
};
