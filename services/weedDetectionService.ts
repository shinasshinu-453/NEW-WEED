import { DetectionResult } from '../types';

const API_BASE_URL = process.env.API_URL || 'http://localhost:8000';

export interface WeedDetection {
  bbox: {
    x_min: number;
    y_min: number;
    x_max: number;
    y_max: number;
  };
  confidence: number;
  class: 'weed' | 'crop';
  class_id: number;
}

export interface DetectionResponse {
  status: string;
  detections: WeedDetection[];
  summary: {
    total_detections: number;
    weeds: number;
    crops: number;
    average_confidence: number;
  };
}

export const detectWeeds = async (imageFile: File): Promise<DetectionResponse> => {
  const formData = new FormData();
  formData.append('file', imageFile);

  const response = await fetch(`${API_BASE_URL}/detect`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Detection failed: ${response.statusText}`);
  }

  return response.json();
};

export const detectWeedsWithVisualization = async (imageFile: File): Promise<Blob> => {
  const formData = new FormData();
  formData.append('file', imageFile);

  const response = await fetch(`${API_BASE_URL}/detect_with_image`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Detection failed: ${response.statusText}`);
  }

  return response.blob();
};

export const healthCheck = async (): Promise<{ status: string; model_loaded: boolean; checkpoint_path: string }> => {
  const response = await fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error('Health check failed');
  }

  return response.json();
};

export const getModelInfo = async (): Promise<{
  model: string;
  num_classes: number;
  classes: string[];
  confidence_threshold: number;
  nms_threshold: number;
  device: string;
}> => {
  const response = await fetch(`${API_BASE_URL}/model/info`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error('Failed to fetch model info');
  }

  return response.json();
};

export const batchDetect = async (files: File[]): Promise<{
  status: string;
  total_files: number;
  results: Array<{
    filename: string;
    status: string;
    detections?: WeedDetection[];
    summary?: {
      total_detections: number;
      weeds: number;
      crops: number;
    };
    message?: string;
  }>;
}> => {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });

  const response = await fetch(`${API_BASE_URL}/batch_detect`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Batch detection failed: ${response.statusText}`);
  }

  return response.json();
};
