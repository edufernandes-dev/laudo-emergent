from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class PhotoItem(BaseModel):
    image_data: str  # base64 encoded
    title: str
    observations: str
    figure_number: Optional[int] = None

class Confrontante(BaseModel):
    name: str
    address: str
    cnpj: Optional[str] = ""
    contact: Optional[str] = ""
    tipologia: str
    ocupacao: str
    padrao_construtivo: str
    condicoes_observadas: str
    position: str  # direita, esquerda, fundos, frente
    photos: List[PhotoItem] = []

class Contratante(BaseModel):
    name: str
    cnpj: str
    address: str

class Contratada(BaseModel):
    name: str
    address: str
    responsible_name: str
    crea: str

class ImovelMotivo(BaseModel):
    address: str
    tipologia: str
    padrao_construtivo: str
    situacao_atual: str
    finalidade_obra: str

class LaudoCreate(BaseModel):
    contratante: Contratante
    contratada: Contratada
    imovel_motivo: ImovelMotivo
    localization_photos: List[PhotoItem] = []
    confrontantes: List[Confrontante] = []
    data_vistoria: str
    signature: Optional[str] = None  # base64 image

class Laudo(BaseModel):
    id: str
    contratante: Contratante
    contratada: Contratada
    imovel_motivo: ImovelMotivo
    localization_photos: List[PhotoItem]
    confrontantes: List[Confrontante]
    data_vistoria: str
    signature: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class LaudoResponse(BaseModel):
    id: str
    contratante: Contratante
    contratada: Contratada
    imovel_motivo: ImovelMotivo
    localization_photos: List[PhotoItem]
    confrontantes: List[Confrontante]
    data_vistoria: str
    signature: Optional[str] = None
    created_at: str
    updated_at: str

class Template(BaseModel):
    id: str
    name: str
    prefacio: str
    objetivo: str
    consideracoes_gerais: str
    diretrizes: str
    consideracoes_finais: str
    created_at: str
    is_default: bool = False

class TemplateCreate(BaseModel):
    name: str
    prefacio: str
    objetivo: str
    consideracoes_gerais: str
    diretrizes: str
    consideracoes_finais: str
    is_default: bool = False