import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { defaultCategories, defaultLayout, defaultProducts } from '../cmsData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { RenderBuilderSection } from '../components/builder/BuilderSections';
import { SectionWrapper } from '../components/builder/SectionWrapper';
import { toast } from 'sonner';

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

export const Home: React.FC<{ isEditing?: boolean }> = ({ isEditing = false }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [localProducts, setLocalProducts] = useState(defaultProducts);
  const [categories, setCategories] = useState(defaultCategories);
  const [recentlyViewed, setRecentlyViewed] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);

  useEffect(() => {
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setLocalProducts(prods.length ? prods : defaultProducts);
    }, (err) => {
      setLocalProducts(defaultProducts);
      try { handleFirestoreError(err, OperationType.LIST, 'products'); } catch (e) {}
    });

    const unsubCategories = onSnapshot(collection(db, 'categories'), (snapshot) => {
      const cats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCategories(cats.length ? cats : defaultCategories);
    }, (err) => {
      setCategories(defaultCategories);
      try { handleFirestoreError(err, OperationType.LIST, 'categories'); } catch (e) {}
    });

    const unsubLayout = onSnapshot(doc(db, 'layout', 'home'), (docSnap) => {
      setIsLoading(false);
      if (docSnap.exists()) {
        setSections(docSnap.data().sections || []);
      } else {
        // Init default layout
        const init = async () => {
           try { await setDoc(doc(db, 'layout', 'home'), defaultLayout); } catch(e) { console.error('Set layout failed:', e); }
        };
        init();
        setSections(defaultLayout.sections);
      }
    }, (err) => {
      console.error('Failed to fetch layout:', err);
      setIsLoading(false);
      setSections(defaultLayout.sections);
      try {
        handleFirestoreError(err, OperationType.GET, 'layout/home');
      } catch (e) {
        console.error("Caught thrown layout error", e);
      }
    });

    const viewed = localStorage.getItem('recently_viewed');
    if (viewed) {
      setRecentlyViewed(JSON.parse(viewed));
    }

    return () => {
      unsubProducts();
      unsubCategories();
      unsubLayout();
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = sections.findIndex((s) => s.id === active.id);
      const newIndex = sections.findIndex((s) => s.id === over?.id);
      const newSections = arrayMove(sections, oldIndex, newIndex);
      setSections(newSections);
      setHasUnsavedChanges(true);
      if (autoSaveEnabled) saveToFirestore(newSections);
    }
  };

  const updateSectionData = (id: string, newData: any) => {
    const newSections = sections.map(s => s.id === id ? { ...s, data: newData } : s);
    setSections(newSections);
    setHasUnsavedChanges(true);
    if (autoSaveEnabled) saveToFirestore(newSections);
  };

  const removeSection = (id: string) => {
    if (!window.confirm('Delete this section?')) return;
    const newSections = sections.filter(s => s.id !== id);
    setSections(newSections);
    setHasUnsavedChanges(true);
    if (autoSaveEnabled) saveToFirestore(newSections);
  };

  const addSection = (type: string) => {
    const newSec = { id: `sec_${Date.now()}`, type, data: { title: 'New Section', label: 'Custom' } };
    const newSections = [...sections, newSec];
    setSections(newSections);
    setHasUnsavedChanges(true);
    if (autoSaveEnabled) saveToFirestore(newSections);
  };

  const saveToFirestore = async (sectionsToSave: any[]) => {
    try {
      await setDoc(doc(db, 'layout', 'home'), { sections: sectionsToSave });
    } catch (error) {
      console.error('Save failed:', error);
      throw error;
    }
  };

  const saveChanges = async () => {
    if (!hasUnsavedChanges) {
      toast.info('No changes to save');
      return;
    }

    setIsSaving(true);
    try {
      await saveToFirestore(sections);
      setHasUnsavedChanges(false);
      toast.success('Changes saved successfully! 🎉');
    } catch (error: any) {
      const errorMsg = error?.message || 'Failed to save changes';
      console.error('Save error:', error);
      toast.error(`Save failed: ${errorMsg}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSettingsClick = (section: any) => {
    if (section.type === 'promo-banner') {
      const bg = window.prompt("Enter background image URL:", section.data.backgroundImage || "");
      if (bg !== null) {
        const link = window.prompt("Enter button link:", section.data.buttonLink || "");
        updateSectionData(section.id, { ...section.data, backgroundImage: bg, buttonLink: link || section.data.buttonLink });
      }
    } else if (section.type === 'hero') {
       const link = window.prompt("Enter primary button link (#id or /path):", section.data.primaryBtnLink || "");
       if (link !== null) updateSectionData(section.id, { ...section.data, primaryBtnLink: link });
    } else if (section.type === 'product-display') {
       const slug = window.prompt("Enter Custom Category Slug to show (leave blank for all categories):", section.data.categorySlug || "");
       if (slug !== null) updateSectionData(section.id, { ...section.data, categorySlug: slug });
    } else {
      window.alert("No extra settings for this section.");
    }
  };

  const contextData = {
    categories,
    products: localProducts,
    recentlyViewed,
    isLoadingProducts: isLoading
  };

  if (isLoading) return <div style={{padding:'40px',textAlign:'center'}}>Loading...</div>;

  return (
    <main style={{ position: 'relative' }}>
      {isEditing && (
        <div style={{ position: 'sticky', top: 0, zIndex: 1000, background: 'var(--white)', padding: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', display: 'flex', gap: '12px', overflowX: 'auto', alignItems: 'center', flexWrap: 'wrap' }}>
          <strong style={{ alignSelf: 'center' }}>Add Section:</strong>
          <button onClick={() => addSection('hero')} className="btn-outline" style={{padding:'4px 8px', fontSize:'12px'}}>Hero</button>
          <button onClick={() => addSection('box-grid')} className="btn-outline" style={{padding:'4px 8px', fontSize:'12px'}}>Boxes</button>
          <button onClick={() => addSection('promo-banner')} className="btn-outline" style={{padding:'4px 8px', fontSize:'12px'}}>Banner</button>
          <button onClick={() => addSection('custom-block')} className="btn-outline" style={{padding:'4px 8px', fontSize:'12px'}}>Text Block</button>
          
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
            {hasUnsavedChanges && (
              <span style={{ color: '#ff6b6b', fontSize: '12px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <i className="fas fa-circle" style={{ fontSize: '6px' }}></i> Unsaved Changes
              </span>
            )}
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '12px' }}>
              <input
                type="checkbox"
                checked={autoSaveEnabled}
                onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              Auto-save
            </label>
            <button
              onClick={saveChanges}
              disabled={isSaving || !hasUnsavedChanges}
              style={{
                padding: '8px 16px',
                background: hasUnsavedChanges ? 'var(--primary)' : '#ccc',
                color: 'var(--white)',
                border: 'none',
                borderRadius: '6px',
                cursor: hasUnsavedChanges && !isSaving ? 'pointer' : 'not-allowed',
                fontWeight: '600',
                fontSize: '12px',
                transition: '0.3s',
                opacity: isSaving ? 0.7 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {isSaving ? (
                <>
                  <i className="fas fa-spinner" style={{ animation: 'spin 1s linear infinite' }}></i>
                  Saving...
                </>
              ) : (
                <>
                  <i className="fas fa-check"></i>
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {isEditing ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
            {sections.map(section => (
              <SectionWrapper key={section.id} id={section.id} isEditing={true} onRemove={() => removeSection(section.id)} onSettingsClick={() => handleSettingsClick(section)}>
                <RenderBuilderSection {...section} isEditing={true} updateData={updateSectionData} context={contextData} />
              </SectionWrapper>
            ))}
          </SortableContext>
        </DndContext>
      ) : (
        sections.map(section => (
          <RenderBuilderSection key={section.id} {...section} isEditing={false} updateData={() => {}} context={contextData} />
        ))
      )}
    </main>
  );
};
