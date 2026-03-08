import { useState, useRef, useEffect } from 'react';
import { X, Square, Circle, ArrowRight, Eraser, Check, Minus, Type, Hash, Undo2, Redo2, ZoomIn, ZoomOut, Sun, Contrast } from 'lucide-react';
import { toast } from 'sonner';

const COLORS = [
  { name: 'Azul', value: '#2563EB' },
  { name: 'Verde', value: '#10B981' },
  { name: 'Vermelho', value: '#DC2626' },
  { name: 'Amarelo', value: '#F59E0B' }
];

const TOOLS = [
  { name: 'arrow', icon: ArrowRight, label: 'Seta' },
  { name: 'rectangle', icon: Square, label: 'Retângulo' },
  { name: 'circle', icon: Circle, label: 'Círculo' },
  { name: 'line', icon: Minus, label: 'Linha' },
  { name: 'text', icon: Type, label: 'Texto' },
  { name: 'number', icon: Hash, label: 'Número' }
];

const LINE_WIDTHS = [
  { name: 'Fina', value: 2 },
  { name: 'Média', value: 4 },
  { name: 'Grossa', value: 6 }
];

export default function PhotoEditorAdvanced({ imageData, onSave, onClose }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [ctx, setCtx] = useState(null);
  const [selectedTool, setSelectedTool] = useState('arrow');
  const [selectedColor, setSelectedColor] = useState('#DC2626');
  const [lineWidth, setLineWidth] = useState(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [annotations, setAnnotations] = useState([]);
  const [history, setHistory] = useState([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [image, setImage] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [showTextInput, setShowTextInput] = useState(false);
  const [textPosition, setTextPosition] = useState(null);
  const [numberCounter, setNumberCounter] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);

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
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') {
          e.preventDefault();
          handleUndo();
        } else if (e.key === 'y') {
          e.preventDefault();
          handleRedo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, history]);

  const redrawCanvas = (context = ctx, img = image, annots = annotations) => {
    if (!context || !img) return;
    
    context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    // Apply filters
    context.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    context.drawImage(img, 0, 0);
    context.filter = 'none';
    
    annots.forEach(annotation => {
      drawShape(context, annotation);
    });
  };

  const drawShape = (context, annotation) => {
    if (!context) return;

    context.strokeStyle = annotation.color;
    context.fillStyle = annotation.color;
    context.lineWidth = annotation.lineWidth || lineWidth;

    const { startX, startY, endX, endY, tool, text } = annotation;

    if (tool === 'rectangle') {
      context.strokeRect(startX, startY, endX - startX, endY - startY);
    } else if (tool === 'circle') {
      const radius = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
      context.beginPath();
      context.arc(startX, startY, radius, 0, 2 * Math.PI);
      context.stroke();
    } else if (tool === 'line') {
      context.beginPath();
      context.moveTo(startX, startY);
      context.lineTo(endX, endY);
      context.stroke();
    } else if (tool === 'arrow') {
      drawArrow(context, startX, startY, endX, endY, annotation.color, annotation.lineWidth || lineWidth);
    } else if (tool === 'text' || tool === 'number') {
      context.font = 'bold 24px Inter, sans-serif';
      context.fillText(text, startX, startY);
    }
  };

  const drawArrow = (context, fromX, fromY, toX, toY, color, width) => {
    const headLength = 20;
    const angle = Math.atan2(toY - fromY, toX - fromX);

    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = width;

    context.beginPath();
    context.moveTo(fromX, fromY);
    context.lineTo(toX, toY);
    context.stroke();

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
    context.fill();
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

  const handleMouseDown = (e) => {
    const pos = getMousePos(e);

    if (selectedTool === 'text' || selectedTool === 'number') {
      setTextPosition(pos);
      setShowTextInput(true);
      return;
    }

    setStartPos(pos);
    setIsDrawing(true);
  };

  const handleMouseMove = (e) => {
    if (!isDrawing) return;

    const pos = getMousePos(e);
    redrawCanvas();

    const preview = {
      startX: startPos.x,
      startY: startPos.y,
      endX: pos.x,
      endY: pos.y,
      tool: selectedTool,
      color: selectedColor,
      lineWidth: lineWidth
    };

    drawShape(ctx, preview);
  };

  const handleMouseUp = (e) => {
    if (!isDrawing) return;

    const pos = getMousePos(e);
    const newAnnotation = {
      startX: startPos.x,
      startY: startPos.y,
      endX: pos.x,
      endY: pos.y,
      tool: selectedTool,
      color: selectedColor,
      lineWidth: lineWidth
    };

    addToHistory([...annotations, newAnnotation]);
    setIsDrawing(false);
  };

  const handleTextSubmit = () => {
    if (!textPosition || !textInput.trim()) return;

    const text = selectedTool === 'number' ? String(numberCounter) : textInput;
    
    const newAnnotation = {
      startX: textPosition.x,
      startY: textPosition.y,
      tool: selectedTool,
      color: selectedColor,
      text: text,
      lineWidth: lineWidth
    };

    if (selectedTool === 'number') {
      setNumberCounter(numberCounter + 1);
    }

    addToHistory([...annotations, newAnnotation]);
    setTextInput('');
    setShowTextInput(false);
    setTextPosition(null);
  };

  const addToHistory = (newAnnotations) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newAnnotations);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setAnnotations(newAnnotations);
    redrawCanvas(ctx, image, newAnnotations);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setAnnotations(history[newIndex]);
      redrawCanvas(ctx, image, history[newIndex]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setAnnotations(history[newIndex]);
      redrawCanvas(ctx, image, history[newIndex]);
    }
  };

  const handleClear = () => {
    addToHistory([]);
    setNumberCounter(1);
  };

  const handleZoomIn = () => {
    setZoom(Math.min(zoom + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoom(Math.max(zoom - 0.2, 0.5));
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    const editedImage = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = editedImage.split(',')[1];
    onSave(base64);
    toast.success('Foto editada com sucesso!');
  };

  useEffect(() => {
    redrawCanvas();
  }, [brightness, contrast]);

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
        <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>Editar Foto</h3>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            padding: '0.5rem'
          }}
          data-testid='close-editor-btn'
        >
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
        {/* Tools Row 1 */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
          {TOOLS.map(tool => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.name}
                onClick={() => setSelectedTool(tool.name)}
                style={{
                  padding: '0.5rem',
                  borderRadius: '0.5rem',
                  border: selectedTool === tool.name ? '2px solid #2563EB' : '2px solid transparent',
                  backgroundColor: selectedTool === tool.name ? '#1E40AF' : '#374151',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.25rem',
                  minWidth: '50px'
                }}
                data-testid={`tool-${tool.name}`}
              >
                <Icon size={18} />
                <span style={{ fontSize: '0.625rem' }}>{tool.label}</span>
              </button>
            );
          })}
        </div>

        {/* Colors & Line Width */}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {COLORS.map(color => (
              <button
                key={color.value}
                onClick={() => setSelectedColor(color.value)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  border: selectedColor === color.value ? '3px solid white' : '2px solid transparent',
                  backgroundColor: color.value,
                  cursor: 'pointer'
                }}
                title={color.name}
                data-testid={`color-${color.name.toLowerCase()}`}
              />
            ))}
          </div>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          <div style={{ display: 'flex', gap: '0.25rem' }}>
            {LINE_WIDTHS.map(width => (
              <button
                key={width.value}
                onClick={() => setLineWidth(width.value)}
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: '0.375rem',
                  border: lineWidth === width.value ? '2px solid #2563EB' : '2px solid transparent',
                  backgroundColor: lineWidth === width.value ? '#1E40AF' : '#374151',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  fontWeight: '600'
                }}
              >
                {width.name}
              </button>
            ))}
          </div>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          {/* Undo/Redo */}
          <button
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            style={{
              padding: '0.5rem',
              borderRadius: '0.375rem',
              backgroundColor: '#374151',
              color: historyIndex <= 0 ? '#6B7280' : 'white',
              border: 'none',
              cursor: historyIndex <= 0 ? 'not-allowed' : 'pointer'
            }}
            title='Desfazer (Ctrl+Z)'
            data-testid='undo-btn'
          >
            <Undo2 size={18} />
          </button>

          <button
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            style={{
              padding: '0.5rem',
              borderRadius: '0.375rem',
              backgroundColor: '#374151',
              color: historyIndex >= history.length - 1 ? '#6B7280' : 'white',
              border: 'none',
              cursor: historyIndex >= history.length - 1 ? 'not-allowed' : 'pointer'
            }}
            title='Refazer (Ctrl+Y)'
            data-testid='redo-btn'
          >
            <Redo2 size={18} />
          </button>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          {/* Zoom */}
          <button onClick={handleZoomOut} style={{ padding: '0.5rem', borderRadius: '0.375rem', backgroundColor: '#374151', color: 'white', border: 'none', cursor: 'pointer' }}>
            <ZoomOut size={18} />
          </button>
          <span style={{ color: 'white', fontSize: '0.875rem', minWidth: '45px', textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
          <button onClick={handleZoomIn} style={{ padding: '0.5rem', borderRadius: '0.375rem', backgroundColor: '#374151', color: 'white', border: 'none', cursor: 'pointer' }}>
            <ZoomIn size={18} />
          </button>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          {/* Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sun size={16} color='white' />
            <input
              type='range'
              min='50'
              max='150'
              value={brightness}
              onChange={(e) => setBrightness(e.target.value)}
              style={{ width: '80px' }}
              title='Brilho'
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Contrast size={16} color='white' />
            <input
              type='range'
              min='50'
              max='150'
              value={contrast}
              onChange={(e) => setContrast(e.target.value)}
              style={{ width: '80px' }}
              title='Contraste'
            />
          </div>

          <div style={{ height: '32px', width: '1px', backgroundColor: '#4B5563' }} />

          <button
            onClick={handleClear}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.375rem',
              backgroundColor: '#DC2626',
              color: 'white',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.875rem',
              fontWeight: '600'
            }}
            data-testid='clear-annotations-btn'
          >
            <Eraser size={16} />
            Limpar
          </button>
        </div>
      </div>

      {/* Canvas Container */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          overflow: 'auto',
          marginBottom: '0.5rem'
        }}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => setIsDrawing(false)}
          onTouchStart={handleMouseDown}
          onTouchMove={handleMouseMove}
          onTouchEnd={handleMouseUp}
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            cursor: 'crosshair',
            border: '2px solid #374151',
            transform: `scale(${zoom})`,
            transformOrigin: 'center center'
          }}
          data-testid='photo-canvas'
        />
      </div>

      {/* Text Input Modal */}
      {showTextInput && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          backgroundColor: '#1F2937',
          padding: '1.5rem',
          borderRadius: '0.75rem',
          boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
          zIndex: 1001
        }}>
          <h4 style={{ color: 'white', marginBottom: '1rem', fontSize: '1rem' }}>
            {selectedTool === 'number' ? `Adicionar Número ${numberCounter}` : 'Adicionar Texto'}
          </h4>
          {selectedTool === 'text' && (
            <input
              type='text'
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder='Digite o texto...'
              autoFocus
              className='input-field'
              style={{ marginBottom: '1rem', backgroundColor: '#374151', color: 'white', border: '1px solid #4B5563' }}
              onKeyPress={(e) => e.key === 'Enter' && handleTextSubmit()}
            />
          )}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => {
                setShowTextInput(false);
                setTextInput('');
                setTextPosition(null);
              }}
              className='btn-secondary'
              style={{ flex: 1 }}
            >
              Cancelar
            </button>
            <button
              onClick={handleTextSubmit}
              className='btn-primary'
              style={{ flex: 1 }}
              disabled={selectedTool === 'text' && !textInput.trim()}
            >
              <Check size={16} />
              Adicionar
            </button>
          </div>
        </div>
      )}

      {/* Save Button */}
      <button
        onClick={handleSave}
        className='btn-primary'
        style={{ maxWidth: '400px', margin: '0 auto' }}
        data-testid='save-edited-photo-btn'
      >
        <Check size={20} />
        Salvar Edição
      </button>
    </div>
  );
}
