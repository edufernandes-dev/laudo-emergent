from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from datetime import datetime, timezone
import uuid

from models import LaudoCreate, LaudoResponse, Laudo, Template, TemplateCreate
from pdf_generator import generate_pdf
from docx_generator import generate_docx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Routes
@api_router.get("/")
async def root():
    return {"message": "Laudo API"}

@api_router.post("/laudos", response_model=LaudoResponse)
async def create_laudo(laudo: LaudoCreate):
    """Create a new laudo"""
    laudo_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    laudo_dict = laudo.model_dump()
    laudo_dict['id'] = laudo_id
    laudo_dict['created_at'] = now.isoformat()
    laudo_dict['updated_at'] = now.isoformat()
    
    await db.laudos.insert_one(laudo_dict)
    
    return laudo_dict

@api_router.get("/laudos/{laudo_id}", response_model=LaudoResponse)
async def get_laudo(laudo_id: str):
    """Get a laudo by ID"""
    laudo = await db.laudos.find_one({"id": laudo_id}, {"_id": 0})
    
    if not laudo:
        raise HTTPException(status_code=404, detail="Laudo not found")
    
    return laudo

@api_router.put("/laudos/{laudo_id}", response_model=LaudoResponse)
async def update_laudo(laudo_id: str, laudo: LaudoCreate):
    """Update a laudo"""
    existing = await db.laudos.find_one({"id": laudo_id}, {"_id": 0})
    
    if not existing:
        raise HTTPException(status_code=404, detail="Laudo not found")
    
    laudo_dict = laudo.model_dump()
    laudo_dict['id'] = laudo_id
    laudo_dict['created_at'] = existing['created_at']
    laudo_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.laudos.replace_one({"id": laudo_id}, laudo_dict)
    
    return laudo_dict

@api_router.delete("/laudos/{laudo_id}")
async def delete_laudo(laudo_id: str):
    """Delete a laudo"""
    result = await db.laudos.delete_one({"id": laudo_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Laudo not found")
    
    return {"message": "Laudo deleted successfully"}

@api_router.get("/laudos")
async def list_laudos():
    """List all laudos (limited info)"""
    laudos = await db.laudos.find(
        {},
        {"_id": 0, "id": 1, "imovel_motivo.address": 1, "data_vistoria": 1, "created_at": 1}
    ).to_list(100)
    
    return laudos

@api_router.post("/laudos/{laudo_id}/generate-pdf")
async def generate_laudo_pdf(laudo_id: str, template_id: str = None):
    """Generate PDF for a laudo"""
    laudo = await db.laudos.find_one({"id": laudo_id}, {"_id": 0})
    
    if not laudo:
        raise HTTPException(status_code=404, detail="Laudo not found")
    
    # Get template if specified, otherwise use default
    if template_id:
        template = await db.templates.find_one({"id": template_id}, {"_id": 0})
    else:
        template = await db.templates.find_one({"is_default": True}, {"_id": 0})
    
    try:
        pdf_bytes = generate_pdf(laudo, template)
        
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=laudo_{laudo_id}.pdf"
            }
        )
    except Exception as e:
        logging.error(f"Error generating PDF: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating PDF: {str(e)}")

@api_router.post("/laudos/{laudo_id}/generate-docx")
async def generate_laudo_docx(laudo_id: str, template_id: str = None):
    """Generate DOCX for a laudo"""
    laudo = await db.laudos.find_one({"id": laudo_id}, {"_id": 0})
    
    if not laudo:
        raise HTTPException(status_code=404, detail="Laudo not found")
    
    # Get template if specified, otherwise use default
    if template_id:
        template = await db.templates.find_one({"id": template_id}, {"_id": 0})
    else:
        template = await db.templates.find_one({"is_default": True}, {"_id": 0})
    
    try:
        # Assign figure numbers before generating
        from pdf_generator import assign_figure_numbers
        laudo = assign_figure_numbers(laudo)
        
        docx_bytes = generate_docx(laudo, template)
        
        return Response(
            content=docx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={
                "Content-Disposition": f"attachment; filename=laudo_{laudo_id}.docx"
            }
        )
    except Exception as e:
        logging.error(f"Error generating DOCX: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating DOCX: {str(e)}")

# Template endpoints
@api_router.get("/templates")
async def list_templates():
    """List all templates"""
    templates = await db.templates.find({}, {"_id": 0}).to_list(100)
    return templates

@api_router.post("/templates", response_model=Template)
async def create_template(template: TemplateCreate):
    """Create a new template"""
    template_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    template_dict = template.model_dump()
    template_dict['id'] = template_id
    template_dict['created_at'] = now.isoformat()
    
    # If this is marked as default, unset other defaults
    if template.is_default:
        await db.templates.update_many({}, {"$set": {"is_default": False}})
    
    await db.templates.insert_one(template_dict)
    
    return template_dict

@api_router.get("/templates/{template_id}", response_model=Template)
async def get_template(template_id: str):
    """Get a template by ID"""
    template = await db.templates.find_one({"id": template_id}, {"_id": 0})
    
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    return template

@api_router.put("/templates/{template_id}", response_model=Template)
async def update_template(template_id: str, template: TemplateCreate):
    """Update a template"""
    existing = await db.templates.find_one({"id": template_id}, {"_id": 0})
    
    if not existing:
        raise HTTPException(status_code=404, detail="Template not found")
    
    template_dict = template.model_dump()
    template_dict['id'] = template_id
    template_dict['created_at'] = existing['created_at']
    
    # If this is marked as default, unset other defaults
    if template.is_default:
        await db.templates.update_many({"id": {"$ne": template_id}}, {"$set": {"is_default": False}})
    
    await db.templates.replace_one({"id": template_id}, template_dict)
    
    return template_dict

@api_router.delete("/templates/{template_id}")
async def delete_template(template_id: str):
    """Delete a template"""
    result = await db.templates.delete_one({"id": template_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Template not found")
    
    return {"message": "Template deleted successfully"}

@api_router.post("/templates/init-default")
async def init_default_template():
    """Initialize default template"""
    existing = await db.templates.find_one({"is_default": True})
    if existing:
        return {"message": "Default template already exists"}
    
    default_template = {
        "id": str(uuid.uuid4()),
        "name": "Template Padrão",
        "prefacio": "Este laudo foi elaborado em conformidade com a Norma de Vistoria de Vizinhança estabelecida pelo IBAPE-SP (Instituto Brasileiro de Avaliações e Perícias de Engenharia de São Paulo) e NBR 13752 da ABNT, que tratam da inspeção predial e vistoria de vizinhança. O documento visa registrar as condições atuais dos imóveis confrontantes antes do início das obras, servindo como referência técnica e documental para todas as partes envolvidas.",
        "objetivo": "O presente laudo tem como objetivo documentar visualmente e descritivamente o estado de conservação dos imóveis lindeiros ao local onde será realizada a obra, estabelecendo um registro das condições pré-existentes antes do início das atividades.",
        "consideracoes_gerais": "Este laudo tem a função EXCLUSIVA de atestar o estado de conservação dos imóveis confrontantes ANTES do início das obras. Trata-se de um documento de caráter descritivo e documental, não incluindo recomendações de reparos ou avaliação de estabilidade estrutural.",
        "diretrizes": "A vistoria foi realizada através de inspeção visual e não-destrutiva, compreendendo: Análise visual das áreas de divisa e elementos construtivos visíveis; Registro fotográfico detalhado das condições observadas; Identificação de patologias aparentes, fissuras, trincas e manifestações patológicas; Documentação das condições gerais de conservação dos imóveis confrontantes.",
        "consideracoes_finais": "A vistoria realizada foi de caráter visual e não-destrutivo. Este laudo não substitui avaliações estruturais especializadas nem constitui proposta de intervenção ou reparo.",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "is_default": True
    }
    
    await db.templates.insert_one(default_template)
    
    return {"message": "Default template created", "id": default_template["id"]}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()