from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse  
from azure.storage.blob import BlobServiceClient
from fastapi import UploadFile, File
import requests

from dotenv import load_dotenv
import os

STORAGE_CONNECTION_STRING = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
CONTAINER_NAME = os.getenv("BLOB_CONTAINER_NAME")
SEARCH_SERVICE = os.getenv("AZURE_SEARCH_SERVICE")
SEARCH_ADMIN_KEY = os.getenv("AZURE_SEARCH_ADMIN_KEY")
INDEXER_NAME = os.getenv("AZURE_SEARCH_INDEXER")

load_dotenv()

app = FastAPI()
client = OpenAI(
    base_url=os.getenv("OPENAI_BASE_URL"),
    api_key=os.getenv("OPENAI_API_KEY")
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # development only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str

# Only mount frontend files if dist folder exists
frontend_dist_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../dist"))
if os.path.exists(frontend_dist_dir):
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist_dir, "assets")), name="assets")

    @app.get("/")
    async def frontend():
        print("Serving react")
        return FileResponse(os.path.join(frontend_dist_dir, "index.html"))
else:
    @app.get("/")
    async def root():
        return {"status": "healthy", "message": "Backend API is running. Frontend static files not served here."}

@app.post("/chat")
async def chat(request: ChatRequest):

    print("Received:", request.message)

    response = client.responses.create(
        model="gpt-4o-mini",
        input=request.message
    )

    return {
        "response": response.output_text
    }
@app.post("/upload-document")
async def upload_document(file: UploadFile = File(...)):

    blob_service_client = BlobServiceClient.from_connection_string(
        STORAGE_CONNECTION_STRING
    )

    blob_client = blob_service_client.get_blob_client(
        container=CONTAINER_NAME,
        blob=file.filename
    )

    contents = await file.read()

    blob_client.upload_blob(
        contents,
        overwrite=True
    )
    url = (
        f"https://{SEARCH_SERVICE}.search.windows.net/"
        f"indexers('{INDEXER_NAME}')/search.run"
        f"?api-version=2026-04-01"
    )
    headers = {
        "api-key": SEARCH_ADMIN_KEY
    }
    indexer_response = requests.post(
        url,
        headers=headers
    )
    

    return {
        "message": f"{file.filename} uploaded successfully",
        "indexer_status": indexer_response.status_code
    }
@app.post("/run-indexer")
async def run_indexer():

    url = (
        f"https://{SEARCH_SERVICE}.search.windows.net/"
        f"indexers('{INDEXER_NAME}')/search.run"
        f"?api-version=2026-04-01"
    )

    headers = {
        "api-key": SEARCH_ADMIN_KEY
    }

    response = requests.post(url, headers=headers)

    return {
        "status_code": response.status_code,
        "response": response.text
    }
