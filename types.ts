export interface UploadedFile {
  name: string;
  dataUrl: string;
  base64Data: string;
  mimeType: string;
  warning?: string;
}