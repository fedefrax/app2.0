export const MAX_SECONDS: number;
export function videoRotation(file: Blob): Promise<number>;
export function rotationIgnored(): Promise<boolean>;
export function rotateFrame(f: { data: string; w: number; h: number }, deg?: number): Promise<{ data: string; w: number; h: number }>;
