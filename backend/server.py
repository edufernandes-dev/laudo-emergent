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

from models import LaudoCreate, LaudoResponse, Laudo
from pdf_generator import generate_pdf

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
async def generate_laudo_pdf(laudo_id: str):
    """Generate PDF for a laudo"""
    laudo = await db.laudos.find_one({"id": laudo_id}, {"_id": 0})
    
    if not laudo:
        raise HTTPException(status_code=404, detail="Laudo not found")
    
    try:
        pdf_bytes = generate_pdf(laudo)
        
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