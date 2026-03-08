from jinja2 import Environment, FileSystemLoader
from weasyprint import HTML, CSS
from pathlib import Path
import base64
from io import BytesIO

template_dir = Path(__file__).parent / "templates"
env = Environment(loader=FileSystemLoader(template_dir))

def assign_figure_numbers(laudo_data):
    """Assign sequential figure numbers across all photos"""
    figure_counter = 1
    
    # Localization photos
    for photo in laudo_data.get('localization_photos', []):
        photo['figure_number'] = figure_counter
        figure_counter += 1
    
    # Confrontantes photos
    for confrontante in laudo_data.get('confrontantes', []):
        for photo in confrontante.get('photos', []):
            photo['figure_number'] = figure_counter
            figure_counter += 1
    
    return laudo_data

def generate_pdf(laudo_data: dict, template_data: dict = None) -> bytes:
    """
    Generate PDF from laudo data using HTML template
    """
    # Assign figure numbers
    laudo_data = assign_figure_numbers(laudo_data)
    
    # Use default texts if no template provided
    if not template_data:
        template_data = {
            "prefacio": "Este laudo foi elaborado em conformidade com a Norma de Vistoria de Vizinhança estabelecida pelo IBAPE-SP e NBR 13752 da ABNT.",
            "objetivo": "O presente laudo tem como objetivo documentar visualmente e descritivamente o estado de conservação dos imóveis lindeiros.",
            "consideracoes_gerais": "Este laudo tem a função EXCLUSIVA de atestar o estado de conservação dos imóveis confrontantes ANTES do início das obras.",
            "diretrizes": "A vistoria foi realizada através de inspeção visual e não-destrutiva.",
            "consideracoes_finais": "A vistoria realizada foi de caráter visual e não-destrutivo. Este laudo não substitui avaliações estruturais especializadas."
        }
    
    # Merge template data with laudo data
    render_data = {**laudo_data, **template_data}
    
    # Load template
    template = env.get_template('laudo_template.html')
    
    # Render HTML
    html_content = template.render(**render_data)
    
    # Generate PDF
    pdf_file = BytesIO()
    HTML(string=html_content).write_pdf(pdf_file)
    
    return pdf_file.getvalue()