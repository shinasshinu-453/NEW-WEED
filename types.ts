// Box coordinates normalized to 1000x1000 as per Gemini standard
export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface Detection {
  label: string;
  confidence: number;
  box: BoundingBox;
  type: 'weed' | 'crop';
  description?: string;
}

export interface AnalysisResult {
  detections: Detection[];
  summary: string;
  weedCount: number;
  cropCount: number;
}

// Maps to the PD-YOLO paper concepts
export enum ProcessingMode {
  FAST = 'gemini-2.5-flash', // Comparable to YOLOv8n speed
  ACCURATE = 'gemini-2.5-pro', // Comparable to DyHead/HARFM precision
}
