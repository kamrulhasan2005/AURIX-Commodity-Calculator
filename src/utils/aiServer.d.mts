export interface CloudAiRequest {
  message: string;
  history?: { role: string; text: string }[];
  contextSnapshot?: Record<string, unknown>;
  lang?: 'bn' | 'en';
}

export interface CloudAiResponse {
  configured: boolean;
  reply: string | null;
  provider: 'gemini' | 'openai' | null;
}

export function generateCloudAiReply(req: CloudAiRequest): Promise<CloudAiResponse>;
