from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from io import BytesIO
import base64

def generate_docx(laudo_data: dict, template_data: dict = None) -> bytes:
    """
    Generate DOCX from laudo data
    """
    doc = Document()
    
    # Use default texts if no template provided
    if not template_data:
        template_data = {
            "prefacio": "Este laudo foi elaborado em conformidade com a Norma de Vistoria de Vizinhança.",
            "objetivo": "Documentar o estado de conservação dos imóveis lindeiros.",
            "consideracoes_gerais": "Documento de caráter descritivo e documental.",
            "diretrizes": "Vistoria realizada através de inspeção visual e não-destrutiva.",
            "consideracoes_finais": "Vistoria de caráter visual e não-destrutivo."
        }
    
    # Title page
    title = doc.add_heading('LAUDO DE VISTORIA CAUTELAR DE VIZINHANÇA', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    subtitle = doc.add_paragraph(laudo_data.get('imovel_motivo', {}).get('address', ''))
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph()
    doc.add_paragraph()
    
    info = doc.add_paragraph()
    info.alignment = WD_ALIGN_PARAGRAPH.CENTER
    info.add_run(f"Preparado por: {laudo_data.get('contratada', {}).get('responsible_name', '')}\n")
    info.add_run(f"CREA: {laudo_data.get('contratada', {}).get('crea', '')}\n")
    info.add_run(f"Data: {laudo_data.get('data_vistoria', '')}")
    
    doc.add_page_break()
    
    # Sections
    add_section(doc, 'PREFÁCIO', template_data.get('prefacio', ''))
    add_section(doc, 'OBJETIVO', template_data.get('objetivo', ''))
    add_section(doc, 'CONSIDERAÇÕES GERAIS', template_data.get('consideracoes_gerais', ''))
    
    # Identification
    doc.add_heading('1. IDENTIFICAÇÃO', 1)
    
    doc.add_heading('1.1 Identificação do Contratante', 2)
    contratante = laudo_data.get('contratante', {})
    doc.add_paragraph(f"Nome/Razão Social: {contratante.get('name', '')}")
    doc.add_paragraph(f"CNPJ: {contratante.get('cnpj', '')}")
    doc.add_paragraph(f"Endereço: {contratante.get('address', '')}")
    
    doc.add_heading('1.2 Identificação da Contratada', 2)
    contratada = laudo_data.get('contratada', {})
    doc.add_paragraph(f"Empresa: {contratada.get('name', '')}")
    doc.add_paragraph(f"Endereço: {contratada.get('address', '')}")
    doc.add_paragraph(f"Responsável Técnico: {contratada.get('responsible_name', '')}")
    doc.add_paragraph(f"CREA: {contratada.get('crea', '')}")
    
    doc.add_heading('1.3 Imóvel Motivo do Laudo', 2)
    imovel = laudo_data.get('imovel_motivo', {})
    doc.add_paragraph(f"Endereço: {imovel.get('address', '')}")
    doc.add_paragraph(f"Tipologia: {imovel.get('tipologia', '')}")
    doc.add_paragraph(f"Padrão Construtivo: {imovel.get('padrao_construtivo', '')}")
    doc.add_paragraph(f"Situação Atual: {imovel.get('situacao_atual', '')}")
    doc.add_paragraph(f"Finalidade da Obra: {imovel.get('finalidade_obra', '')}")
    
    # Localization photos
    localization_photos = laudo_data.get('localization_photos', [])
    if localization_photos:
        doc.add_heading('2. GEORREFERENCIAMENTO E LOCALIZAÇÃO', 1)
        add_photos_to_doc(doc, localization_photos)
    
    # Diretrizes
    add_section(doc, '3. DIRETRIZES E PROCEDIMENTOS ADOTADOS', template_data.get('diretrizes', ''))
    
    # Confrontantes
    confrontantes = laudo_data.get('confrontantes', [])
    if confrontantes:
        doc.add_heading('4. IMÓVEIS CONFRONTANTES', 1)
        doc.add_paragraph('Foram vistoriados os seguintes imóveis confrontantes:')
        
        for i, conf in enumerate(confrontantes, 1):
            doc.add_paragraph(f"{i}. {conf.get('name', '')} ({conf.get('position', '')})", style='List Bullet')
        
        for i, conf in enumerate(confrontantes, 1):
            doc.add_heading(f"4.{i} Imóvel Confrontante {i} - {conf.get('name', '')}", 2)
            
            doc.add_paragraph(f"Nome/Estabelecimento: {conf.get('name', '')}")
            doc.add_paragraph(f"Endereço: {conf.get('address', '')}")
            if conf.get('cnpj'):
                doc.add_paragraph(f"CNPJ: {conf.get('cnpj', '')}")
            if conf.get('contact'):
                doc.add_paragraph(f"Contato: {conf.get('contact', '')}")
            doc.add_paragraph(f"Tipologia: {conf.get('tipologia', '')}")
            doc.add_paragraph(f"Ocupação: {conf.get('ocupacao', '')}")
            doc.add_paragraph(f"Padrão Construtivo: {conf.get('padrao_construtivo', '')}")
            doc.add_paragraph(f"Posição: {conf.get('position', '')}")
            
            doc.add_heading('Condições Observadas:', 3)
            doc.add_paragraph(conf.get('condicoes_observadas', ''))
            
            if conf.get('photos'):
                doc.add_heading(f"4.{i}.1 Relatório Fotográfico", 3)
                add_photos_to_doc(doc, conf.get('photos', []))
    
    # Final considerations
    doc.add_heading('5. CONSIDERAÇÕES FINAIS', 1)
    
    doc.add_heading('Finalidade da Vistoria', 3)
    doc.add_paragraph('Registro documental das condições pré-existentes dos imóveis confrontantes antes do início das obras.')
    
    doc.add_heading('Limitações da Vistoria', 3)
    doc.add_paragraph(template_data.get('consideracoes_finais', ''))
    
    doc.add_heading('Responsável Técnico da Vistoria', 3)
    doc.add_paragraph(f"Nome: {contratada.get('responsible_name', '')}")
    doc.add_paragraph(f"CREA: {contratada.get('crea', '')}")
    
    doc.add_heading('Data da Vistoria', 3)
    doc.add_paragraph(laudo_data.get('data_vistoria', ''))
    
    doc.add_paragraph()
    doc.add_paragraph()
    
    # Add signature if present
    if laudo_data.get('signature'):
        try:
            signature_data = base64.b64decode(laudo_data.get('signature'))
            signature_stream = BytesIO(signature_data)
            signature_pic = doc.add_picture(signature_stream, width=Inches(3))
            last_paragraph = doc.paragraphs[-1]
            last_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        except Exception as e:
            print(f"Error adding signature: {str(e)}")
    else:
        doc.add_paragraph('_' * 50)
    
    signature = doc.add_paragraph(contratada.get('responsible_name', ''))
    signature.alignment = WD_ALIGN_PARAGRAPH.CENTER
    crea_p = doc.add_paragraph(contratada.get('crea', ''))
    crea_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    # Save to BytesIO
    docx_file = BytesIO()
    doc.save(docx_file)
    docx_file.seek(0)
    
    return docx_file.getvalue()

def add_section(doc, title, content):
    """Add a section with title and content"""
    doc.add_heading(title, 1)
    doc.add_paragraph(content)

def add_photos_to_doc(doc, photos):
    """Add photos to document"""
    for photo in photos:
        try:
            # Decode base64 image
            image_data = base64.b64decode(photo.get('image_data', ''))
            image_stream = BytesIO(image_data)
            
            # Add image
            doc.add_picture(image_stream, width=Inches(5.5))
            
            # Add caption
            caption = doc.add_paragraph()
            caption.alignment = WD_ALIGN_PARAGRAPH.CENTER
            caption_run = caption.add_run(f"Figura {photo.get('figure_number', '')} - {photo.get('title', '')}")
            caption_run.bold = True
            
            # Add observations
            if photo.get('observations'):
                obs = doc.add_paragraph(photo.get('observations', ''))
                obs.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            
            doc.add_paragraph()  # Spacing
            
        except Exception as e:
            print(f"Error adding photo: {str(e)}")
            doc.add_paragraph(f"[Erro ao adicionar imagem: {photo.get('title', 'sem título')}]")
