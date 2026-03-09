import { useState } from 'react';
import { Camera, Upload, X, Edit } from 'lucide-react';
import { toast } from 'sonner';
import PhotoEditorInteractive from './PhotoEditorInteractive';
import ObservationsLibrary from './ObservationsLibrary';

export default function PhotoUpload({ photos, onChange }) {
  const [editingIndex, setEditingIndex] = useState(null);
  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        toast.error('Apenas imagens são permitidas');
        continue;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target.result.split(',')[1];
        const newPhoto = {
          image_data: base64,
          title: '',
          observations: ''
        };
        onChange([...photos, newPhoto]);
      };
      reader.readAsDataURL(file);
    }
    
    e.target.value = '';
  };

  const updatePhoto = (index, field, value) => {
    const updatedPhotos = [...photos];
    updatedPhotos[index] = {
      ...updatedPhotos[index],
      [field]: value
    };
    onChange(updatedPhotos);
  };

  const deletePhoto = (index) => {
    const updatedPhotos = photos.filter((_, i) => i !== index);
    onChange(updatedPhotos);
  };

  const handleEditSave = (editedImageData) => {
    const updatedPhotos = [...photos];
    updatedPhotos[editingIndex] = {
      ...updatedPhotos[editingIndex],
      image_data: editedImageData
    };
    onChange(updatedPhotos);
    setEditingIndex(null);
    toast.success('Foto editada com sucesso!');
  };

  return (
    <div>
      {editingIndex !== null && (
        <PhotoEditorInteractive
          imageData={photos[editingIndex].image_data}
          onSave={handleEditSave}
          onClose={() => setEditingIndex(null)}
        />
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <label className='btn-primary' style={{ cursor: 'pointer' }} data-testid='camera-upload-btn'>
          <Camera size={20} />
          Tirar Foto
          <input
            type='file'
            accept='image/*'
            capture='environment'
            multiple
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
        </label>
        
        <label className='btn-outline' style={{ cursor: 'pointer' }} data-testid='gallery-upload-btn'>
          <Upload size={20} />
          Galeria
          <input
            type='file'
            accept='image/*'
            multiple
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {photos.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '3rem 1rem', 
          border: '2px dashed #D1D5DB', 
          borderRadius: '0.75rem',
          backgroundColor: '#F9FAFB'
        }}>
          <Camera size={48} color='#D1D5DB' style={{ margin: '0 auto 1rem' }} />
          <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>Nenhuma foto adicionada</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {photos.map((photo, index) => (
            <div key={index} style={{ border: '1px solid #E5E7EB', borderRadius: '0.75rem', overflow: 'hidden' }} data-testid={`photo-item-${index}`}>
              <div className='photo-preview'>
                <img src={`data:image/jpeg;base64,${photo.image_data}`} alt={photo.title || 'Foto'} />
                <button
                  onClick={() => deletePhoto(index)}
                  className='delete-btn'
                  data-testid={`delete-photo-${index}`}
                >
                  <X size={16} />
                </button>
              </div>
              <div style={{ padding: '1rem' }}>
                <div style={{ marginBottom: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => setEditingIndex(index)}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      backgroundColor: '#2563EB',
                      color: 'white',
                      border: 'none',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      fontWeight: '600',
                      fontSize: '0.875rem'
                    }}
                    data-testid={`edit-photo-${index}`}
                  >
                    <Edit size={16} />
                    Editar Foto
                  </button>
                </div>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label className='label'>Título da Imagem</label>
                  <input
                    type='text'
                    className='input-field'
                    placeholder='Ex: Vista frontal do imóvel'
                    value={photo.title}
                    onChange={(e) => updatePhoto(index, 'title', e.target.value)}
                    data-testid={`photo-title-${index}`}
                  />
                </div>
                <div>
                  <label className='label'>Observações</label>
                  <ObservationsLibrary
                    currentValue={photo.observations}
                    onSelect={(obs) => updatePhoto(index, 'observations', obs)}
                  />
                  <textarea
                    className='textarea-field'
                    placeholder='Descreva o que aparece na foto...'
                    value={photo.observations}
                    onChange={(e) => updatePhoto(index, 'observations', e.target.value)}
                    data-testid={`photo-observations-${index}`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
