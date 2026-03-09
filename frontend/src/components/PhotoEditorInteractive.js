import { useState, useRef, useEffect } from 'react';
import { X, Check, Eraser, Undo2, Redo2, Copy, Trash2, RotateCw } from 'lucide-react';
import { toast } from 'sonner';

const COLORS = ['#2563EB', '#10B981', '#DC2626', '#F59E0B'];
const COLOR_NAMES = ['Azul', 'Verde', 'Vermelho', 'Amarelo'];
const THICKNESS_OPTIONS = [1, 2, 4, 6];
const OPACITY_OPTIONS = [1, 0.75, 0.5, 0.25];
const SNAP_DISTANCE = 10;
const MAX_ELEMENTS = 20;

export default function PhotoEditorInteractive({ imageData, onSave, onClose }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [ctx, setCtx] = useState(null);
  const [image, setImage] = useState(null);
  const [imageRotation, setImageRotation] = useState(0);
  
  // Tools
  const [selectedTool, setSelectedTool] = useState('arrow');
  const [selectedColor, setSelectedColor] = useState('#DC2626');
  const [thickness, setThickness] = useState(4);
  const [fillEnabled, setFillEnabled] = useState(false);
  const [opacity, setOpacity] = useState(1);
  
  // Elements
  const [elements, setElements] = useState([]);
  const [selectedElement, setSelectedElement] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  // History
  const [history, setHistory] = useState([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  
  // Shift key state
  const [shiftPressed, setShiftPressed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    setCtx(context);

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      setImage(img);
      redrawCanvas(context, img, []);
    };
    img.src = `data:image/jpeg;base64,${imageData}`;
  }, [imageData]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Shift') setShiftPressed(true);
      
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') {
          e.preventDefault();
          handleUndo();
        } else if (e.key === 'y') {
          e.preventDefault();
          handleRedo();
        }
      }
      
      if (e.key === 'Delete' && selectedElement !== null) {
        e.preventDefault();
        deleteElement();
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === 'Shift') setShiftPressed(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [historyIndex, history, selectedElement, elements]);

  const redrawCanvas = (context = ctx, img = image, elems = elements) => {
    if (!context || !img) return;
    
    context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    // Apply image rotation
    context.save();
    context.translate(canvasRef.current.width / 2, canvasRef.current.height / 2);
    context.rotate((imageRotation * Math.PI) / 180);
    context.drawImage(img, -img.width / 2, -img.height / 2);
    context.restore();
    
    // Draw all elements
    elems.forEach((elem, index) => {
      drawElement(context, elem, index === selectedElement);
    });
  };

  const drawElement = (context, elem, isSelected) => {
    context.save();
    context.globalAlpha = elem.opacity;
    context.strokeStyle = elem.color;
    context.fillStyle = elem.fill === 'transparent' ? 'transparent' : elem.color;
    context.lineWidth = elem.thickness;

    // Apply transformations
    context.translate(elem.x + elem.width / 2, elem.y + elem.height / 2);
    context.rotate((elem.rotation * Math.PI) / 180);
    context.translate(-(elem.x + elem.width / 2), -(elem.y + elem.height / 2));

    if (elem.type === 'rectangle') {
      context.strokeRect(elem.x, elem.y, elem.width, elem.height);
      if (elem.fill !== 'transparent') {
        context.fillRect(elem.x, elem.y, elem.width, elem.height);
      }
    } else if (elem.type === 'circle') {
      const radiusX = Math.abs(elem.width) / 2;
      const radiusY = Math.abs(elem.height) / 2;
      const centerX = elem.x + elem.width / 2;
      const centerY = elem.y + elem.height / 2;
      
      context.beginPath();
      context.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
      context.stroke();
      if (elem.fill !== 'transparent') {
        context.fill();
      }
    } else if (elem.type === 'arrow') {
      const headLength = 20;
      const fromX = elem.x;
      const fromY = elem.y;
      const toX = elem.x + elem.width;
      const toY = elem.y + elem.height;
      
      const angle = Math.atan2(toY - fromY, toX - fromX);
      
      context.beginPath();
      context.moveTo(fromX, fromY);
      context.lineTo(toX, toY);
      context.stroke();
      
      // Arrow head
      context.beginPath();
      context.moveTo(toX, toY);
      context.lineTo(
        toX - headLength * Math.cos(angle - Math.PI / 6),
        toY - headLength * Math.sin(angle - Math.PI / 6)
      );
      context.lineTo(
        toX - headLength * Math.cos(angle + Math.PI / 6),
        toY - headLength * Math.sin(angle + Math.PI / 6)
      );
      context.closePath();
      context.fillStyle = elem.color;
      context.fill();
    }

    context.restore();

    // Draw selection handles if selected
    if (isSelected) {
      drawSelectionHandles(context, elem);
    }
  };

  const drawSelectionHandles = (context, elem) => {
    context.save();
    context.strokeStyle = '#2563EB';
    context.fillStyle = '#FFFFFF';
    context.lineWidth = 2;

    const handleSize = 8;
    const rotationHandleDistance = 30;

    // Transform context for rotated element
    context.translate(elem.x + elem.width / 2, elem.y + elem.height / 2);
    context.rotate((elem.rotation * Math.PI) / 180);
    context.translate(-(elem.x + elem.width / 2), -(elem.y + elem.height / 2));

    // Selection rectangle
    context.strokeRect(elem.x - 2, elem.y - 2, elem.width + 4, elem.height + 4);

    // Corner handles (resize)
    const corners = [
      { x: elem.x, y: elem.y }, // top-left
      { x: elem.x + elem.width, y: elem.y }, // top-right
      { x: elem.x + elem.width, y: elem.y + elem.height }, // bottom-right
      { x: elem.x, y: elem.y + elem.height } // bottom-left
    ];

    corners.forEach(corner => {
      context.fillRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
      context.strokeRect(corner.x - handleSize / 2, corner.y - handleSize / 2, handleSize, handleSize);
    });

    // Rotation handle (top center)
    const rotX = elem.x + elem.width / 2;
    const rotY = elem.y - rotationHandleDistance;
    context.beginPath();
    context.arc(rotX, rotY, handleSize / 2, 0, 2 * Math.PI);
    context.fill();
    context.stroke();
    
    // Line to rotation handle
    context.beginPath();
    context.moveTo(elem.x + elem.width / 2, elem.y);
    context.lineTo(rotX, rotY);
    context.stroke();

    context.restore();
  };

  const getMousePos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const snapToGrid = (value, snapPoints) => {
    for (let snapPoint of snapPoints) {
      if (Math.abs(value - snapPoint) < SNAP_DISTANCE) {
        return snapPoint;
      }
    }
    return value;
  };

  const getClickedElement = (pos) => {
    for (let i = elements.length - 1; i >= 0; i--) {
      const elem = elements[i];
      if (
        pos.x >= elem.x &&
        pos.x <= elem.x + elem.width &&
        pos.y >= elem.y &&
        pos.y <= elem.y + elem.height
      ) {
        return i;
      }
    }
    return null;
  };

  const getClickedHandle = (pos, elem) => {
    if (!elem) return null;

    const handleSize = 8;
    const rotationHandleDistance = 30;

    // Check rotation handle
    const rotX = elem.x + elem.width / 2;
    const rotY = elem.y - rotationHandleDistance;
    if (Math.hypot(pos.x - rotX, pos.y - rotY) < handleSize) {
      return 'rotate';
    }

    // Check corner handles
    const corners = [
      { x: elem.x, y: elem.y, name: 'tl' },
      { x: elem.x + elem.width, y: elem.y, name: 'tr' },
      { x: elem.x + elem.width, y: elem.y + elem.height, name: 'br' },
      { x: elem.x, y: elem.y + elem.height, name: 'bl' }
    ];

    for (let corner of corners) {
      if (Math.hypot(pos.x - corner.x, pos.y - corner.y) < handleSize) {
        return corner.name;
      }
    }

    return null;
  };

  const handleMouseDown = (e) => {
    const pos = getMousePos(e);

    // Check if clicking on selected element's handle
    if (selectedElement !== null) {
      const elem = elements[selectedElement];
      const handle = getClickedHandle(pos, elem);
      
      if (handle === 'rotate') {
        setIsRotating(true);
        setStartPos(pos);
        return;
      } else if (handle) {
        setIsResizing(true);
        setResizeHandle(handle);
        setStartPos(pos);
        return;
      }
    }

    // Check if clicking on an element
    const clickedIndex = getClickedElement(pos);
    if (clickedIndex !== null) {
      setSelectedElement(clickedIndex);
      setIsDragging(true);
      const elem = elements[clickedIndex];
      setDragOffset({ x: pos.x - elem.x, y: pos.y - elem.y });
      return;
    }

    // Start drawing new element
    if (elements.length >= MAX_ELEMENTS) {
      toast.error('Máximo de 20 elementos atingido!');
      return;
    }

    setSelectedElement(null);
    setIsDrawing(true);
    setStartPos(pos);
  };

  const handleMouseMove = (e) => {
    const pos = getMousePos(e);

    if (isRotating && selectedElement !== null) {
      const elem = elements[selectedElement];
      const centerX = elem.x + elem.width / 2;
      const centerY = elem.y + elem.height / 2;
      
      const angle = Math.atan2(pos.y - centerY, pos.x - centerX) * (180 / Math.PI);
      
      const newElements = [...elements];
      newElements[selectedElement] = { ...elem, rotation: angle };
      setElements(newElements);
      redrawCanvas(ctx, image, newElements);
      return;
    }

    if (isResizing && selectedElement !== null) {
      const elem = elements[selectedElement];
      const newElements = [...elements];
      
      let newWidth = elem.width;
      let newHeight = elem.height;
      let newX = elem.x;
      let newY = elem.y;

      if (resizeHandle === 'br') {
        newWidth = pos.x - elem.x;
        newHeight = pos.y - elem.y;
      } else if (resizeHandle === 'tl') {
        newWidth = elem.width + (elem.x - pos.x);
        newHeight = elem.height + (elem.y - pos.y);
        newX = pos.x;
        newY = pos.y;
      } else if (resizeHandle === 'tr') {
        newWidth = pos.x - elem.x;
        newHeight = elem.height + (elem.y - pos.y);
        newY = pos.y;
      } else if (resizeHandle === 'bl') {
        newWidth = elem.width + (elem.x - pos.x);
        newHeight = pos.y - elem.y;
        newX = pos.x;
      }

      // Maintain aspect ratio if Shift is pressed
      if (shiftPressed) {
        const size = Math.max(Math.abs(newWidth), Math.abs(newHeight));
        newWidth = newWidth >= 0 ? size : -size;
        newHeight = newHeight >= 0 ? size : -size;
      }

      newElements[selectedElement] = {
        ...elem,
        x: newX,
        y: newY,
        width: newWidth,
        height: newHeight
      };
      
      setElements(newElements);
      redrawCanvas(ctx, image, newElements);
      return;
    }

    if (isDragging && selectedElement !== null) {
      const elem = elements[selectedElement];
      let newX = pos.x - dragOffset.x;
      let newY = pos.y - dragOffset.y;

      // Snap to alignment
      const canvas = canvasRef.current;
      const snapPointsX = [0, canvas.width / 2, canvas.width];
      const snapPointsY = [0, canvas.height / 2, canvas.height];
      
      newX = snapToGrid(newX, snapPointsX);
      newY = snapToGrid(newY, snapPointsY);

      const newElements = [...elements];
      newElements[selectedElement] = { ...elem, x: newX, y: newY };
      setElements(newElements);
      redrawCanvas(ctx, image, newElements);
      return;
    }

    if (isDrawing) {
      redrawCanvas();

      let width = pos.x - startPos.x;
      let height = pos.y - startPos.y;

      // Maintain aspect ratio if Shift is pressed
      if (shiftPressed) {
        const size = Math.max(Math.abs(width), Math.abs(height));
        width = width >= 0 ? size : -size;
        height = height >= 0 ? size : -size;
      }

      const preview = {
        type: selectedTool,
        x: startPos.x,
        y: startPos.y,
        width: width,
        height: height,
        rotation: 0,
        color: selectedColor,
        thickness: thickness,
        fill: fillEnabled ? selectedColor : 'transparent',
        opacity: opacity
      };

      drawElement(ctx, preview, false);
    }
  };

  const handleMouseUp = (e) => {
    if (isDrawing) {
      const pos = getMousePos(e);
      let width = pos.x - startPos.x;
      let height = pos.y - startPos.y;

      // Maintain aspect ratio if Shift is pressed
      if (shiftPressed) {
        const size = Math.max(Math.abs(width), Math.abs(height));
        width = width >= 0 ? size : -size;
        height = height >= 0 ? size : -size;
      }

      const newElement = {
        type: selectedTool,
        x: startPos.x,
        y: startPos.y,
        width: width,
        height: height,
        rotation: 0,
        color: selectedColor,
        thickness: thickness,
        fill: fillEnabled ? selectedColor : 'transparent',
        opacity: opacity
      };

      addToHistory([...elements, newElement]);
    }

    if (isResizing || isDragging || isRotating) {
      addToHistory(elements);
    }

    setIsDrawing(false);
    setIsDragging(false);
    setIsResizing(false);
    setIsRotating(false);
    setResizeHandle(null);
  };

  const addToHistory = (newElements) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newElements);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setElements(newElements);
    redrawCanvas(ctx, image, newElements);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setElements(history[newIndex]);
      redrawCanvas(ctx, image, history[newIndex]);
      setSelectedElement(null);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setElements(history[newIndex]);
      redrawCanvas(ctx, image, history[newIndex]);
      setSelectedElement(null);
    }
  };

  const duplicateElement = () => {
    if (selectedElement === null) return;
    if (elements.length >= MAX_ELEMENTS) {
      toast.error('Máximo de 20 elementos atingido!');
      return;
    }

    const elem = elements[selectedElement];
    const newElem = { ...elem, x: elem.x + 20, y: elem.y + 20 };
    addToHistory([...elements, newElem]);
    setSelectedElement(elements.length);
  };

  const deleteElement = () => {
    if (selectedElement === null) return;
    const newElements = elements.filter((_, i) => i !== selectedElement);
    addToHistory(newElements);
    setSelectedElement(null);
  };

  const rotateImage = (degrees) => {
    setImageRotation((imageRotation + degrees) % 360);
    redrawCanvas(ctx, image, elements);
  };

  const handleClear = () => {
    if (window.confirm('Limpar todos os elementos?')) {
      addToHistory([]);
      setSelectedElement(null);
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    const editedImage = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = editedImage.split(',')[1];
    onSave(base64);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.95)',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      padding: '0.5rem'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '0.5rem',
        color: 'white',
        padding: '0.5rem'
      }}>
        <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>Editor Interativo</h3>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '0.5rem' }}>
          <X size={24} />
        </button>
      </div>

      {/* Toolbar */}
      <div style={{
        backgroundColor: '#1F2937',
        borderRadius: '0.75rem',
        padding: '0.75rem',
        marginBottom: '0.5rem',
        overflowX: 'auto'
      }}>
        {/* Tools */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
          {['arrow', 'rectangle', 'circle'].map(tool => (
            <button
              key={tool}
              onClick={() => setSelectedTool(tool)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                border: selectedTool === tool ? '2px solid #2563EB' : '2px solid transparent',
                backgroundColor: selectedTool === tool ? '#1E40AF' : '#374151',
                color: 'white',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '600'
              }}
            >
              {tool === 'arrow' && 'Seta'}
              {tool === 'rectangle' && 'Retângulo'}
              {tool === 'circle' && 'Círculo'}
            </button>
          ))}
        </div>

        {/* Colors & Settings */}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Colors */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {COLORS.map((color, i) => (
              <button
                key={color}
                onClick={() => setSelectedColor(color)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border: selectedColor === color ? '3px solid white' : '2px solid transparent',
                  backgroundColor: color,
                  cursor: 'pointer'
                }}
                title={COLOR_NAMES[i]}
              />
            ))}
          </div>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          {/* Thickness */}
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            {THICKNESS_OPTIONS.map(t => (
              <button
                key={t}
                onClick={() => setThickness(t)}
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: '0.375rem',
                  border: thickness === t ? '2px solid #2563EB' : '2px solid transparent',
                  backgroundColor: thickness === t ? '#1E40AF' : '#374151',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  fontWeight: '600'
                }}
              >
                {t}px
              </button>
            ))}
          </div>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          {/* Fill */}
          <button
            onClick={() => setFillEnabled(!fillEnabled)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.375rem',
              backgroundColor: fillEnabled ? '#1E40AF' : '#374151',
              color: 'white',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.75rem',
              fontWeight: '600'
            }}
          >
            {fillEnabled ? 'Com Preenchimento' : 'Sem Preenchimento'}
          </button>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          {/* Opacity */}
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            {OPACITY_OPTIONS.map(op => (
              <button
                key={op}
                onClick={() => setOpacity(op)}
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: '0.375rem',
                  border: opacity === op ? '2px solid #2563EB' : '2px solid transparent',
                  backgroundColor: opacity === op ? '#1E40AF' : '#374151',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  fontWeight: '600'
                }}
              >
                {Math.round(op * 100)}%
              </button>
            ))}
          </div>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          {/* Actions */}
          <button onClick={handleUndo} disabled={historyIndex <= 0} style={{ padding: '0.5rem', borderRadius: '0.375rem', backgroundColor: '#374151', color: historyIndex <= 0 ? '#6B7280' : 'white', border: 'none', cursor: historyIndex <= 0 ? 'not-allowed' : 'pointer' }} title='Desfazer (Ctrl+Z)'>
            <Undo2 size={18} />
          </button>
          <button onClick={handleRedo} disabled={historyIndex >= history.length - 1} style={{ padding: '0.5rem', borderRadius: '0.375rem', backgroundColor: '#374151', color: historyIndex >= history.length - 1 ? '#6B7280' : 'white', border: 'none', cursor: historyIndex >= history.length - 1 ? 'not-allowed' : 'pointer' }} title='Refazer (Ctrl+Y)'>
            <Redo2 size={18} />
          </button>

          {selectedElement !== null && (
            <>
              <button onClick={duplicateElement} style={{ padding: '0.5rem', borderRadius: '0.375rem', backgroundColor: '#10B981', color: 'white', border: 'none', cursor: 'pointer' }} title='Duplicar'>
                <Copy size={18} />
              </button>
              <button onClick={deleteElement} style={{ padding: '0.5rem', borderRadius: '0.375rem', backgroundColor: '#DC2626', color: 'white', border: 'none', cursor: 'pointer' }} title='Excluir (Delete)'>
                <Trash2 size={18} />
              </button>
            </>
          )}

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          {/* Rotate Image */}
          <button onClick={() => rotateImage(90)} style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', backgroundColor: '#374151', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: '600' }}>
            <RotateCw size={16} />
            90°
          </button>

          <button onClick={handleClear} style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', backgroundColor: '#DC2626', color: 'white', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>
            <Eraser size={16} />
            Limpar
          </button>
        </div>

        <div style={{ marginTop: '0.5rem', color: '#9CA3AF', fontSize: '0.75rem' }}>
          {elements.length}/{MAX_ELEMENTS} elementos | {selectedElement !== null ? 'Elemento selecionado' : 'Nenhum elemento selecionado'} | Segure SHIFT para proporção perfeita
        </div>
      </div>

      {/* Canvas */}
      <div ref={containerRef} style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'auto', marginBottom: '0.5rem' }}>
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchMove={handleMouseMove}
          onTouchEnd={handleMouseUp}
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            cursor: isDragging ? 'move' : isResizing || isRotating ? 'pointer' : 'crosshair',
            border: '2px solid #374151'
          }}
        />
      </div>

      {/* Save */}
      <button onClick={handleSave} className='btn-primary' style={{ maxWidth: '400px', margin: '0 auto' }}>
        <Check size={20} />
        Salvar Edição
      </button>
    </div>
  );
}
