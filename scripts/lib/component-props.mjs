/**
 * Props tables for the component gallery (v7.2 block 6b), read from the
 * TypeScript source of each component.
 *
 * Pure: it takes source text and returns data. It uses only the TypeScript
 * parser (`createSourceFile`), never the type checker or the file system, so
 * it sees what is written in the component's own file. An imported type stays
 * as its name; a local interface or literal alias is followed.
 */
import path from "node:path";
import ts from "typescript";

/**
 * @typedef {{
 *   name: string,
 *   type: string,
 *   required: boolean,
 *   default: string | null,
 *   description: string | null,
 *   onlyIn?: string[],
 * }} PropDoc
 *
 * @typedef {{
 *   id?: string,
 *   name: string,
 *   file: string,
 *   description: string | null,
 *   props: PropDoc[],
 *   inherits: string[],
 *   localTypes: Record<string, PropDoc[]>,
 *   union?: string[],
 * }} ComponentDoc
 */

/** The components the gallery shows, in page order. */
export const COMPONENT_SOURCES = [
  { id: "button", exportName: "Button", file: "src/components/ui/Button.tsx" },
  { id: "anchor-note", exportName: "AnchorNote", file: "src/components/ui/AnchorNote.tsx" },
  { id: "availability-pill", exportName: "AvailabilityPill", file: "src/components/ui/AvailabilityPill.tsx" },
  { id: "foldable", exportName: "Foldable", file: "src/components/ui/Foldable.tsx" },
  {
    id: "verified-status-badge",
    exportName: "VerifiedStatusBadge",
    file: "src/components/case/deep/VerifiedStatusBadge.tsx",
  },
  { id: "focus-tag-list", exportName: "FocusTagList", file: "src/components/case/deep/VerifiedStatusBadge.tsx" },
  { id: "breadcrumb", exportName: "Breadcrumb", file: "src/components/layout/Breadcrumb.tsx" },
  { id: "skeleton", exportName: "Skeleton", file: "src/components/Skeleton.tsx" },
  { id: "code-block", exportName: "CodeBlock", file: "src/components/CodeBlock.tsx" },
  { id: "diagram-viewer", exportName: "DiagramViewer", file: "src/components/case/DiagramViewer.tsx" },
];

/** @param {ts.Node} node */
function isExported(node) {
  return Boolean(
    ts.canHaveModifiers(node) &&
      ts.getModifiers(node)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
  );
}

/** JSDoc text written directly above a node, or null. @param {ts.Node} node */
function jsDocText(node) {
  // `jsDoc` is set by the parser when parent nodes are kept; it is not in the public types.
  const docs = /** @type {{ jsDoc?: ts.JSDoc[] }} */ (/** @type {unknown} */ (node)).jsDoc;
  if (!docs?.length) return null;
  const text = docs
    .map((d) => ts.getTextOfJSDocComment(d.comment) ?? "")
    .join("\n")
    .trim();
  return text || null;
}

/** Collapse the whitespace a multi-line type is written with. @param {string} text */
function tidy(text) {
  return text.replace(/\s+/g, " ").replace(/;\s*}/g, " }").trim();
}

/**
 * Local declarations the extractor can follow.
 * @param {ts.SourceFile} sf
 */
function collectDeclarations(sf) {
  /** @type {Map<string, ts.InterfaceDeclaration>} */
  const interfaces = new Map();
  /** @type {Map<string, ts.TypeAliasDeclaration>} */
  const aliases = new Map();
  for (const st of sf.statements) {
    if (ts.isInterfaceDeclaration(st)) interfaces.set(st.name.text, st);
    else if (ts.isTypeAliasDeclaration(st)) aliases.set(st.name.text, st);
  }
  return { interfaces, aliases };
}

/** @param {ts.TypeNode} node */
function isLiteralUnion(node) {
  const parts = ts.isUnionTypeNode(node) ? node.types : [node];
  return parts.every((t) => ts.isLiteralTypeNode(t));
}

/**
 * Find the exported component and its first parameter.
 * @param {ts.SourceFile} sf
 * @param {string} exportName
 * @returns {{ node: ts.Node, param: ts.ParameterDeclaration | undefined }}
 */
function findComponent(sf, exportName) {
  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st) && st.name?.text === exportName && isExported(st)) {
      return { node: st, param: st.parameters[0] };
    }
    if (ts.isVariableStatement(st) && isExported(st)) {
      for (const decl of st.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name) || decl.name.text !== exportName) continue;
        const init = decl.initializer;
        if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
          return { node: st, param: init.parameters[0] };
        }
      }
    }
  }
  throw new Error(`No exported component "${exportName}" in ${sf.fileName}`);
}

/**
 * Default values written in the destructured parameter.
 * @param {ts.ParameterDeclaration | undefined} param
 * @param {ts.SourceFile} sf
 */
function destructuredDefaults(param, sf) {
  /** @type {Map<string, string>} */
  const defaults = new Map();
  if (!param || !ts.isObjectBindingPattern(param.name)) return defaults;
  for (const el of param.name.elements) {
    if (el.dotDotDotToken || !el.initializer) continue;
    const key = el.propertyName ?? el.name;
    if (ts.isIdentifier(key)) defaults.set(key.text, el.initializer.getText(sf));
  }
  return defaults;
}

/**
 * The values of an exported literal type in another module: a literal union
 * alias, or `z.infer<typeof Schema>` over `z.enum([...])`. Null otherwise.
 * @param {string} source
 * @param {string} name
 * @returns {string | null}
 */
function literalTypeInModule(source, name) {
  const sf = ts.createSourceFile("module.ts", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const alias = sf.statements.find(
    (st) => ts.isTypeAliasDeclaration(st) && st.name.text === name && isExported(st)
  );
  if (!alias || !ts.isTypeAliasDeclaration(alias)) return null;
  if (isLiteralUnion(alias.type)) return tidy(alias.type.getText(sf));

  const t = alias.type;
  const query = ts.isTypeReferenceNode(t) && t.typeName.getText(sf) === "z.infer" ? t.typeArguments?.[0] : undefined;
  if (!query || !ts.isTypeQueryNode(query) || !ts.isIdentifier(query.exprName)) return null;
  const schemaName = query.exprName.text;
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st)) continue;
    for (const decl of st.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name) || decl.name.text !== schemaName) continue;
      const call = decl.initializer;
      if (!call || !ts.isCallExpression(call) || call.expression.getText(sf) !== "z.enum") return null;
      const list = call.arguments[0];
      if (!list || !ts.isArrayLiteralExpression(list)) return null;
      if (!list.elements.every((e) => ts.isStringLiteral(e))) return null;
      return list.elements.map((e) => JSON.stringify(/** @type {ts.StringLiteral} */ (e).text)).join(" | ");
    }
  }
  return null;
}

/**
 * Imported names and the module each comes from.
 * @param {ts.SourceFile} sf
 */
function collectImports(sf) {
  /** @type {Map<string, { specifier: string, name: string }>} */
  const imports = new Map();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier)) continue;
    const bindings = st.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const el of bindings.elements) {
      imports.set(el.name.text, {
        specifier: st.moduleSpecifier.text,
        name: (el.propertyName ?? el.name).text,
      });
    }
  }
  return imports;
}

/**
 * @typedef {{ readModule?: (specifier: string) => string | null }} ExtractOptions
 */

/**
 * @param {ts.SourceFile} sf
 * @param {ExtractOptions} options
 */
function makeReader(sf, options) {
  const { interfaces, aliases } = collectDeclarations(sf);
  const imports = collectImports(sf);
  /** Local interfaces that props refer to, filled as types are printed. */
  const referenced = new Set();
  /** @type {Map<string, string | null>} */
  const importedCache = new Map();

  /** @param {string} localName */
  function importedLiteral(localName) {
    const imp = imports.get(localName);
    if (!imp || !options.readModule) return null;
    const key = `${imp.specifier}#${imp.name}`;
    if (!importedCache.has(key)) {
      const source = options.readModule(imp.specifier);
      importedCache.set(key, source == null ? null : literalTypeInModule(source, imp.name));
    }
    return importedCache.get(key) ?? null;
  }

  /**
   * Print a type, spelling out literal aliases (local or imported).
   * @param {ts.TypeNode} node
   * @returns {string}
   */
  function typeText(node) {
    if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName) && !node.typeArguments) {
      const name = node.typeName.text;
      const alias = aliases.get(name);
      if (alias && isLiteralUnion(alias.type)) return tidy(alias.type.getText(sf));
      if (interfaces.has(name)) referenced.add(name);
      const imported = importedLiteral(name);
      if (imported) return imported;
    }
    if (ts.isArrayTypeNode(node)) {
      const inner = typeText(node.elementType);
      const needsParens = inner.includes(" | ") && !ts.isParenthesizedTypeNode(node.elementType);
      return `${needsParens ? `(${inner})` : inner}[]`;
    }
    if (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.ReadonlyKeyword) {
      return `readonly ${typeText(node.type)}`;
    }
    if (ts.isUnionTypeNode(node)) return node.types.map(typeText).join(" | ");
    return tidy(node.getText(sf));
  }

  /**
   * @param {ts.NodeArray<ts.TypeElement>} members
   * @returns {PropDoc[]}
   */
  function membersToProps(members) {
    /** @type {PropDoc[]} */
    const props = [];
    for (const m of members) {
      if (!ts.isPropertySignature(m) || !m.name) continue;
      const name = ts.isIdentifier(m.name) || ts.isStringLiteral(m.name) ? m.name.text : m.name.getText(sf);
      props.push({
        name,
        type: m.type ? typeText(m.type) : "unknown",
        required: !m.questionToken,
        default: null,
        description: jsDocText(m),
      });
    }
    return props;
  }

  /**
   * Props of one object shape, following `extends` of local interfaces.
   * @param {ts.TypeNode | ts.InterfaceDeclaration} shape
   * @param {Set<string>} [seen]
   * @returns {{ props: PropDoc[], inherits: string[] }}
   */
  function readShape(shape, seen = new Set()) {
    if (ts.isInterfaceDeclaration(shape)) {
      if (seen.has(shape.name.text)) return { props: [], inherits: [] };
      seen.add(shape.name.text);
      const props = membersToProps(shape.members);
      /** @type {string[]} */
      const inherits = [];
      for (const clause of shape.heritageClauses ?? []) {
        for (const base of clause.types) {
          const baseName = ts.isIdentifier(base.expression) ? base.expression.text : null;
          const local = baseName && !base.typeArguments ? interfaces.get(baseName) : undefined;
          if (local) {
            const inner = readShape(local, seen);
            for (const p of inner.props) if (!props.some((q) => q.name === p.name)) props.push(p);
            inherits.push(...inner.inherits);
          } else {
            inherits.push(tidy(base.getText(sf)));
          }
        }
      }
      return { props, inherits };
    }
    if (ts.isTypeLiteralNode(shape)) return { props: membersToProps(shape.members), inherits: [] };
    if (ts.isTypeReferenceNode(shape) && ts.isIdentifier(shape.typeName)) {
      const name = shape.typeName.text;
      const iface = interfaces.get(name);
      if (iface) return readShape(iface, seen);
      const alias = aliases.get(name);
      if (alias) return readShape(alias.type, seen);
    }
    if (ts.isParenthesizedTypeNode(shape)) return readShape(shape.type, seen);
    // An outside type (imported, or a utility type): its props are not in this file.
    return { props: [], inherits: [tidy(shape.getText(sf))] };
  }

  /**
   * A union of named shapes (`AsButton | AsLink`), or null.
   * @param {ts.TypeNode} node
   * @returns {string[] | null}
   */
  function unionMembers(node) {
    let target = node;
    if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName)) {
      const alias = aliases.get(node.typeName.text);
      if (alias) target = alias.type;
    }
    if (!ts.isUnionTypeNode(target)) return null;
    const names = target.types.map((t) =>
      ts.isTypeReferenceNode(t) && ts.isIdentifier(t.typeName) && interfaces.has(t.typeName.text)
        ? t.typeName.text
        : null
    );
    return names.every(Boolean) ? /** @type {string[]} */ (names) : null;
  }

  /**
   * Merge the shapes of a union: a prop is required only when every shape
   * requires it, and `never` means the shape forbids it.
   * @param {string[]} members
   */
  function readUnion(members) {
    const shapes = members.map((name) => ({ name, ...readShape(/** @type {ts.InterfaceDeclaration} */ (interfaces.get(name))) }));
    /** @type {PropDoc[]} */
    const merged = [];
    for (const shape of shapes) {
      for (const p of shape.props) {
        if (p.type === "never" || merged.some((q) => q.name === p.name)) continue;
        const holders = shapes.filter((s) => s.props.some((q) => q.name === p.name && q.type !== "never"));
        const types = [
          ...new Set(
            holders.map((s) => /** @type {PropDoc} */ (s.props.find((q) => q.name === p.name)).type)
          ),
        ];
        /** @type {PropDoc} */
        const doc = {
          ...p,
          type: types.join(" | "),
          required:
            holders.length === shapes.length &&
            holders.every((s) => /** @type {PropDoc} */ (s.props.find((q) => q.name === p.name)).required),
        };
        if (holders.length < shapes.length) doc.onlyIn = holders.map((s) => s.name);
        merged.push(doc);
      }
    }
    const inherits = shapes.flatMap((s) => s.inherits.map((base) => `${base} (${s.name})`));
    return { props: merged, inherits };
  }

  return { readShape, readUnion, unionMembers, referenced, interfaces, membersToProps };
}

/**
 * Read one exported component's props from its source.
 * @param {string} source
 * @param {string} fileName
 * @param {string} exportName
 * @param {ExtractOptions} [options] `readModule` returns another module's source by its import specifier
 * @returns {ComponentDoc}
 */
export function extractComponentProps(source, fileName, exportName, options = {}) {
  // CRLF (a Windows checkout) and LF (CI) must give the same manifest.
  const text = source.replace(/\r\n?/g, "\n");
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const { node, param } = findComponent(sf, exportName);
  const reader = makeReader(sf, options);

  /** @type {ComponentDoc} */
  const doc = {
    name: exportName,
    file: fileName,
    description: jsDocText(node),
    props: [],
    inherits: [],
    localTypes: {},
  };
  if (!param?.type) return doc;

  const union = reader.unionMembers(param.type);
  const { props, inherits } = union ? reader.readUnion(union) : reader.readShape(param.type);
  if (union) doc.union = union;

  const defaults = destructuredDefaults(param, sf);
  doc.props = props.map((p) => ({ ...p, default: defaults.get(p.name) ?? p.default }));
  doc.inherits = inherits;

  // Interfaces a prop's type names, other than the props shapes themselves.
  const shapeNames = new Set(union ?? []);
  if (ts.isTypeReferenceNode(param.type) && ts.isIdentifier(param.type.typeName)) {
    shapeNames.add(param.type.typeName.text);
  }
  for (const name of [...reader.referenced].sort()) {
    if (shapeNames.has(name)) continue;
    const iface = reader.interfaces.get(name);
    if (iface) doc.localTypes[name] = reader.membersToProps(iface.members);
  }
  return doc;
}

/**
 * The manifest the gallery page reads, built from the real sources.
 * @param {(relPath: string) => string} read  returns a file's text by repo-relative path
 * @param {typeof COMPONENT_SOURCES} [sources]
 */
export function buildComponentPropsManifest(read, sources = COMPONENT_SOURCES) {
  return {
    generatedBy: "pnpm ds:props (scripts/build-component-props.mjs)",
    components: sources.map(({ id, exportName, file }) => ({
      id,
      ...extractComponentProps(read(file), file, exportName, {
        readModule: (specifier) => readProjectModule(read, file, specifier),
      }),
    })),
  };
}

/**
 * Source of a project module by import specifier (`@/…` or relative), or
 * null for a package or a missing file.
 * @param {(relPath: string) => string} read
 * @param {string} fromFile
 * @param {string} specifier
 */
function readProjectModule(read, fromFile, specifier) {
  let base;
  if (specifier.startsWith("@/")) base = `src/${specifier.slice(2)}`;
  else if (specifier.startsWith(".")) base = path.posix.join(path.posix.dirname(fromFile), specifier);
  else return null;
  for (const candidate of [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) {
    try {
      return read(candidate);
    } catch {
      // try the next extension
    }
  }
  return null;
}
