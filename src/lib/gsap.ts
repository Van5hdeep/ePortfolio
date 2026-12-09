"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

let done = false;
export function registerGsap() {
  if (done || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
  done = true;
}
registerGsap();

export { gsap, ScrollTrigger, SplitText, useGSAP };
