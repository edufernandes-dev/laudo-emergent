import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FileText, Plus, Edit, Trash2, ArrowLeft, Check } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Templates() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    prefacio: '',
    objetivo: '',
    consideracoes_gerais: '',
    diretrizes: '',
    consideracoes_finais: '',
    is_default: false
  });

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const response = await axios.get(`${API}/templates`);
      setTemplates(response.data);
    } catch (error) {
      console.error('Erro ao carregar templates:', error);
      toast.error('Erro ao carregar templates');
    } finally {
      setLoading(false);
    }
  };

  const initDefaultTemplate = async () => {
    try {
      await axios.post(`${API}/templates/init-default`);
      toast.success('Template padrão criado!');
      loadTemplates();
    } catch (error) {
      console.error('Erro ao criar template padrão:', error);
      toast.error('Erro ao criar template padrão');
    }
  };

  const saveTemplate = async () => {
    try {
      if (editing) {
        await axios.put(`${API}/templates/${editing}`, formData);
        toast.success('Template atualizado!');
      } else {
        await axios.post(`${API}/templates`, formData);
        toast.success('Template criado!');
      }
      setEditing(null);
      setFormData({
        name: '',
        prefacio: '',
        objetivo: '',
        consideracoes_gerais: '',
        diretrizes: '',
        consideracoes_finais: '',
        is_default: false
      });
      loadTemplates();
    } catch (error) {
      console.error('Erro ao salvar template:', error);
      toast.error('Erro ao salvar template');
    }
  };

  const deleteTemplate = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este template?')) return;

    try {
      await axios.delete(`${API}/templates/${id}`);
      toast.success('Template excluído!');
      loadTemplates();
    } catch (error) {
      console.error('Erro ao excluir template:', error);
      toast.error('Erro ao excluir template');
    }
  };

  const startEdit = (template) => {
    setEditing(template.id);
    setFormData({
      name: template.name,
      prefacio: template.prefacio,
      objetivo: template.objetivo,
      consideracoes_gerais: template.consideracoes_gerais,
      diretrizes: template.diretrizes,
      consideracoes_finais: template.consideracoes_finais,
      is_default: template.is_default
    });
  };

  const cancelEdit = () => {
    setEditing(null);
    setFormData({
      name: '',
      prefacio: '',
      objetivo: '',
      consideracoes_gerais: '',
      diretrizes: '',
      consideracoes_finais: '',
      is_default: false
    });
  };

  return (
    <div className='container-app'>
      <div style={{ marginBottom: '2rem' }}>
        <button
          onClick={() => navigate('/')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#6B7280',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '0.875rem',
            marginBottom: '1rem'
          }}
          data-testid='back-to-home-btn'
        >
          <ArrowLeft size={16} />
          Voltar
        </button>

        <h1 style={{ fontSize: '1.875rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>
          Templates de Texto
        </h1>
        <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
          Gerencie os textos institucionais dos laudos
        </p>
      </div>

      {loading ? (
        <div className='card' style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: '#6B7280' }}>Carregando...</p>
        </div>
      ) : (
        <>
          {templates.length === 0 && (
            <div className='card' style={{ textAlign: 'center', padding: '2rem', marginBottom: '1rem' }}>
              <FileText size={48} color='#D1D5DB' style={{ margin: '0 auto 1rem' }} />
              <p style={{ color: '#6B7280', marginBottom: '1rem' }}>Nenhum template criado</p>
              <button onClick={initDefaultTemplate} className='btn-primary' style={{ maxWidth: '300px', margin: '0 auto' }}>
                Criar Template Padrão
              </button>
            </div>
          )}

          {/* Form */}
          <div className='card' style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827', marginBottom: '1.5rem' }}>
              {editing ? 'Editar Template' : 'Novo Template'}
            </h2>

            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Nome do Template</label>
              <input
                type='text'
                className='input-field'
                placeholder='Ex: Template Padrão'
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                data-testid='template-name-input'
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Prefácio</label>
              <textarea
                className='textarea-field'
                placeholder='Texto do prefácio...'
                value={formData.prefacio}
                onChange={(e) => setFormData({ ...formData, prefacio: e.target.value })}
                data-testid='template-prefacio-input'
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Objetivo</label>
              <textarea
                className='textarea-field'
                placeholder='Texto do objetivo...'
                value={formData.objetivo}
                onChange={(e) => setFormData({ ...formData, objetivo: e.target.value })}
                data-testid='template-objetivo-input'
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Considerações Gerais</label>
              <textarea
                className='textarea-field'
                placeholder='Texto das considerações gerais...'
                value={formData.consideracoes_gerais}
                onChange={(e) => setFormData({ ...formData, consideracoes_gerais: e.target.value })}
                data-testid='template-consideracoes-input'
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Diretrizes e Procedimentos</label>
              <textarea
                className='textarea-field'
                placeholder='Texto das diretrizes...'
                value={formData.diretrizes}
                onChange={(e) => setFormData({ ...formData, diretrizes: e.target.value })}
                data-testid='template-diretrizes-input'
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Considerações Finais</label>
              <textarea
                className='textarea-field'
                placeholder='Texto das considerações finais...'
                value={formData.consideracoes_finais}
                onChange={(e) => setFormData({ ...formData, consideracoes_finais: e.target.value })}
                data-testid='template-finais-input'
              />
            </div>

            <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type='checkbox'
                id='is-default'
                checked={formData.is_default}
                onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                data-testid='template-default-checkbox'
              />
              <label htmlFor='is-default' style={{ color: '#374151', fontSize: '0.875rem', cursor: 'pointer' }}>
                Definir como template padrão
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: editing ? '1fr 1fr' : '1fr', gap: '0.75rem' }}>
              {editing && (
                <button onClick={cancelEdit} className='btn-secondary' data-testid='cancel-edit-btn'>
                  Cancelar
                </button>
              )}
              <button onClick={saveTemplate} className='btn-primary' data-testid='save-template-btn'>
                <Check size={20} />
                {editing ? 'Atualizar' : 'Criar'} Template
              </button>
            </div>
          </div>

          {/* Templates List */}
          {templates.length > 0 && (
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', marginBottom: '1rem' }}>
                Templates Salvos
              </h2>
              {templates.map((template) => (
                <div key={template.id} className='card' data-testid={`template-item-${template.id}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '0.5rem' }}>
                        {template.name}
                        {template.is_default && (
                          <span style={{
                            marginLeft: '0.5rem',
                            padding: '0.25rem 0.5rem',
                            backgroundColor: '#10B981',
                            color: 'white',
                            borderRadius: '0.25rem',
                            fontSize: '0.75rem',
                            fontWeight: '600'
                          }}>
                            PADRÃO
                          </span>
                        )}
                      </h3>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <button
                      onClick={() => startEdit(template)}
                      className='btn-outline'
                      style={{ fontSize: '0.875rem', padding: '0.75rem' }}
                      data-testid={`edit-template-${template.id}`}
                    >
                      <Edit size={16} />
                      Editar
                    </button>
                    <button
                      onClick={() => deleteTemplate(template.id)}
                      className='btn-danger'
                      data-testid={`delete-template-${template.id}`}
                    >
                      <Trash2 size={16} />
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
