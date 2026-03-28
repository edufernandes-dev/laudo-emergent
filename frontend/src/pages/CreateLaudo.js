import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, ArrowRight, Save, Camera, X, Check, Copy, Download, FileText, Image, PenTool } from 'lucide-react';
import { toast } from 'sonner';
import StepIndicator from '@/components/StepIndicator';
import PhotoUpload from '@/components/PhotoUpload';
import PhotoGallery from '@/components/PhotoGallery';
import SignaturePad from '@/components/SignaturePad';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const STEPS = [
  { id: 1, label: 'Dados do Laudo' },
  { id: 2, label: 'Imóvel Motivo' },
  { id: 3, label: 'Fotos Localização' },
  { id: 4, label: 'Confrontantes' },
  { id: 5, label: 'Finalizar' }
];

export default function CreateLaudo() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [currentStep, setCurrentStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    contratante: { name: '', cnpj: '', address: '' },
    contratada: { name: '', address: '', responsible_name: '', crea: '' },
    imovel_motivo: { address: '', tipologia: '', padrao_construtivo: '', situacao_atual: '', finalidade_obra: '' },
    localization_photos: [],
    confrontantes: [],
    data_vistoria: new Date().toISOString().split('T')[0],
    signature: null
  });

  const [numConfrontantes, setNumConfrontantes] = useState(1);
  const [currentConfrontante, setCurrentConfrontante] = useState(0);
  const [autoSaveTimeout, setAutoSaveTimeout] = useState(null);
  const [lastSaved, setLastSaved] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showSignaturePad, setShowSignaturePad] = useState(false);

  useEffect(() => {
    if (id) {
      loadLaudo();
    }
  }, [id]);

  // Auto-save effect
  useEffect(() => {
    if (!id || !formData.contratante.name) return; // Only auto-save existing laudos with some data

    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }

    const timeout = setTimeout(async () => {
      await autoSave();
    }, 3000); // Save 3 seconds after last change

    setAutoSaveTimeout(timeout);

    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [formData]);

  const loadLaudo = async () => {
    try {
      const response = await axios.get(`${API}/laudos/${id}`);
      setFormData(response.data);
      setNumConfrontantes(response.data.confrontantes.length || 1);
    } catch (error) {
      console.error('Erro ao carregar laudo:', error);
      toast.error('Erro ao carregar laudo');
    }
  };

  const saveLaudo = async () => {
    setSaving(true);
    try {
      if (id) {
        await axios.put(`${API}/laudos/${id}`, formData);
        toast.success('Laudo atualizado com sucesso!');
      } else {
        const response = await axios.post(`${API}/laudos`, formData);
        toast.success('Laudo criado com sucesso!');
        navigate(`/edit/${response.data.id}`);
      }
      setLastSaved(new Date());
    } catch (error) {
      console.error('Erro ao salvar laudo:', error);
      toast.error('Erro ao salvar laudo');
    } finally {
      setSaving(false);
    }
  };

  const autoSave = async () => {
    if (!id || isSaving) return;
    
    setIsSaving(true);
    try {
      await axios.put(`${API}/laudos/${id}`, formData);
      setLastSaved(new Date());
    } catch (error) {
      console.error('Erro no auto-save:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const updateFormData = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const updateNestedData = (parent, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  const handleConfrontanteCountChange = (count) => {
    const newCount = parseInt(count) || 1;
    setNumConfrontantes(newCount);
    
    const newConfrontantes = [...formData.confrontantes];
    while (newConfrontantes.length < newCount) {
      newConfrontantes.push({
        name: '',
        address: '',
        cnpj: '',
        contact: '',
        tipologia: '',
        ocupacao: '',
        padrao_construtivo: '',
        condicoes_observadas: '',
        position: 'direita',
        photos: []
      });
    }
    while (newConfrontantes.length > newCount) {
      newConfrontantes.pop();
    }
    
    updateFormData('confrontantes', newConfrontantes);
  };

  const updateConfrontante = (index, field, value) => {
    const newConfrontantes = [...formData.confrontantes];
    newConfrontantes[index] = {
      ...newConfrontantes[index],
      [field]: value
    };
    updateFormData('confrontantes', newConfrontantes);
  };

  const copyConfrontante = (sourceIndex) => {
    if (currentConfrontante >= formData.confrontantes.length - 1) {
      toast.error('Não há próximo confrontante para copiar');
      return;
    }

    const source = formData.confrontantes[sourceIndex];
    const targetIndex = currentConfrontante + 1;
    
    const newConfrontantes = [...formData.confrontantes];
    newConfrontantes[targetIndex] = {
      ...source,
      name: '',
      address: '',
      photos: []
    };
    
    updateFormData('confrontantes', newConfrontantes);
    setCurrentConfrontante(targetIndex);
    toast.success('Dados copiados para o próximo confrontante!');
  };

  const nextStep = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
      window.scrollTo(0, 0);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo(0, 0);
    }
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
          {id ? 'Editar Laudo' : 'Novo Laudo'}
        </h1>
        <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
          Preencha os dados do laudo passo a passo
          {id && lastSaved && (
            <span style={{ marginLeft: '0.5rem', color: '#10B981' }}>
              • Salvo {new Date(lastSaved).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          {isSaving && (
            <span style={{ marginLeft: '0.5rem', color: '#F59E0B' }}>
              • Salvando...
            </span>
          )}
        </p>
      </div>

      <StepIndicator steps={STEPS} currentStep={currentStep} />

      <div className='card'>
        {currentStep === 1 && (
          <div data-testid='step-dados-laudo'>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#111827', marginBottom: '1.5rem' }}>
              Dados do Laudo
            </h2>

            <div style={{ marginBottom: '1.5rem' }}>
              <label className='label'>Data da Vistoria</label>
              <input
                type='date'
                className='input-field'
                value={formData.data_vistoria}
                onChange={(e) => updateFormData('data_vistoria', e.target.value)}
                data-testid='data-vistoria-input'
              />
            </div>

            <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#374151', marginBottom: '1rem' }}>
              Contratante
            </h3>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Nome/Razão Social</label>
              <input
                type='text'
                className='input-field'
                value={formData.contratante.name}
                onChange={(e) => updateNestedData('contratante', 'name', e.target.value)}
                data-testid='contratante-name-input'
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>CNPJ</label>
              <input
                type='text'
                className='input-field'
                value={formData.contratante.cnpj}
                onChange={(e) => updateNestedData('contratante', 'cnpj', e.target.value)}
                data-testid='contratante-cnpj-input'
              />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label className='label'>Endereço</label>
              <input
                type='text'
                className='input-field'
                value={formData.contratante.address}
                onChange={(e) => updateNestedData('contratante', 'address', e.target.value)}
                data-testid='contratante-address-input'
              />
            </div>

            <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#374151', marginBottom: '1rem' }}>
              Contratada
            </h3>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Empresa</label>
              <input
                type='text'
                className='input-field'
                value={formData.contratada.name}
                onChange={(e) => updateNestedData('contratada', 'name', e.target.value)}
                data-testid='contratada-name-input'
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Endereço</label>
              <input
                type='text'
                className='input-field'
                value={formData.contratada.address}
                onChange={(e) => updateNestedData('contratada', 'address', e.target.value)}
                data-testid='contratada-address-input'
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Responsável Técnico</label>
              <input
                type='text'
                className='input-field'
                value={formData.contratada.responsible_name}
                onChange={(e) => updateNestedData('contratada', 'responsible_name', e.target.value)}
                data-testid='responsible-name-input'
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>CREA</label>
              <input
                type='text'
                className='input-field'
                value={formData.contratada.crea}
                onChange={(e) => updateNestedData('contratada', 'crea', e.target.value)}
                data-testid='crea-input'
              />
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div data-testid='step-imovel-motivo'>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#111827', marginBottom: '1.5rem' }}>
              Imóvel Motivo do Laudo
            </h2>

            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Endereço</label>
              <input
                type='text'
                className='input-field'
                value={formData.imovel_motivo.address}
                onChange={(e) => updateNestedData('imovel_motivo', 'address', e.target.value)}
                data-testid='imovel-address-input'
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Tipologia</label>
              <input
                type='text'
                className='input-field'
                placeholder='Ex: Imóvel comercial'
                value={formData.imovel_motivo.tipologia}
                onChange={(e) => updateNestedData('imovel_motivo', 'tipologia', e.target.value)}
                data-testid='imovel-tipologia-input'
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Padrão Construtivo</label>
              <textarea
                className='textarea-field'
                placeholder='Ex: Estrutura em alvenaria, cobertura em telhas cerâmicas...'
                value={formData.imovel_motivo.padrao_construtivo}
                onChange={(e) => updateNestedData('imovel_motivo', 'padrao_construtivo', e.target.value)}
                data-testid='imovel-padrao-input'
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Situação Atual</label>
              <input
                type='text'
                className='input-field'
                placeholder='Ex: Desocupado'
                value={formData.imovel_motivo.situacao_atual}
                onChange={(e) => updateNestedData('imovel_motivo', 'situacao_atual', e.target.value)}
                data-testid='imovel-situacao-input'
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label className='label'>Finalidade da Obra</label>
              <input
                type='text'
                className='input-field'
                placeholder='Ex: Demolição total'
                value={formData.imovel_motivo.finalidade_obra}
                onChange={(e) => updateNestedData('imovel_motivo', 'finalidade_obra', e.target.value)}
                data-testid='imovel-finalidade-input'
              />
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div data-testid='step-fotos-localizacao'>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
              Fotos de Localização
            </h2>
            <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              Adicione fotos de localização do imóvel (mapa, vista frontal, laterais, etc.)
            </p>

            <PhotoUpload
              photos={formData.localization_photos}
              onChange={(photos) => updateFormData('localization_photos', photos)}
            />
          </div>
        )}

        {currentStep === 4 && (
          <div data-testid='step-confrontantes'>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
              Imóveis Confrontantes
            </h2>

            <div style={{ marginBottom: '2rem' }}>
              <label className='label'>Quantos imóveis confrontantes?</label>
              <input
                type='number'
                min='1'
                max='10'
                className='input-field'
                value={numConfrontantes}
                onChange={(e) => handleConfrontanteCountChange(e.target.value)}
                data-testid='num-confrontantes-input'
              />
            </div>

            {formData.confrontantes.length > 0 && (
              <>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', overflowX: 'auto' }}>
                  {formData.confrontantes.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentConfrontante(index)}
                      style={{
                        padding: '0.75rem 1.5rem',
                        borderRadius: '0.5rem',
                        border: currentConfrontante === index ? '2px solid #2563EB' : '2px solid #E5E7EB',
                        backgroundColor: currentConfrontante === index ? '#EFF6FF' : 'white',
                        color: currentConfrontante === index ? '#2563EB' : '#6B7280',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap'
                      }}
                      data-testid={`confrontante-tab-${index}`}
                    >
                      Confrontante {index + 1}
                    </button>
                  ))}
                </div>

                <div style={{ border: '2px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827', margin: 0 }}>
                      Confrontante {currentConfrontante + 1}
                    </h3>
                    {currentConfrontante < formData.confrontantes.length - 1 && (
                      <button
                        onClick={() => copyConfrontante(currentConfrontante)}
                        style={{
                          padding: '0.5rem 1rem',
                          borderRadius: '0.5rem',
                          border: '2px solid #10B981',
                          backgroundColor: 'white',
                          color: '#10B981',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          fontWeight: '600',
                          fontSize: '0.875rem'
                        }}
                        data-testid='copy-confrontante-btn'
                        title='Copiar dados para o próximo confrontante'
                      >
                        <Copy size={16} />
                        Copiar para próximo
                      </button>
                    )}
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label className='label'>Nome/Estabelecimento</label>
                    <input
                      type='text'
                      className='input-field'
                      value={formData.confrontantes[currentConfrontante]?.name || ''}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'name', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-name`}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label className='label'>Endereço</label>
                    <input
                      type='text'
                      className='input-field'
                      value={formData.confrontantes[currentConfrontante]?.address || ''}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'address', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-address`}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label className='label'>CNPJ (opcional)</label>
                    <input
                      type='text'
                      className='input-field'
                      value={formData.confrontantes[currentConfrontante]?.cnpj || ''}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'cnpj', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-cnpj`}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label className='label'>Contato (opcional)</label>
                    <input
                      type='text'
                      className='input-field'
                      value={formData.confrontantes[currentConfrontante]?.contact || ''}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'contact', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-contact`}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label className='label'>Posição do Imóvel</label>
                    <select
                      className='input-field'
                      value={formData.confrontantes[currentConfrontante]?.position || 'direita'}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'position', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-position`}
                    >
                      <option value='direita'>Direita</option>
                      <option value='esquerda'>Esquerda</option>
                      <option value='fundos'>Fundos</option>
                      <option value='frente'>Frente</option>
                    </select>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label className='label'>Tipologia</label>
                    <input
                      type='text'
                      className='input-field'
                      placeholder='Ex: Imóvel comercial'
                      value={formData.confrontantes[currentConfrontante]?.tipologia || ''}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'tipologia', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-tipologia`}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label className='label'>Ocupação</label>
                    <input
                      type='text'
                      className='input-field'
                      placeholder='Ex: Em funcionamento'
                      value={formData.confrontantes[currentConfrontante]?.ocupacao || ''}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'ocupacao', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-ocupacao`}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label className='label'>Padrão Construtivo</label>
                    <textarea
                      className='textarea-field'
                      placeholder='Ex: Estrutura metálica, cobertura em telhas...'
                      value={formData.confrontantes[currentConfrontante]?.padrao_construtivo || ''}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'padrao_construtivo', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-padrao`}
                    />
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label className='label'>Condições Observadas</label>
                    <textarea
                      className='textarea-field'
                      placeholder='Descreva as condições observadas no imóvel...'
                      value={formData.confrontantes[currentConfrontante]?.condicoes_observadas || ''}
                      onChange={(e) => updateConfrontante(currentConfrontante, 'condicoes_observadas', e.target.value)}
                      data-testid={`confrontante-${currentConfrontante}-condicoes`}
                    />
                  </div>

                  <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', marginBottom: '1rem' }}>
                    Relatório Fotográfico
                  </h4>
                  <PhotoUpload
                    photos={formData.confrontantes[currentConfrontante]?.photos || []}
                    onChange={(photos) => updateConfrontante(currentConfrontante, 'photos', photos)}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {currentStep === 5 && (
          <div data-testid='step-finalizar' style={{ textAlign: 'center', padding: '2rem 0' }}>
            <div style={{ 
              width: '4rem', 
              height: '4rem', 
              borderRadius: '50%', 
              backgroundColor: '#10B981', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}>
              <Check size={32} color='white' />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
              Laudo Pronto!
            </h2>
            <p style={{ color: '#6B7280', fontSize: '1rem', marginBottom: '2rem' }}>
              Salve o laudo e gere os documentos finais
            </p>

            {/* Galeria e Assinatura */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
              <button
                onClick={() => setShowGallery(true)}
                style={{
                  padding: '1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #2563EB',
                  backgroundColor: 'white',
                  color: '#2563EB',
                  cursor: 'pointer',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
                data-testid='open-gallery-btn'
              >
                <Image size={20} />
                Ver Galeria de Fotos
              </button>

              <button
                onClick={() => setShowSignaturePad(true)}
                style={{
                  padding: '1rem',
                  borderRadius: '0.5rem',
                  border: formData.signature ? '2px solid #10B981' : '2px solid #6B7280',
                  backgroundColor: formData.signature ? '#F0FDF4' : 'white',
                  color: formData.signature ? '#10B981' : '#6B7280',
                  cursor: 'pointer',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
                data-testid='add-signature-btn'
              >
                <PenTool size={20} />
                {formData.signature ? '✓ Assinatura Adicionada' : 'Adicionar Assinatura (Opcional)'}
              </button>
            </div>

            {formData.signature && (
              <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
                <p style={{ color: '#10B981', fontSize: '0.875rem', marginBottom: '0.5rem', fontWeight: '600' }}>
                  Assinatura Digital Salva
                </p>
                <img
                  src={`data:image/png;base64,${formData.signature}`}
                  alt='Assinatura'
                  style={{
                    maxWidth: '300px',
                    height: 'auto',
                    border: '2px solid #E5E7EB',
                    borderRadius: '0.5rem',
                    padding: '0.5rem',
                    backgroundColor: 'white',
                    margin: '0 auto',
                    display: 'block'
                  }}
                />
                <button
                  onClick={() => updateFormData('signature', null)}
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.5rem 1rem',
                    borderRadius: '0.375rem',
                    backgroundColor: '#DC2626',
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '600'
                  }}
                  data-testid='remove-signature-btn'
                >
                  Remover Assinatura
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gap: '1rem', maxWidth: '500px', margin: '0 auto' }}>
              <button
                onClick={saveLaudo}
                disabled={saving}
                className='btn-primary'
                data-testid='save-laudo-btn'
              >
                <Save size={20} />
                {saving ? 'Salvando...' : 'Salvar Laudo'}
              </button>

              {id && (
                <>
                  <button
                    onClick={async () => {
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
                    }}
                    style={{
                      padding: '1rem 2rem',
                      borderRadius: '0.5rem',
                      backgroundColor: '#2563EB',
                      color: 'white',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                    data-testid='generate-pdf-final-btn'
                  >
                    <FileText size={20} />
                    Baixar PDF
                  </button>

                  <button
                    onClick={async () => {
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
                    }}
                    style={{
                      padding: '1rem 2rem',
                      borderRadius: '0.5rem',
                      backgroundColor: '#10B981',
                      color: 'white',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                    data-testid='generate-docx-final-btn'
                  >
                    <Download size={20} />
                    Baixar Word (.docx)
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.5rem' }}>
        <button
          onClick={prevStep}
          disabled={currentStep === 1}
          className='btn-secondary'
          data-testid='prev-step-btn'
        >
          <ArrowLeft size={20} />
          Anterior
        </button>
        <button
          onClick={nextStep}
          disabled={currentStep === STEPS.length}
          className='btn-primary'
          data-testid='next-step-btn'
        >
          Próximo
          <ArrowRight size={20} />
        </button>
      </div>

      {currentStep < 5 && (
        <div style={{ marginTop: '1rem' }}>
          <button
            onClick={saveLaudo}
            disabled={saving}
            className='btn-outline'
            data-testid='save-progress-btn'
          >
            <Save size={20} />
            {saving ? 'Salvando...' : 'Salvar Progresso'}
          </button>
        </div>
      )}

      {/* Photo Gallery Modal */}
      {showGallery && (
        <PhotoGallery
          photos={[
            {
              name: 'Fotos de Localização',
              photos: formData.localization_photos
            },
            ...formData.confrontantes.map((conf, i) => ({
              name: `Confrontante ${i + 1} - ${conf.name || 'Sem nome'}`,
              photos: conf.photos || []
            }))
          ]}
          onClose={() => setShowGallery(false)}
        />
      )}

      {/* Signature Pad Modal */}
      {showSignaturePad && (
        <SignaturePad
          onSave={(signatureBase64) => {
            updateFormData('signature', signatureBase64);
            setShowSignaturePad(false);
            toast.success('Assinatura adicionada com sucesso!');
          }}
          onClose={() => setShowSignaturePad(false)}
        />
      )}
    </div>
  );
}
