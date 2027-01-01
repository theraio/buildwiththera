import type { Service } from "./types.ts";

export const SERVICE_KEYS = ["sd", "ai", "ux", "ps", "dv"] as const;

/** The services the studio offers, in English. */
export const SERVICES: readonly Service[] = [
  {
    key: "sd",
    name: "Software Development",
    body: "Web platforms, internal tools and APIs, built to last and built to change.",
  },
  {
    key: "ai",
    name: "AI for Your Business",
    body: "Custom agents and integrated workflows that take repetitive work off your team’s plate, built around how your business actually runs.",
  },
  {
    key: "ux",
    name: "Product Design",
    body: "Research-led interfaces that make complex work feel simple.",
  },
  {
    key: "ps",
    name: "Business Strategy",
    body: "Discovery, roadmaps and metrics tied to real business outcomes.",
  },
  {
    key: "dv",
    name: "Cloud & DevOps",
    body: "Reliable, observable infrastructure that scales without drama.",
  },
];
