import torch
import cv2
import numpy as np
from PIL import Image
import torchvision.transforms as transforms
from pathlib import Path
import json
import os

from model import FasterRCNNWeedDetector
from config import INFERENCE_CONFIG, CHECKPOINT_PATH

class WeedDetector:
    def __init__(self, checkpoint_path=None, device='cuda'):
        self.device = torch.device(device if torch.cuda.is_available() else "cpu")
        self.confidence_threshold = INFERENCE_CONFIG["confidence_threshold"]
        self.nms_threshold = INFERENCE_CONFIG["nms_threshold"]
        
        self.model = FasterRCNNWeedDetector(num_classes=2, pretrained_backbone=False)
        
        if checkpoint_path is None:
            checkpoint_path = os.path.join(CHECKPOINT_PATH, 'best_model.pt')
        
        if not os.path.exists(checkpoint_path):
            raise FileNotFoundError(f"Model checkpoint not found: {checkpoint_path}")
        
        checkpoint = torch.load(checkpoint_path, map_location=self.device)
        self.model.load_state_dict(checkpoint['model_state_dict'])
        self.model = self.model.to(self.device)
        self.model.eval()
        
        self.normalize = transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225]
        )
    
    def preprocess_image(self, image):
        if isinstance(image, str):
            image = Image.open(image).convert("RGB")
        elif isinstance(image, np.ndarray):
            if len(image.shape) == 3 and image.shape[2] == 3:
                image = Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
            else:
                image = Image.fromarray(image)
        
        if not isinstance(image, Image.Image):
            raise ValueError("Image must be a file path, numpy array, or PIL Image")
        
        original_size = image.size
        image_tensor = transforms.ToTensor()(image)
        image_tensor = self.normalize(image_tensor)
        
        return image_tensor.unsqueeze(0), original_size, image
    
    def detect_weeds(self, image, return_image=False):
        image_tensor, original_size, pil_image = self.preprocess_image(image)
        image_tensor = image_tensor.to(self.device)
        
        with torch.no_grad():
            predictions = self.model([image_tensor[0]])
        
        if len(predictions) == 0:
            return {
                'boxes': [],
                'scores': [],
                'labels': [],
                'detections': []
            }
        
        pred = predictions[0]
        boxes = pred['boxes'].cpu().numpy()
        scores = pred['scores'].cpu().numpy()
        labels = pred['labels'].cpu().numpy()
        
        mask = scores > self.confidence_threshold
        boxes = boxes[mask]
        scores = scores[mask]
        labels = labels[mask]
        
        keep = self.non_max_suppression(boxes, scores, self.nms_threshold)
        boxes = boxes[keep]
        scores = scores[keep]
        labels = labels[keep]
        
        detections = []
        for box, score, label in zip(boxes, scores, labels):
            detections.append({
                'bbox': {
                    'x_min': float(box[0]),
                    'y_min': float(box[1]),
                    'x_max': float(box[2]),
                    'y_max': float(box[3])
                },
                'confidence': float(score),
                'class': 'weed' if label == 1 else 'crop',
                'class_id': int(label)
            })
        
        result = {
            'boxes': boxes.tolist(),
            'scores': scores.tolist(),
            'labels': labels.tolist(),
            'detections': detections
        }
        
        if return_image:
            result['image'] = self.draw_detections(pil_image, detections)
        
        return result
    
    @staticmethod
    def non_max_suppression(boxes, scores, threshold=0.3):
        x1 = boxes[:, 0]
        y1 = boxes[:, 1]
        x2 = boxes[:, 2]
        y2 = boxes[:, 3]
        
        areas = (x2 - x1 + 1) * (y2 - y1 + 1)
        order = scores.argsort()[::-1]
        
        keep = []
        while order.size > 0:
            i = order[0]
            keep.append(i)
            
            if order.size == 1:
                break
            
            xx1 = np.maximum(x1[i], x1[order[1:]])
            yy1 = np.maximum(y1[i], y1[order[1:]])
            xx2 = np.minimum(x2[i], x2[order[1:]])
            yy2 = np.minimum(y2[i], y2[order[1:]])
            
            w = np.maximum(0.0, xx2 - xx1 + 1)
            h = np.maximum(0.0, yy2 - yy1 + 1)
            inter = w * h
            
            ovr = inter / (areas[i] + areas[order[1:]] - inter)
            inds = np.where(ovr <= threshold)[0]
            order = order[inds + 1]
        
        return np.array(keep)
    
    def draw_detections(self, image, detections, color=(255, 0, 0), thickness=2):
        if isinstance(image, Image.Image):
            image = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        
        image_copy = image.copy()
        
        for det in detections:
            bbox = det['bbox']
            x_min, y_min = int(bbox['x_min']), int(bbox['y_min'])
            x_max, y_max = int(bbox['x_max']), int(bbox['y_max'])
            confidence = det['confidence']
            class_name = det['class']
            
            det_color = (0, 255, 0) if class_name == 'crop' else (0, 0, 255)
            
            cv2.rectangle(image_copy, (x_min, y_min), (x_max, y_max), det_color, thickness)
            
            label = f"{class_name}: {confidence:.2f}"
            font = cv2.FONT_HERSHEY_SIMPLEX
            font_scale = 0.5
            font_thickness = 1
            
            text_size = cv2.getTextSize(label, font, font_scale, font_thickness)[0]
            text_bg_coords = (x_min, y_min - text_size[1] - 4)
            cv2.rectangle(image_copy, 
                         text_bg_coords,
                         (x_min + text_size[0], y_min),
                         det_color, -1)
            cv2.putText(image_copy, label, (x_min, y_min - 2),
                       font, font_scale, (255, 255, 255), font_thickness)
        
        return image_copy
