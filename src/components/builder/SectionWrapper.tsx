import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SectionWrapperProps {
  id: string;
  isEditing: boolean;
  children: React.ReactNode;
  onRemove: () => void;
  onSettingsClick?: () => void;
}

export const SectionWrapper: React.FC<SectionWrapperProps> = ({ id, isEditing, children, onRemove, onSettingsClick }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: 'relative',
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : 1,
  };

  if (!isEditing) {
    return <section id={id}>{children}</section>;
  }

  return (
    <section ref={setNodeRef} style={style} className="builder-section-wrapper" id={id}>
      <div 
        className="builder-controls"
        style={{
          position: 'absolute',
          top: '10px',
          right: '10px',
          display: 'flex',
          gap: '8px',
          background: 'var(--white)',
          padding: '4px',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 50,
        }}
      >
        <button 
          {...attributes} 
          {...listeners} 
          style={{ cursor: 'grab', background: 'none', border: 'none', padding: '4px 8px', color: 'var(--text)' }}
          title="Drag to reorder"
        >
          <i className="fas fa-grip-vertical"></i>
        </button>
        {onSettingsClick && (
          <button 
            onClick={onSettingsClick}
            style={{ cursor: 'pointer', background: 'none', border: 'none', padding: '4px 8px', color: 'var(--primary)' }}
            title="Section Settings"
          >
            <i className="fas fa-cog"></i>
          </button>
        )}
        <button 
          onClick={onRemove}
          style={{ cursor: 'pointer', background: 'none', border: 'none', padding: '4px 8px', color: 'var(--error)' }}
          title="Remove Section"
        >
          <i className="fas fa-trash"></i>
        </button>
      </div>
      <div style={{ pointerEvents: isDragging ? 'none' : 'auto', border: '2px dashed transparent', padding: '2px' }} 
        onMouseEnter={(e) => e.currentTarget.style.border = '2px dashed var(--pink)'}
        onMouseLeave={(e) => e.currentTarget.style.border = '2px dashed transparent'}
      >
        {children}
      </div>
    </section>
  );
};
