import { DocumentStatus } from './enums';

export interface DocumentResponse {
  id: number;
  filename: string;
  contentType: string;
  sizeBytes: number;
  status: DocumentStatus;
  errorMessage: string | null;
  createdAt: string;
}
