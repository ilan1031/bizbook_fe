"use client";

// Uploaded files are private: the backend serves one only through a short-lived
// link made for the signed-in person. Use these instead of building /uploads URLs.
import React, { useEffect, useState } from "react";
import apiService from "./axiosService";
import config from "./config";

// "invoice/a.png" (or "uploads/invoice/a.png") -> a full link that works for a few minutes.
export async function signedFileUrl(path: string): Promise<string> {
  const res = await apiService({ method: "GET", url: "/api/v1/files/link", params: { path } });
  const url: string = res.data?.data?.url;
  if (!url) throw new Error("Couldn't open the file");
  return url.startsWith("http") ? url : config.apiBaseUrl.replace(/\/+$/, "") + url;
}

// Opens a file in a new tab. The tab is opened straight away (browsers block one
// opened after a wait) and pointed at the link once it is ready.
export async function openFile(path: string): Promise<void> {
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const url = await signedFileUrl(path);
    if (tab) tab.location.href = url;
    else window.location.href = url;
  } catch (e) {
    tab?.close();
    throw e;
  }
}

// An <img> of an uploaded file.
export function SignedImg({ path, alt = "", style }: { path: string; alt?: string; style?: React.CSSProperties }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    signedFileUrl(path)
      .then((u) => live && setSrc(u))
      .catch(() => live && setSrc(""));
    return () => {
      live = false;
    };
  }, [path]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt={alt} style={style} /> : null;
}
