import type {
  CampaignPlanResponse,
  PlanGenerateRequest,
  PlanRefineRequest,
  PlanRefineResponse,
  ValidationSummaryResponse,
} from "./types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      `Cannot reach the planning engine at ${API_BASE_URL}. Confirm the FastAPI server is running.`,
      0
    );
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload?.detail) detail = payload.detail;
    } catch {
      // Fallback to HTTP status message
    }
    throw new ApiError(detail, response.status);
  }

  return (await response.json()) as T;
}

export async function generatePlan(
  req: PlanGenerateRequest
): Promise<CampaignPlanResponse> {
  return requestJson<CampaignPlanResponse>("/api/plan/generate", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function refinePlan(
  req: PlanRefineRequest
): Promise<PlanRefineResponse> {
  return requestJson<PlanRefineResponse>("/api/plan/refine", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function fetchValidationSummary(): Promise<ValidationSummaryResponse> {
  return requestJson<ValidationSummaryResponse>("/api/validation-summary", {
    method: "GET",
  });
}
