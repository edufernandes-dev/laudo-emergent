import { useState, useRef, useEffect } from 'react';
import { X, Pencil, Square, Circle, ArrowRight, Eraser, Check, Minus, Type, Hash, Undo2, Redo2, ZoomIn, ZoomOut, Sun, Contrast } from 'lucide-react';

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
  { name: 'polygon', icon: Pencil, label: 'Polígono' },
  { name: 'text', icon: Type, label: 'Texto' },
  { name: 'number', icon: Hash, label: 'Número' }
];

const LINE_WIDTHS = [
  { name: 'Fina', value: 2 },
  { name: 'Média', value: 4 },
  { name: 'Grossa', value: 6 }
];

export default function PhotoEditor({ imageData, onSave, onClose }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [ctx, setCtx] = useState(null);
  const [selectedTool, setSelectedTool] = useState('arrow');
  const [selectedColor, setSelectedColor] = useState('#DC2626');
  const [lineWidth, setLineWidth] = useState(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [annotations, setAnnotations] = useState([]);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [image, setImage] = useState(null);
  const [polygonPoints, setPolygonPoints] = useState([]);
  const [textInput, setTextInput] = useState('');
  const [textPosition, setTextPosition] = useState(null);
  const [numberCounter, setNumberCounter] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [lastPanPoint, setLastPanPoint] = useState({ x: 0, y: 0 });
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    setCtx(context);

    // Load image
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      context.drawImage(img, 0, 0);
      setImage(img);
    };
    img.src = `data:image/jpeg;base64,${imageData}`;
  }, [imageData]);

  const redrawCanvas = () => {
    if (!ctx || !image) return;
    
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    ctx.drawImage(image, 0, 0);
    
    annotations.forEach(annotation => {
      drawShape(annotation);
    });
  };

  const drawShape = (annotation) => {
    if (!ctx) return;

    ctx.strokeStyle = annotation.color;
    ctx.fillStyle = annotation.color + '30'; // 30% opacity for fill
    ctx.lineWidth = 4;

    const { startX, startY, endX, endY, tool } = annotation;

    if (tool === 'rectangle') {
      ctx.strokeRect(startX, startY, endX - startX, endY - startY);
    } else if (tool === 'circle') {
      const radius = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));
      ctx.beginPath();
      ctx.arc(startX, startY, radius, 0, 2 * Math.PI);
      ctx.stroke();
    } else if (tool === 'arrow') {
      drawArrow(startX, startY, endX, endY, annotation.color);
    }
  };

  const drawArrow = (fromX, fromY, toX, toY, color) => {
    if (!ctx) return;

    const headLength = 20;
    const angle = Math.atan2(toY - fromY, toX - fromX);

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 4;

    // Draw line
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    // Draw arrow head
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(
      toX - headLength * Math.cos(angle - Math.PI / 6),
      toY - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      toX - headLength * Math.cos(angle + Math.PI / 6),
      toY - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
  };

  const getMousePos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handleMouseDown = (e) => {
    const pos = getMousePos(e);
    setStartPos(pos);
    setIsDrawing(true);
  };

  const handleMouseMove = (e) => {
    if (!isDrawing) return;

    const pos = getMousePos(e);
    redrawCanvas();

    // Draw preview
    drawShape({
      startX: startPos.x,
      startY: startPos.y,
      endX: pos.x,
      endY: pos.y,
      tool: selectedTool,
      color: selectedColor
    });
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
      color: selectedColor
    };

    setAnnotations([...annotations, newAnnotation]);
    setIsDrawing(false);
    redrawCanvas();
  };

  const handleClear = () => {
    setAnnotations([]);
    if (ctx && image) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      ctx.drawImage(image, 0, 0);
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
      backgroundColor: 'rgba(0, 0, 0, 0.9)',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      padding: '1rem'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem',
        color: 'white'
      }}>
        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600' }}>Editar Foto</h3>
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
        backgroundColor: '#111827',
        borderRadius: '0.75rem',
        padding: '1rem',
        marginBottom: '1rem',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        alignItems: 'center'
      }}>
        {/* Tools */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {TOOLS.map(tool => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.name}
                onClick={() => setSelectedTool(tool.name)}
                style={{
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  border: selectedTool === tool.name ? '2px solid #2563EB' : '2px solid transparent',
                  backgroundColor: selectedTool === tool.name ? '#1E40AF' : '#374151',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.25rem',
                  minWidth: '60px'
                }}
                data-testid={`tool-${tool.name}`}
              >
                <Icon size={20} />
                <span style={{ fontSize: '0.75rem' }}>{tool.label}</span>
              </button>
            );
          })}
        </div>

        {/* Colors */}
        <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
          {COLORS.map(color => (
            <button
              key={color.value}
              onClick={() => setSelectedColor(color.value)}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                border: selectedColor === color.value ? '3px solid white' : '3px solid transparent',
                backgroundColor: color.value,
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
              }}
              title={color.name}
              data-testid={`color-${color.name.toLowerCase()}`}
            />
          ))}
        </div>

        {/* Actions */}
        <button
          onClick={handleClear}
          className='btn-secondary'
          style={{ marginLeft: '1rem', padding: '0.75rem 1.5rem', width: 'auto' }}
          data-testid='clear-annotations-btn'
        >
          <Eraser size={20} />
          Limpar
        </button>
      </div>

      {/* Canvas Container */}
      <div style={{
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'auto',
        marginBottom: '1rem'
      }}>
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => setIsDrawing(false)}
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            cursor: 'crosshair',
            border: '2px solid #374151'
          }}
          data-testid='photo-canvas'
        />
      </div>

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
