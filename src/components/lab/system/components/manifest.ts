import generated from "@/data/design-system/component-props.generated.json";
import type { ComponentPropsManifest } from "./types";

/**
 * The props manifest that `pnpm ds:props` writes. JSON imports infer a union
 * per entry (an empty `localTypes` reads as `{ BreadcrumbItem?: undefined }`),
 * so it is typed once here.
 */
export const COMPONENT_PROPS = generated as unknown as ComponentPropsManifest;
