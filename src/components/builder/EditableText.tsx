import React, { useState, useEffect, useRef } from 'react';

interface EditableTextProps {
  tag: any;
  value: string;
  isEditing: boolean;
  onSave: (val: string) => void;
  className?: string;
  style?: React.CSSProperties;
  href?: string;
}

export const EditableText: React.FC<EditableTextProps> = ({ tag: Tag, value, isEditing, onSave, className, style, href }) => {
  const [val, setVal] = useState(value);
  const elementRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setVal(value);
  }, [value]);

  const handleBlur = () => {
    if (elementRef.current) {
      const newText = elementRef.current.innerText || '';
      onSave(newText);
    }
  };

  if (!isEditing) {
    return <Tag className={className} style={{...style, whiteSpace: 'pre-line'}} href={href}>{value}</Tag>;
  }

  return (
    <Tag
      ref={elementRef}
      className={className}
      contentEditable
      suppressContentEditableWarning
      href={href}
      onBlur={handleBlur}
      style={{
        ...style,
        border: '1px dashed rgba(255,105,180,0.5)',
        minHeight: '1em',
        minWidth: '20px',
        cursor: 'text',
        outline: 'none',
        display: 'inline-block',
        whiteSpace: 'pre-line',
        transition: 'border 0.2s'
      }}
      onFocus={(e: React.FocusEvent<HTMLElement>) => {
        e.currentTarget.style.border = '1px solid rgba(255,105,180,1)';
      }}
    >
      {val}
    </Tag>
  );
};
