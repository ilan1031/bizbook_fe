// API client for the free invoice generator (/free-invoice). It has its own token key and its own
// axios instance, so it never sends the main app's token and a refusal here never signs anyone out
// of BizBooks.
import axios from "axios";
import config from "./config";
import { deviceId } from "./axiosService";

export const FREE_TOKEN_KEY = "free_invoice_token";
const BASE = `${config.apiBaseUrl}api/v1/free-invoice`;

export type Usage = { email?: string; limit: number; used: number; remaining: number };
export type ApiFailure = { message: string; code?: string; status?: number; me?: Usage };

export const getFreeToken = (): string | null => {
  try {
    return localStorage.getItem(FREE_TOKEN_KEY);
  } catch {
    return null;
  }
};
export const setFreeToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(FREE_TOKEN_KEY, token);
    else localStorage.removeItem(FREE_TOKEN_KEY);
  } catch {
    // Storage blocked: the session lasts until the page is closed.
  }
};

const call = async (method: "get" | "post" | "put" | "delete", path: string, data?: any, token?: string | null) => {
  try {
    const res = await axios({
      method,
      url: `${BASE}${path}`,
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      timeout: 30000,
    });
    return res.data;
  } catch (e: any) {
    const body = e?.response?.data || {};
    const failure: ApiFailure = {
      message: typeof body.message === "string" ? body.message : e?.response ? "Something went wrong. Please try again." : "The server can't be reached. Check your connection and try again.",
      code: body.code,
      status: e?.response?.status,
      me: body.me,
    };
    throw failure;
  }
};

const authed = (method: "get" | "post" | "put" | "delete", path: string, data?: any) => call(method, path, data, getFreeToken());

export const freeSignup = (email: string, password: string, agreeToTerms: boolean) => call("post", "/signup", { email, password, agreeToTerms });
export const freeLogin = (email: string, password: string) => call("post", "/login", { email, password });
export const freeMe = (): Promise<{ me: Usage }> => authed("get", "/me");
export const freeCreateInvoice = (data: any) => authed("post", "/invoices", { data });
export const freeUpdateInvoice = (id: string, data: any) => authed("put", `/invoices/${id}`, { data });
export const freeMarkDownload = (id: string): Promise<{ me: Usage }> => authed("post", `/invoices/${id}/download`);
export type SavedInvoice = { id: string; number: string; client_name: string; total_paise: number; counted: boolean; created_at: string; updated_at: string };
export const freeListInvoices = (): Promise<{ invoices: SavedInvoice[] }> => authed("get", "/invoices");
export const freeGetInvoice = (id: string): Promise<{ invoice: SavedInvoice & { data: any } }> => authed("get", `/invoices/${id}`);
export const freeDeleteInvoice = (id: string): Promise<{ me: Usage }> => authed("delete", `/invoices/${id}`);
export const freeExport = () => authed("get", "/me/export");

// BizBooks users sign in on this page with their usual email/mobile and password, but this page keeps
// its own session: the token is stored under its own key and is never the app's "token", so signing in
// or out here never touches the BizBooks app (and the other way round).
export const BIZ_TOKEN_KEY = "free_invoice_biz_token";
export const getBizToken = (): string | null => {
  try {
    return localStorage.getItem(BIZ_TOKEN_KEY);
  } catch {
    return null;
  }
};
export const setBizToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(BIZ_TOKEN_KEY, token);
    else localStorage.removeItem(BIZ_TOKEN_KEY);
  } catch {
    // Storage blocked: the session lasts until the page is closed.
  }
};

const bizCall = async (path: string, data: any) => {
  try {
    const res = await axios.post(`${config.apiBaseUrl}${path}`, data, { headers: { "X-Device-Id": deviceId() }, timeout: 30000 });
    return res.data;
  } catch (e: any) {
    const body = e?.response?.data || {};
    const failure: ApiFailure = {
      message: typeof body.message === "string" ? body.message : e?.response ? "Something went wrong. Please try again." : "The server can't be reached. Check your connection and try again.",
      code: body.code,
      status: e?.response?.status,
    };
    throw failure;
  }
};
export const bizLogin = (email: string, password: string) => bizCall("api/v1/user/user-login", { email, password });
export const bizVerifyOtp = (otp_session: string, otp: string) => bizCall("api/v1/user/verify-login-otp", { otp_session, otp });

// Is this page's BizBooks sign-in still live? Plain request, so a refusal can't end any other session.
export const bizTokenIsValid = async (): Promise<boolean> => {
  const token = getBizToken();
  if (!token) return false;
  try {
    const res = await axios.get(`${config.apiBaseUrl}api/v1/verify-token`, { headers: { Authorization: `Bearer ${token}`, "X-Device-Id": deviceId() }, timeout: 15000 });
    return res.status === 200;
  } catch {
    return false;
  }
};
