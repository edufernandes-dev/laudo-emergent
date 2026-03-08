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

def generate_pdf(laudo_data: dict) -> bytes:
    """
    Generate PDF from laudo data using HTML template
    """
    # Assign figure numbers
    laudo_data = assign_figure_numbers(laudo_data)
    
    # Load template
    template = env.get_template('laudo_template.html')
    
    # Render HTML
    html_content = template.render(**laudo_data)
    
    # Generate PDF
    pdf_file = BytesIO()
    HTML(string=html_content).write_pdf(pdf_file)
    
    return pdf_file.getvalue()