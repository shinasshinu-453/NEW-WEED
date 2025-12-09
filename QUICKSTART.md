# WeedVision - Faster R-CNN Weed Detection

Quick start guide for the Faster R-CNN weed detection system.

## Project Structure

```
NEW WEED/
├── backend/                    # Python backend
│   ├── config.py              # Configuration
│   ├── data_loader.py         # Dataset handling
│   ├── model.py               # Faster R-CNN model
│   ├── train.py               # Training script
│   ├── inference.py           # Detection logic
│   ├── app.py                 # FastAPI server
│   ├── requirements.txt       # Dependencies
│   ├── checkpoints/           # Saved models
│   └── logs/                  # Training logs
├── components/                 # React components
│   ├── WeedDetectionUploader.tsx
│   ├── DetectionMetrics.tsx
│   └── DetectionResults.tsx
├── services/
│   ├── weedDetectionService.ts # API calls
│   └── geminiService.ts        # Gemini API
├── FasterRCNNApp.tsx          # Main app component
└── ...other files
```

## 1. Backend Setup

### Install Python Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### Prepare Your Dataset

Your dataset structure should be:

```
data/
└── weed_dataset/
    ├── train/
    │   ├── images/        # Training images
    │   └── annotations/   # JSON annotation files
    └── val/
        ├── images/        # Validation images
        └── annotations/   # JSON annotation files
```

**Annotation Format** (for each image, create a JSON file with the same name):

```json
{
  "image_name": "image_001.jpg",
  "width": 800,
  "height": 600,
  "objects": [
    {
      "category": "weed",
      "bbox": {
        "x_min": 100,
        "y_min": 150,
        "x_max": 250,
        "y_max": 300
      }
    },
    {
      "category": "crop",
      "bbox": {
        "x_min": 400,
        "y_min": 200,
        "x_max": 600,
        "y_max": 500
      }
    }
  ]
}
```

### Train the Model

```bash
python train.py
```

Training will:
- Save checkpoints every 5 epochs
- Save best model as `checkpoints/best_model.pt`
- Log progress to `logs/training.log`

Adjust training parameters in `backend/config.py`:
- `batch_size`: 4 (reduce if OOM)
- `num_epochs`: 50
- `learning_rate`: 0.005
- `device`: 'cuda' or 'cpu'

## 2. Run the Backend Server

```bash
python backend/app.py
```

Or with uvicorn:

```bash
uvicorn backend.app:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`
API docs: `http://localhost:8000/docs`

## 3. Update Frontend Configuration

Ensure the frontend knows where the backend is:

In your environment or code, set:
```
API_URL=http://localhost:8000
```

Or modify `FasterRCNNApp.tsx` to use the correct endpoint.

## 4. Run the Frontend

```bash
npm install
npm run dev
```

Open `http://localhost:5173` (or your dev server URL)

## 5. Use the App

1. Upload a field image
2. The app will send it to the backend
3. Faster R-CNN detects weeds and crops
4. View results with:
   - Detection visualization
   - Confidence scores
   - Infestation metrics
   - Download annotated image

## API Endpoints

- `GET /health` - Check server status
- `POST /detect` - Single image detection (JSON response)
- `POST /detect_with_image` - Detection with visualized image
- `GET /model/info` - Model information
- `POST /batch_detect` - Multiple images

## Configuration

### Backend (backend/config.py)

```python
TRAIN_CONFIG = {
    "batch_size": 4,           # Reduce if out of memory
    "num_epochs": 50,
    "learning_rate": 0.005,
    "device": "cuda",          # or "cpu"
    "num_classes": 2,          # crop + weed
    "image_size": (800, 800),
}

INFERENCE_CONFIG = {
    "confidence_threshold": 0.5,  # Filter weak detections
    "nms_threshold": 0.3,         # Non-max suppression
    "device": "cuda",
}
```

### Classes

- **Class 0**: Crop
- **Class 1**: Weed

## Troubleshooting

### Out of Memory (OOM)

Reduce in `backend/config.py`:
- `batch_size`: 4 → 2 or 1
- `image_size`: (800, 800) → (640, 640)

### Model checkpoint not found

Run training first: `python backend/train.py`

### API connection failed

Ensure backend is running:
```bash
python backend/app.py
```

Check the URL in `FasterRCNNApp.tsx` or set `API_URL` environment variable.

### Dataset not found

Create proper directory structure:
```
data/weed_dataset/
├── train/
│   ├── images/
│   └── annotations/
└── val/
    ├── images/
    └── annotations/
```

## Requirements

- Python 3.8+
- CUDA 11.0+ (for GPU)
- 4GB+ VRAM (for training)
- Node.js 18+ (for frontend)

## Performance Notes

- **Training time**: 30-60 minutes per epoch (depends on GPU)
- **Inference time**: 200-500ms per image
- **Model size**: ~170MB

## Next Steps

1. Prepare and annotate your dataset
2. Adjust training parameters in `config.py`
3. Train the model: `python train.py`
4. Start the server: `python app.py`
5. Run the frontend and test detection

## Support

For detailed documentation, see `backend/README.md`
