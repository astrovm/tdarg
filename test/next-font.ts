import { mock } from "bun:test";
import type { Inter as NextInter } from "next/font/google";

type InterCall = (options: Parameters<typeof NextInter>[0]) => { className: string };

// Outside Next the compiler does not load fonts. Record the real call instead.
export const Inter = mock<InterCall>(() => ({ className: "font-inter" }));
