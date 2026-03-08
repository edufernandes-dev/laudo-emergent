import { useState } from 'react';
import { Check, X, Plus, BookOpen } from 'lucide-react';

const DEFAULT_OBSERVATIONS = [
  'Fissura vertical de aproximadamente ____ cm',
  'Fissura horizontal visível na estrutura',
  'Umidade ascendente identificada',
  'Desplacamento de reboco',
  'Trinca estrutural',
  'Infiltração no teto',
  'Desgaste da pintura externa',
  'Muro com inclinação aparente',
  'Fissuras em múltiplas direções',
  'Deterioração de acabamento',
  'Patologia por umidade',
  'Sinais de recalque diferencial',
  'Desagregação de material',
  'Elementos estruturais expostos',
  'Sem patologias aparentes'
];

export default function ObservationsLibrary({ onSelect, currentValue }) {
  const [showLibrary, setShowLibrary] = useState(false);
  const [customObservations, setCustomObservations] = useState([]);
  const [newObservation, setNewObservation] = useState('');

  const allObservations = [...DEFAULT_OBSERVATIONS, ...customObservations];

  const handleSelect = (obs) => {
    onSelect(obs);
    setShowLibrary(false);
  };

  const handleAddCustom = () => {
    if (newObservation.trim()) {
      setCustomObservations([...customObservations, newObservation.trim()]);
      setNewObservation('');
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        type='button'
        onClick={() => setShowLibrary(!showLibrary)}
        style={{
          padding: '0.75rem',
          borderRadius: '0.5rem',
          border: '2px solid #2563EB',
          backgroundColor: 'white',
          color: '#2563EB',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontWeight: '600',
          fontSize: '0.875rem',
          width: '100%',
          marginBottom: '0.5rem'
        }}
        data-testid='open-observations-library'
      >
        <BookOpen size={18} />
        Biblioteca de Observações
      </button>

      {showLibrary && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          backgroundColor: 'white',
          border: '2px solid #E5E7EB',
          borderRadius: '0.75rem',
          padding: '1rem',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          zIndex: 100,
          maxHeight: '400px',
          overflowY: 'auto'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '600', color: '#111827' }}>
              Selecione uma observação
            </h4>
            <button
              onClick={() => setShowLibrary(false)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0.25rem',
                color: '#6B7280'
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Add Custom */}
          <div style={{ marginBottom: '1rem', padding: '0.75rem', backgroundColor: '#F9FAFB', borderRadius: '0.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
              Adicionar observação personalizada
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type='text'
                value={newObservation}
                onChange={(e) => setNewObservation(e.target.value)}
                placeholder='Digite a observação...'
                className='input-field'
                style={{ flex: 1 }}
                onKeyPress={(e) => e.key === 'Enter' && handleAddCustom()}
              />
              <button
                onClick={handleAddCustom}
                style={{
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  backgroundColor: '#2563EB',
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Plus size={18} />
              </button>
            </div>
          </div>

          {/* List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {allObservations.map((obs, index) => (
              <button
                key={index}
                onClick={() => handleSelect(obs)}
                style={{
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #E5E7EB',
                  backgroundColor: currentValue === obs ? '#EFF6FF' : 'white',
                  color: '#374151',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: '0.875rem',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F3F4F6'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = currentValue === obs ? '#EFF6FF' : 'white'}
                data-testid={`obs-item-${index}`}
              >
                {obs}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
