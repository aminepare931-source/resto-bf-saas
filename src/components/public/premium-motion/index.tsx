import type { TemplateProps } from "../shared";
import { MotionSite } from "./engine";
import { AURUM, BRAISE, NEON, TERROIR } from "./variants";

export { TplMotionFastfood } from "./fastfood";
export { TplMotionGrill } from "./grill";
export { TplMotionSignature } from "./signature";
export { TplMotionCafe } from "./cafe";

export const TplMotionAurum = (p: TemplateProps) => <MotionSite {...p} variant={AURUM} />;
export const TplMotionBraise = (p: TemplateProps) => <MotionSite {...p} variant={BRAISE} />;
export const TplMotionNeon = (p: TemplateProps) => <MotionSite {...p} variant={NEON} />;
export const TplMotionTerroir = (p: TemplateProps) => <MotionSite {...p} variant={TERROIR} />;
