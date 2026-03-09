import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FileText, Plus, Trash2, Eye, Calendar, Settings, Download } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Home() {
  const navigate = useNavigate();
  const [laudos, setLaudos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');

  useEffect(() => {
    loadLaudos();
  }, []);

  const loadLaudos = async () => {
    try {
      const response = await axios.get(`${API}/laudos`);
      setLaudos(response.data);
    } catch (error) {
      console.error('Erro ao carregar laudos:', error);
      toast.error('Erro ao carregar laudos');
    } finally {
      setLoading(false);
    }
  };

  const deleteLaudo = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este laudo?')) return;

    try {
      await axios.delete(`${API}/laudos/${id}`);
      toast.success('Laudo excluído com sucesso');
      loadLaudos();
    } catch (error) {
      console.error('Erro ao excluir laudo:', error);
      toast.error('Erro ao excluir laudo');
    }
  };

  const generatePDF = async (id) => {
    try {
      const response = await axios.post(`${API}/laudos/${id}/generate-pdf`, {}, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `laudo_${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('PDF gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      toast.error('Erro ao gerar PDF');
    }
  };

  const generateDOCX = async (id) => {
    try {
      const response = await axios.post(`${API}/laudos/${id}/generate-docx`, {}, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `laudo_${id}.docx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('DOCX gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar DOCX:', error);
      toast.error('Erro ao gerar DOCX');
    }
  };

  const filteredLaudos = laudos.filter(laudo => {
    const matchesSearch = !searchTerm || 
      laudo.imovel_motivo?.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      laudo.contratante?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDate = !filterDate || laudo.data_vistoria === filterDate;
    
    return matchesSearch && matchesDate;
  });

  return (
    <div className='container-app'>
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <FileText size={40} color='#2563EB' />
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: '1.875rem', fontWeight: '700', color: '#111827', margin: 0 }}>
              Laudos de Vistoria
            </h1>
            <p style={{ color: '#6B7280', fontSize: '0.875rem', margin: 0 }}>
              Gerador de laudos cautelares de vizinhança
            </p>
          </div>
          <button
            onClick={() => navigate('/templates')}
            style={{
              padding: '0.75rem 1.5rem',
              borderRadius: '0.5rem',
              border: '2px solid #2563EB',
              backgroundColor: 'white',
              color: '#2563EB',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: '600',
              fontSize: '0.875rem'
            }}
            data-testid='templates-btn'
            title='Gerenciar Templates'
          >
            <Settings size={20} />
            <span>Templates</span>
          </button>
        </div>

        <button
          onClick={() => navigate('/create')}
          className='btn-primary'
          data-testid='create-laudo-btn'
        >
          <Plus size={20} />
          Criar Novo Laudo
        </button>

        {/* Search and Filters */}
        {laudos.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1rem' }}>
            <input
              type='text'
              placeholder='Buscar por endereço ou contratante...'
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className='input-field'
              data-testid='search-input'
            />
            <input
              type='date'
              placeholder='Filtrar por data'
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className='input-field'
              data-testid='filter-date-input'
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className='card' style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: '#6B7280' }}>Carregando...</p>
        </div>
      ) : laudos.length === 0 ? (
        <div className='card' style={{ textAlign: 'center', padding: '3rem' }}>
          <FileText size={48} color='#D1D5DB' style={{ margin: '0 auto 1rem' }} />
          <p style={{ color: '#6B7280', fontSize: '1rem' }}>Nenhum laudo criado ainda</p>
          <p style={{ color: '#9CA3AF', fontSize: '0.875rem' }}>Clique em "Criar Novo Laudo" para começar</p>
        </div>
      ) : (
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', marginBottom: '1rem' }}>
            Laudos Salvos {filteredLaudos.length !== laudos.length && `(${filteredLaudos.length} de ${laudos.length})`}
          </h2>
          {filteredLaudos.length === 0 ? (
            <div className='card' style={{ textAlign: 'center', padding: '2rem' }}>
              <p style={{ color: '#6B7280' }}>Nenhum laudo encontrado com os filtros aplicados</p>
            </div>
          ) : (
            filteredLaudos.map((laudo) => (
            <div key={laudo.id} className='card' data-testid={`laudo-item-${laudo.id}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '0.5rem' }}>
                    {laudo.imovel_motivo?.address || 'Sem endereço'}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#6B7280', fontSize: '0.875rem' }}>
                    <Calendar size={16} />
                    <span>{laudo.data_vistoria || 'Data não informada'}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem' }}>
                <button
                  onClick={() => navigate(`/edit/${laudo.id}`)}
                  className='btn-outline'
                  style={{ fontSize: '0.875rem', padding: '0.75rem' }}
                  data-testid={`edit-laudo-${laudo.id}`}
                >
                  <Eye size={16} />
                  Editar
                </button>
                <button
                  onClick={() => generatePDF(laudo.id)}
                  className='btn-primary'
                  style={{ fontSize: '0.875rem', padding: '0.75rem' }}
                  data-testid={`generate-pdf-${laudo.id}`}
                >
                  <FileText size={16} />
                  PDF
                </button>
                <button
                  onClick={() => generateDOCX(laudo.id)}
                  style={{
                    fontSize: '0.875rem',
                    padding: '0.75rem',
                    borderRadius: '0.5rem',
                    backgroundColor: '#10B981',
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.25rem',
                    fontWeight: '600'
                  }}
                  data-testid={`generate-docx-${laudo.id}`}
                >
                  <Download size={16} />
                  Word
                </button>
                <button
                  onClick={() => deleteLaudo(laudo.id)}
                  className='btn-danger'
                  data-testid={`delete-laudo-${laudo.id}`}
                >
                  <Trash2 size={16} />
                  Excluir
                </button>
              </div>
            </div>
          ))
          )}
        </div>
      )}
    </div>
  );
}
