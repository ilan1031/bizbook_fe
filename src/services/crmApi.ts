// Typed client for the CRM API (bizbooks-backend routes/leadRoutes.js,
// dealRoutes.js, pipelineStageRoutes.js, crmActivityRoutes.js). The server
// owns every rule (tenant scoping, RBAC); these types describe what it sends.
import apiService from "./axiosService";

export type LeadSource = "contact_import" | "csv_import" | "manual" | "web_enrichment" | "inbound_form" | "inbound_email";
export type LeadStatus = "new" | "contacted" | "qualified" | "unqualified" | "converted" | "lost";
export type DealStatus = "open" | "won" | "lost";
export type ActivityType = "note" | "call" | "meeting" | "stage_change" | "followup_task" | "ai_agent_action";

export interface Lead {
  _id: string;
  lead_id: string;
  organization_id: string;
  name?: string;
  email?: string;
  phone?: string;
  company_name?: string;
  designation?: string;
  source: LeadSource;
  status: LeadStatus;
  score: number;
  assigned_to?: string;
  assigned_to_name?: string;
  tags: string[];
  notes?: string;
  converted_to_deal_id?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PipelineStage {
  _id: string;
  stage_id: string;
  name: string;
  order: number;
  win_probability: number;
  is_won: boolean;
  is_lost: boolean;
}

export interface Deal {
  _id: string;
  deal_id: string;
  organization_id: string;
  lead_id?: string;
  contact_id?: string;
  title: string;
  value: number;
  currency: string;
  stage_id: string;
  probability: number;
  expected_close_date?: string;
  status: DealStatus;
  assigned_to?: string;
  assigned_to_name?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CrmActivity {
  _id: string;
  activity_id: string;
  entity_type: "lead" | "deal";
  entity_id: string;
  type: ActivityType;
  body?: string;
  due_date?: string;
  completed_at?: string;
  ai_generated: boolean;
  created_by_actor_name?: string;
  createdAt: string;
}

export interface TimelineItem {
  kind: "activity" | "message" | "email";
  [key: string]: any;
}

interface Ok<T = undefined> {
  status: boolean;
  message?: string;
  total?: number;
  data?: T;
}

export const errorText = (e: unknown, fallback = "Something went wrong"): string => {
  if (e && typeof e === "object" && "message" in e) {
    const m = (e as { message: unknown }).message;
    if (typeof m === "string" && m.trim()) return m;
  }
  return fallback;
};

export const currentOrgId = (): string =>
  typeof window !== "undefined" ? localStorage.getItem("organization_id") || "" : "";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function call<T>(
  method: Method,
  url: string,
  options: { params?: Record<string, string | number | undefined>; data?: unknown; file?: any } = {}
): Promise<T> {
  const res = await apiService({ method, url, params: options.params, data: options.data, file: options.file });
  return res.data as T;
}

export const leadApi = {
  list: (org: string, filters: { status?: string; assigned_to?: string; search?: string; page?: number; limit?: number } = {}) =>
    call<Ok<Lead[]>>("GET", "api/v1/crm/leads", { params: { organization_id: org, ...filters } }),
  get: (org: string, leadId: string) => call<Ok<Lead>>("GET", `api/v1/crm/leads/${leadId}`, { params: { organization_id: org } }),
  create: (org: string, input: Partial<Lead>) => call<Ok<Lead>>("POST", "api/v1/crm/leads", { data: { organization_id: org, ...input } }),
  update: (org: string, leadId: string, input: Partial<Lead>) =>
    call<Ok<Lead>>("PUT", "api/v1/crm/leads", { data: { organization_id: org, lead_id: leadId, ...input } }),
  remove: (org: string, leadId: string) => call<Ok>("DELETE", "api/v1/crm/leads", { data: { organization_id: org, lead_id: leadId } }),
  convert: (org: string, leadId: string, input: { title?: string; value?: number; stage_id?: string } = {}) =>
    call<Ok<Deal>>("POST", `api/v1/crm/leads/${leadId}/convert`, { data: { organization_id: org, ...input } }),
  importFromContacts: (org: string, contactIds?: string[]) =>
    call<Ok<{ createdCount: number }>>("POST", "api/v1/crm/leads/import/contacts", { data: { organization_id: org, contact_ids: contactIds } }),
  importCsv: (org: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return call<Ok<{ createdCount: number; totalRows: number }>>("POST", "api/v1/crm/leads/import/csv", {
      params: { organization_id: org },
      data: form,
      file: true,
    });
  },
};

export const pipelineStageApi = {
  list: (org: string) => call<Ok<PipelineStage[]>>("GET", "api/v1/crm/pipeline-stages", { params: { organization_id: org } }),
  create: (org: string, input: Partial<PipelineStage>) =>
    call<Ok<PipelineStage>>("POST", "api/v1/crm/pipeline-stages", { data: { organization_id: org, ...input } }),
  update: (org: string, stageId: string, input: Partial<PipelineStage>) =>
    call<Ok<PipelineStage>>("PUT", "api/v1/crm/pipeline-stages", { data: { organization_id: org, stage_id: stageId, ...input } }),
  remove: (org: string, stageId: string) =>
    call<Ok>("DELETE", "api/v1/crm/pipeline-stages", { data: { organization_id: org, stage_id: stageId } }),
};

export const dealApi = {
  list: (org: string, filters: { stage_id?: string; status?: string; assigned_to?: string; page?: number; limit?: number } = {}) =>
    call<Ok<Deal[]>>("GET", "api/v1/crm/deals", { params: { organization_id: org, ...filters } }),
  get: (org: string, dealId: string) => call<Ok<Deal>>("GET", `api/v1/crm/deals/${dealId}`, { params: { organization_id: org } }),
  create: (org: string, input: Partial<Deal>) => call<Ok<Deal>>("POST", "api/v1/crm/deals", { data: { organization_id: org, ...input } }),
  update: (org: string, dealId: string, input: Partial<Deal>) =>
    call<Ok<Deal>>("PUT", "api/v1/crm/deals", { data: { organization_id: org, deal_id: dealId, ...input } }),
  updateStage: (org: string, dealId: string, stageId: string) =>
    call<Ok<Deal>>("PATCH", "api/v1/crm/deals/stage", { data: { organization_id: org, deal_id: dealId, stage_id: stageId } }),
  remove: (org: string, dealId: string) => call<Ok>("DELETE", "api/v1/crm/deals", { data: { organization_id: org, deal_id: dealId } }),
};

export const crmActivityApi = {
  timeline: (org: string, entityType: "lead" | "deal", entityId: string) =>
    call<Ok<TimelineItem[]>>("GET", "api/v1/crm/timeline", { params: { organization_id: org, entity_type: entityType, entity_id: entityId } }),
  create: (org: string, input: { entity_type: "lead" | "deal"; entity_id: string; type?: ActivityType; body?: string; due_date?: string }) =>
    call<Ok<CrmActivity>>("POST", "api/v1/crm/activities", { data: { organization_id: org, ...input } }),
  complete: (org: string, activityId: string) =>
    call<Ok<CrmActivity>>("PATCH", "api/v1/crm/activities/complete", { data: { organization_id: org, activity_id: activityId } }),
  remove: (org: string, activityId: string) =>
    call<Ok>("DELETE", "api/v1/crm/activities", { data: { organization_id: org, activity_id: activityId } }),
};
