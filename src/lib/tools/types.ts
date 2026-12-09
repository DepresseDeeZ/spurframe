export type CategoryId =
  | "images"
  | "pdf"
  | "data"
  | "developer"
  | "text"
  | "design"
  | "files"
  | "utilities"
  | "business"
  | "social"
  | "security"
  | "media";

export interface ToolCategory {
  id: CategoryId;
  name: string;
  description: string;
  accent: "cobalt" | "gold" | "crimson" | "sky";
  additionalToolSlugs?: string[];
}

export interface ToolDefinition {
  slug: string;
  name: string;
  category: CategoryId;
  description: string;
  keywords: string[];
  acceptedFileTypes: string[];
  popular?: boolean;
  instructions: string[];
}

export interface StagedFileRecord {
  id: string;
  name: string;
  type: string;
  size: number;
  lastModified: number;
  blob: Blob;
  createdAt: number;
}
