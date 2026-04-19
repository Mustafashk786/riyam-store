import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';

interface Offer {
  id: string;
  productId: string;
  discountPercentage: number;
  startTime: string;
  endTime: string;
  active: boolean;
}

interface OffersContextType {
  offers: Offer[];
  getActiveOfferForProduct: (productId: string) => Offer | null;
}

const OffersContext = createContext<OffersContextType>({
  offers: [],
  getActiveOfferForProduct: () => null
});

export const OffersProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [offers, setOffers] = useState<Offer[]>([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'offers'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Offer));
      setOffers(data);
    });
    return () => unsub();
  }, []);

  const getActiveOfferForProduct = (productId: string) => {
    const now = new Date();
    const productOffers = offers.filter(o => 
      o.productId === productId && 
      o.active && 
      (!o.startTime || new Date(o.startTime) <= now) &&
      (!o.endTime || new Date(o.endTime) >= now)
    );
    
    // If multiple valid offers, return the highest discount
    if (productOffers.length > 0) {
       return productOffers.sort((a,b) => b.discountPercentage - a.discountPercentage)[0];
    }
    return null;
  };

  return (
    <OffersContext.Provider value={{ offers, getActiveOfferForProduct }}>
      {children}
    </OffersContext.Provider>
  );
};

export const useOffers = () => useContext(OffersContext);
