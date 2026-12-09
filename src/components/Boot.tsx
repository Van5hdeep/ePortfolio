"use client";
import { useEffect } from "react";
import { initCaps } from "@/lib/caps";

export default function Boot() {
  useEffect(() => {
    initCaps();
  }, []);
  return null;
}
