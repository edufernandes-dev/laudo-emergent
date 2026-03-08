import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

export default function PhotoGallery({ photos, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const allPhotos = photos.flatMap(section => 
    section.photos.map(photo => ({
      ...photo,
      sectionName: section.name
    }))
  );

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : allPhotos.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < allPhotos.length - 1 ? prev + 1 : 0));
  };

  if (allPhotos.length === 0) {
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
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <p>Nenhuma foto adicionada ainda</p>
          <button onClick={onClose} className='btn-primary' style={{ marginTop: '1rem' }}>
            Fechar
          </button>
        </div>
      </div>
    );
  }

  const currentPhoto = allPhotos[currentIndex];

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
        <div>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600' }}>Galeria de Fotos</h3>
          <p style={{ margin: 0, fontSize: '0.875rem', color: '#9CA3AF' }}>
            {currentIndex + 1} de {allPhotos.length} - {currentPhoto.sectionName}
          </p>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            padding: '0.5rem'
          }}
          data-testid='close-gallery-btn'
        >
          <X size={28} />
        </button>
      </div>

      {/* Image */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        marginBottom: '1rem'
      }}>
        <button
          onClick={handlePrevious}
          style={{
            position: 'absolute',
            left: '1rem',
            background: 'rgba(255, 255, 255, 0.2)',
            border: 'none',
            borderRadius: '50%',
            width: '3rem',
            height: '3rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'white'
          }}
          data-testid='prev-photo-btn'
        >
          <ChevronLeft size={32} />
        </button>

        <img
          src={`data:image/jpeg;base64,${currentPhoto.image_data}`}
          alt={currentPhoto.title}
          style={{
            maxWidth: '90%',
            maxHeight: '100%',
            objectFit: 'contain',
            border: '2px solid #374151',
            borderRadius: '0.5rem'
          }}
        />

        <button
          onClick={handleNext}
          style={{
            position: 'absolute',
            right: '1rem',
            background: 'rgba(255, 255, 255, 0.2)',
            border: 'none',
            borderRadius: '50%',
            width: '3rem',
            height: '3rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'white'
          }}
          data-testid='next-photo-btn'
        >
          <ChevronRight size={32} />
        </button>
      </div>

      {/* Info */}
      <div style={{
        backgroundColor: '#1F2937',
        borderRadius: '0.75rem',
        padding: '1rem',
        color: 'white'
      }}>
        <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', fontWeight: '600' }}>
          {currentPhoto.title || 'Sem título'}
        </h4>
        <p style={{ margin: 0, fontSize: '0.875rem', color: '#D1D5DB' }}>
          {currentPhoto.observations || 'Sem observações'}
        </p>
      </div>

      {/* Thumbnails */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        overflowX: 'auto',
        padding: '1rem 0',
        marginTop: '1rem'
      }}>
        {allPhotos.map((photo, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            style={{
              border: currentIndex === index ? '3px solid #2563EB' : '2px solid transparent',
              borderRadius: '0.5rem',
              padding: 0,
              cursor: 'pointer',
              flexShrink: 0,
              background: 'none'
            }}
          >
            <img
              src={`data:image/jpeg;base64,${photo.image_data}`}
              alt={photo.title}
              style={{
                width: '80px',
                height: '60px',
                objectFit: 'cover',
                borderRadius: '0.375rem'
              }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
