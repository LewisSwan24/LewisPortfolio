/** One row of a props table, as `pnpm ds:props` writes it. */
export interface PropDoc {
  name: string;
  type: string;
  required: boolean;
  default: string | null;
  description: string | null;
  /** The union shapes that have this prop, when not all of them do. */
  onlyIn?: string[];
}

export interface ComponentDoc {
  id: string;
  name: string;
  file: string;
  description: string | null;
  props: PropDoc[];
  inherits: string[];
  localTypes: Record<string, PropDoc[]>;
  union?: string[];
}

export interface ComponentPropsManifest {
  generatedBy: string;
  components: ComponentDoc[];
}

export interface ComponentCopy {
  summary: string;
  interaction?: string;
  states: Record<string, string>;
  samples?: Record<string, string>;
}

/** The `labSystemComponents` message namespace. */
export interface GalleryCopy {
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  title: string;
  intro: string;
  back: string;
  contents: string;
  source: string;
  states: string;
  props: string;
  interaction: string;
  noProps: string;
  inherits: string;
  union: string;
  propsCaption: string;
  fieldsCaption: string;
  columns: { prop: string; type: string; default: string; notes: string };
  required: string;
  optional: string;
  onlyIn: string;
  commentsNote: string;
  generated: string;
  components: Record<string, ComponentCopy>;
}
