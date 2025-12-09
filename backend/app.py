from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import cv2
import io
import os
import logging
from pathlib import Path
import asyncio

from inference import WeedDetector
from config import CHECKPOINT_PATH

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Weed Detection API",
    description="Faster R-CNN based weed detection service",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

detector = None

@app.on_event("startup")
async def startup_event():
    global detector
    try:
        checkpoint_path = os.path.join(CHECKPOINT_PATH, 'best_model.pt')
        if not os.path.exists(checkpoint_path):
            logger.warning(f"Model checkpoint not found at {checkpoint_path}")
            logger.info("Please train the model first using: python train.py")
            detector = None
        else:
            detector = WeedDetector(checkpoint_path=checkpoint_path, device='cuda')
            logger.info("Model loaded successfully")
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        detector = None

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "model_loaded": detector is not None,
        "checkpoint_path": CHECKPOINT_PATH
    }

@app.post("/detect")
async def detect_weeds(file: UploadFile = File(...)):
    if detector is None:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded. Please train the model first."
        )
    
    try:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            raise HTTPException(
                status_code=400,
                detail="Invalid image format"
            )
        
        results = detector.detect_weeds(image, return_image=False)
        
        return JSONResponse({
            "status": "success",
            "detections": results['detections'],
            "summary": {
                "total_detections": len(results['detections']),
                "weeds": sum(1 for d in results['detections'] if d['class'] == 'weed'),
                "crops": sum(1 for d in results['detections'] if d['class'] == 'crop'),
                "average_confidence": float(np.mean(results['scores'])) if results['scores'] else 0
            }
        })
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Detection error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Detection failed: {str(e)}"
        )

@app.post("/detect_with_image")
async def detect_weeds_with_visualization(file: UploadFile = File(...)):
    if detector is None:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded. Please train the model first."
        )
    
    try:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            raise HTTPException(
                status_code=400,
                detail="Invalid image format"
            )
        
        results = detector.detect_weeds(image, return_image=True)
        
        output_image = results['image']
        is_success, buffer = cv2.imencode('.jpg', output_image)
        
        if not is_success:
            raise HTTPException(
                status_code=500,
                detail="Failed to encode image"
            )
        
        io_buf = io.BytesIO(buffer)
        
        return StreamingResponse(
            iter([io_buf.getvalue()]),
            media_type="image/jpeg",
            headers={
                "X-Detections": str(len(results['detections'])),
                "X-Weeds": str(sum(1 for d in results['detections'] if d['class'] == 'weed')),
                "X-Crops": str(sum(1 for d in results['detections'] if d['class'] == 'crop'))
            }
        )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Detection error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Detection failed: {str(e)}"
        )

@app.get("/model/info")
async def get_model_info():
    if detector is None:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded"
        )
    
    return {
        "model": "Faster R-CNN ResNet50-FPN",
        "num_classes": 2,
        "classes": ["crop", "weed"],
        "confidence_threshold": detector.confidence_threshold,
        "nms_threshold": detector.nms_threshold,
        "device": str(detector.device)
    }

@app.post("/batch_detect")
async def batch_detect(files: list[UploadFile] = File(...)):
    if detector is None:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded"
        )
    
    results = []
    
    for file in files:
        try:
            contents = await file.read()
            nparr = np.frombuffer(contents, np.uint8)
            image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if image is None:
                results.append({
                    "filename": file.filename,
                    "status": "error",
                    "message": "Invalid image format"
                })
                continue
            
            detection_results = detector.detect_weeds(image, return_image=False)
            
            results.append({
                "filename": file.filename,
                "status": "success",
                "detections": detection_results['detections'],
                "summary": {
                    "total_detections": len(detection_results['detections']),
                    "weeds": sum(1 for d in detection_results['detections'] if d['class'] == 'weed'),
                    "crops": sum(1 for d in detection_results['detections'] if d['class'] == 'crop'),
                }
            })
        
        except Exception as e:
            logger.error(f"Error processing {file.filename}: {e}")
            results.append({
                "filename": file.filename,
                "status": "error",
                "message": str(e)
            })
    
    return JSONResponse({
        "status": "completed",
        "total_files": len(files),
        "results": results
    })

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
