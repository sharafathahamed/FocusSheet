import { randomBytes } from "crypto";

/** Short, URL-safe unique id (not cryptographically sensitive — just a key). */
export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(12).toString("hex")}`;
}
