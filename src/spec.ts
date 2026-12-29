/**
 * `@tonycodes-ui/mortar/spec` — Declarative flat-graph UI spec validator,
 * JSON Pointer resolver, and stateless React renderer for agent-authored UIs.
 *
 * Zero extra runtime dependencies. Pure DOM-free validation and resolution
 * functions can be run directly in Node tests without React or a browser.
 */
import {
  createContext,
  createElement,
  Fragment,
  useContext,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  Kanban,
  type KanbanColumn,
  type KanbanItem,
  type KanbanProps,
} from "./kanban.js";
import { Card, Section, Stack, Text } from "./layout.js";
import {
  Badge,
  Button,
  EmptyState,
  Notice,
  type ButtonProps,
} from "./primitives.js";

export interface JsonPointerRef {
  $ref: string;
}

export interface ActionDescriptor {
  name: string;
  payload?: Record<string, unknown>;
}

export interface VisibleWhen {
  pointer: string;
  equals?: unknown;
  truthy?: boolean;
}

export interface RepeatBinding {
  from: string;
  as: string;
}

export interface SurfaceNode {
  type: string;
  props?: Record<string, unknown>;
  children?: string[];
  repeat?: RepeatBinding;
  visibleWhen?: VisibleWhen;
}

export interface SurfaceSpec {
  surfaceId: string;
  root: string;
  nodes: Record<string, SurfaceNode>;
}

export interface SpecValidationError {
  code:
    | "missing_root"
    | "unknown_type"
    | "dangling_child"
    | "cycle"
    | "invalid_pointer";
  nodeId?: string;
  message: string;
}

export interface SpecValidationResult {
  valid: boolean;
  errors: SpecValidationError[];
}

export function isPointerRef(value: unknown): value is JsonPointerRef {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === 1 &&
    typeof (value as { $ref?: unknown }).$ref === "string"
  );
}

export function isValidPointer(pointer: string): boolean {
  return pointer === "" || pointer.startsWith("/");
}

/** Resolve an RFC 6901 JSON Pointer against an arbitrary state object. */
export function resolvePointer(state: unknown, pointer: string): unknown {
  if (pointer === "") return state;
  if (!pointer.startsWith("/")) return undefined;
  const parts = pointer
    .slice(1)
    .split("/")
    .map((p) => p.replaceAll("~1", "/").replaceAll("~0", "~"));
  let cur: unknown = state;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    if (Array.isArray(cur)) {
      const idx = Number(part);
      cur = Number.isInteger(idx) ? cur[idx] : undefined;
    } else if (typeof cur === "object") {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return cur;
}

/** Recursively resolve any `{ $ref: "/path" }` leaves inside a props object. */
export function resolveProps(
  value: unknown,
  state: unknown,
  locals?: Record<string, unknown>,
): unknown {
  if (isPointerRef(value)) {
    const scope =
      locals && value.$ref.startsWith("/$")
        ? resolvePointer(locals, `/${value.$ref.slice(2)}`)
        : resolvePointer(state, value.$ref);
    return scope;
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveProps(item, state, locals));
  }
  if (typeof value === "object" && value !== null) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = resolveProps(v, state, locals);
    }
    return out;
  }
  return value;
}

export function evaluateVisibleWhen(
  cond: VisibleWhen | undefined,
  state: unknown,
  locals?: Record<string, unknown>,
): boolean {
  if (!cond) return true;
  const val = cond.pointer.startsWith("/$")
    ? resolvePointer(locals, `/${cond.pointer.slice(2)}`)
    : resolvePointer(state, cond.pointer);
  if (cond.equals !== undefined) return val === cond.equals;
  if (cond.truthy !== undefined) return Boolean(val) === cond.truthy;
  return Boolean(val);
}

function collectPointers(value: unknown, out: string[]): void {
  if (isPointerRef(value)) {
    out.push(value.$ref);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectPointers(item, out);
  } else if (typeof value === "object" && value !== null) {
    for (const v of Object.values(value)) collectPointers(v, out);
  }
}

/**
 * Pure static validator for a flat `SurfaceSpec`: checks root existence,
 * optional allowed component types, dangling child IDs, cycles, and JSON Pointers.
 */
export function validateSurfaceSpec(
  spec: SurfaceSpec,
  allowedTypes?: ReadonlySet<string> | readonly string[],
): SpecValidationResult {
  const errors: SpecValidationError[] = [];
  const allowed =
    allowedTypes === undefined
      ? null
      : allowedTypes instanceof Set
        ? allowedTypes
        : new Set(allowedTypes);

  if (!spec.root || !spec.nodes[spec.root]) {
    errors.push({
      code: "missing_root",
      message: `Root node "${spec.root}" does not exist in spec "${spec.surfaceId}".`,
    });
  }

  for (const [id, node] of Object.entries(spec.nodes)) {
    if (allowed && !allowed.has(node.type)) {
      errors.push({
        code: "unknown_type",
        nodeId: id,
        message: `Node "${id}" uses unknown component type "${node.type}".`,
      });
    }
    for (const childId of node.children ?? []) {
      if (!spec.nodes[childId]) {
        errors.push({
          code: "dangling_child",
          nodeId: id,
          message: `Node "${id}" references missing child "${childId}".`,
        });
      }
    }
    if (node.visibleWhen && !isValidPointer(node.visibleWhen.pointer)) {
      errors.push({
        code: "invalid_pointer",
        nodeId: id,
        message: `Node "${id}" has invalid visibleWhen pointer "${node.visibleWhen.pointer}".`,
      });
    }
    if (node.repeat && !isValidPointer(node.repeat.from)) {
      errors.push({
        code: "invalid_pointer",
        nodeId: id,
        message: `Node "${id}" has invalid repeat pointer "${node.repeat.from}".`,
      });
    }
    const pointers: string[] = [];
    collectPointers(node.props, pointers);
    for (const ptr of pointers) {
      if (!isValidPointer(ptr)) {
        errors.push({
          code: "invalid_pointer",
          nodeId: id,
          message: `Node "${id}" has invalid $ref pointer "${ptr}".`,
        });
      }
    }
  }

  // Cycle detection via 3-color DFS from every node
  const color = new Map<string, 0 | 1 | 2>();
  const visit = (id: string) => {
    const c = color.get(id) ?? 0;
    if (c === 1) {
      errors.push({
        code: "cycle",
        nodeId: id,
        message: `Cycle detected involving node "${id}".`,
      });
      return;
    }
    if (c === 2) return;
    color.set(id, 1);
    const node = spec.nodes[id];
    for (const childId of node?.children ?? []) {
      if (spec.nodes[childId]) visit(childId);
    }
    color.set(id, 2);
  };
  for (const id of Object.keys(spec.nodes)) visit(id);

  return { valid: errors.length === 0, errors };
}

export type SpecActionHandler = (action: ActionDescriptor) => void;

const SpecActionContext = createContext<SpecActionHandler | undefined>(
  undefined,
);

/** Read the nearest `SurfaceRenderer`'s declarative action dispatcher. */
export function useSpecAction(): SpecActionHandler | undefined {
  return useContext(SpecActionContext);
}

/** Declarative button descriptor for a JSON-driven Kanban item action. */
export interface KanbanSpecAction {
  label: string;
  action: ActionDescriptor;
  variant?: ButtonProps["variant"];
}

/** JSON-serializable Kanban item where callbacks become declarative actions. */
export interface KanbanSpecItem extends Omit<
  KanbanItem,
  "actions" | "onSelect"
> {
  /** Declarative action dispatched when the item title button is activated. */
  selectAction?: ActionDescriptor;
  /** Declarative inline action buttons, or a pre-built ReactNode. */
  actions?: KanbanSpecAction[] | ReactNode;
  onSelect?: () => void;
}

/** JSON-serializable Kanban column where collapse toggling is a declarative action. */
export interface KanbanSpecColumn extends Omit<
  KanbanColumn,
  "items" | "onToggleCollapsed"
> {
  /** Declarative action dispatched when the column's Collapse / Show button is clicked. */
  toggleAction?: ActionDescriptor;
  onToggleCollapsed?: () => void;
  items: KanbanSpecItem[];
}

export interface KanbanSpecProps extends Omit<KanbanProps, "columns"> {
  columns: KanbanSpecColumn[];
}

function isActionDescriptor(value: unknown): value is ActionDescriptor {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as ActionDescriptor).name === "string"
  );
}

function isSpecAction(value: unknown): value is KanbanSpecAction {
  if (typeof value !== "object" || value === null) return false;
  const { label, action } = value as Partial<KanbanSpecAction>;
  return (
    typeof label === "string" &&
    label.trim() !== "" &&
    isActionDescriptor(action)
  );
}

/** A plain data object, which React throws on. Elements and portals are not. */
function isPlainData(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  if (typeof (value as { $$typeof?: unknown }).$$typeof === "symbol")
    return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Specs are written by agents and often streamed, so entries can be partial:
 * valid actions become buttons, React nodes stay, and the rest is dropped.
 */
function renderSpecActions(
  actions: unknown,
  onAction?: SpecActionHandler,
  buttonProps?: Pick<ButtonProps, "size" | "variant">,
): ReactNode {
  const nodes = (Array.isArray(actions) ? actions.flat(Infinity) : [actions])
    .map((entry, idx): ReactNode => {
      if (isSpecAction(entry))
        return onAction
          ? createElement(
              Button,
              {
                ...buttonProps,
                key: `${entry.action.name}-${idx}`,
                variant: entry.variant ?? buttonProps?.variant,
                onClick: () => onAction(entry.action),
              },
              entry.label,
            )
          : null;
      return isPlainData(entry) ? null : (entry as ReactNode);
    })
    .filter((node) => node != null && typeof node !== "boolean" && node !== "");
  return nodes.length > 0 ? createElement(Fragment, null, ...nodes) : undefined;
}

/**
 * Pure adapter translating declarative JSON Kanban columns/items
 * (`selectAction`, `toggleAction`, `actions: KanbanSpecAction[]`) into
 * `KanbanProps` wired to `onAction`.
 */
export function adaptKanbanSpecProps(
  props: KanbanSpecProps,
  onAction?: SpecActionHandler,
): KanbanProps {
  const columns: KanbanColumn[] = (props.columns ?? []).map((col) => {
    const { toggleAction, onToggleCollapsed, items, ...colRest } = col;
    const adaptedItems: KanbanItem[] = (items ?? []).map((item) => {
      const { selectAction, onSelect, actions, ...itemRest } = item;
      const resolvedOnSelect =
        onSelect ??
        (onAction && isActionDescriptor(selectAction)
          ? () => onAction(selectAction)
          : undefined);
      return {
        ...itemRest,
        actions: renderSpecActions(actions, onAction, {
          size: "sm",
          variant: "secondary",
        }),
        onSelect: resolvedOnSelect,
      };
    });

    const resolvedToggle =
      onToggleCollapsed ??
      (onAction && isActionDescriptor(toggleAction)
        ? () => onAction(toggleAction)
        : undefined);

    return {
      ...colRest,
      onToggleCollapsed: resolvedToggle,
      items: adaptedItems,
    };
  });

  return {
    ...props,
    columns,
  };
}

/** Declarative `Kanban` adapter for `SurfaceRenderer` specs. */
export function KanbanSpec(props: KanbanSpecProps): ReactNode {
  const onAction = useSpecAction();
  return createElement(Kanban, adaptKanbanSpecProps(props, onAction));
}

export interface ButtonSpecProps extends ButtonProps {
  /** Dispatched on click. When given, the button shows only if it can run. */
  action?: ActionDescriptor;
}

/** Declarative `Button` adapter: no control that can't do anything. */
export function ButtonSpec(allProps: ButtonSpecProps): ReactNode {
  const onAction = useSpecAction();
  const { action, ...props } = allProps;
  // No action asked for, e.g. a submit button.
  if (!("action" in allProps)) return createElement(Button, props);
  if (!onAction || !isActionDescriptor(action)) return null;
  return createElement(Button, { ...props, onClick: () => onAction(action) });
}

export interface EmptyStateSpecProps extends Omit<
  ComponentProps<typeof EmptyState>,
  "action"
> {
  /** `{ label, action }`, a bare action with `actionLabel`, or a ReactNode. */
  action?: KanbanSpecAction | ActionDescriptor | ReactNode;
  /** Button label for a bare action. Defaults to the action's name. */
  actionLabel?: string;
}

/** Declarative `EmptyState` adapter: its action becomes a button. */
export function EmptyStateSpec({
  action,
  actionLabel,
  ...props
}: EmptyStateSpecProps): ReactNode {
  const onAction = useSpecAction();
  const label =
    typeof actionLabel === "string" && actionLabel.trim() ? actionLabel : null;
  const entry = isActionDescriptor(action)
    ? { label: label ?? action.name, action }
    : action;
  return createElement(EmptyState, {
    ...props,
    action: renderSpecActions(entry, onAction),
  });
}

export type SpecComponentRegistry = Record<
  string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ComponentType<any>
>;

/** Built-in declarative Mortar component registry for `SurfaceRenderer`. */
export const mortarSpecRegistry: SpecComponentRegistry = {
  Badge,
  Button: ButtonSpec,
  Card,
  EmptyState: EmptyStateSpec,
  Kanban: KanbanSpec,
  Notice,
  Section,
  Stack,
  Text,
};

/** Built-in components that read their own `action` instead of `onClick`. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const readsAction = new Set<ComponentType<any>>([ButtonSpec, EmptyStateSpec]);

/** Extend the built-in Mortar spec registry with app-specific components. */
export function createMortarSpecRegistry(
  extra?: SpecComponentRegistry,
): SpecComponentRegistry {
  return extra
    ? { ...mortarSpecRegistry, ...extra }
    : { ...mortarSpecRegistry };
}

export interface SurfaceRendererProps {
  spec: SurfaceSpec;
  state: Record<string, unknown>;
  /** Component registry. Defaults to `mortarSpecRegistry`. */
  registry?: SpecComponentRegistry;
  onAction?: SpecActionHandler;
}

/**
 * Thin stateless renderer for validated flat `SurfaceSpec` graphs.
 * The built-in `Button` and `EmptyState` show their action as a control only
 * when `onAction` is set. For other components, a prop named `action`
 * (`ActionDescriptor`) becomes an `onClick` handler calling `onAction(action)`,
 * or is left out without `onAction`. Also exposes `onAction` via context for
 * composite declarative adapters such as `KanbanSpec`.
 */
export function SurfaceRenderer({
  spec,
  state,
  registry = mortarSpecRegistry,
  onAction,
}: SurfaceRendererProps): ReactNode {
  const renderNode = (
    id: string,
    locals?: Record<string, unknown>,
    keySuffix = "",
  ): ReactNode => {
    const node = spec.nodes[id];
    if (!node) return null;
    if (!evaluateVisibleWhen(node.visibleWhen, state, locals)) return null;

    if (node.repeat) {
      const list = resolvePointer(state, node.repeat.from);
      if (!Array.isArray(list)) return null;
      return createElement(
        Fragment,
        { key: `${id}${keySuffix}` },
        list.map((item, idx) =>
          renderSingle(
            id,
            node,
            { ...locals, [node.repeat!.as]: item, index: idx },
            `${keySuffix}:${idx}`,
          ),
        ),
      );
    }
    return renderSingle(id, node, locals, keySuffix);
  };

  const renderSingle = (
    id: string,
    node: SurfaceNode,
    locals?: Record<string, unknown>,
    keySuffix = "",
  ): ReactNode => {
    const Comp = registry[node.type];
    if (!Comp) return null;
    const resolved = (resolveProps(node.props ?? {}, state, locals) ??
      {}) as Record<string, unknown>;

    const finalProps: Record<string, unknown> = {
      ...resolved,
      key: `${id}${keySuffix}`,
    };

    // Other components get `onClick`, and never the raw descriptor.
    const { action } = resolved;
    if (!readsAction.has(Comp) && isActionDescriptor(action)) {
      delete finalProps.action;
      if (onAction) finalProps.onClick = () => onAction(action);
    }

    const childNodes = (node.children ?? []).map((cid) =>
      renderNode(cid, locals, keySuffix),
    );
    if (childNodes.length > 0) {
      return createElement(Comp, finalProps, ...childNodes);
    }
    return createElement(Comp, finalProps);
  };

  return createElement(
    SpecActionContext.Provider,
    { value: onAction },
    renderNode(spec.root),
  );
}
