/**
 * Cycle-safe recursive stringification.
 *
 * Frame metadata and aggregate data are both ordinary object graphs, so a value
 * reachable from itself is representable and reachable from plain source. Every
 * recursive descent in a `toString`/`dataString` implementation routes through
 * `renderNested`, so a frame already being rendered higher in the same call
 * renders as its identity instead of recursing until the host stack overflows.
 *
 * The identity fallback follows the convention `meta_string` already uses for
 * the `>>` write-target slot, which prints an id for exactly this reason.
 *
 * A render that does exhaust the host stack unwinds through every level with
 * almost no stack left, where even one more call can overflow. So leaving a
 * level only lowers a count. Nothing is removed on the way out, and what a
 * level recorded is read only while that level is open, so a record left
 * behind marks nothing (#708).
 */

/** The minimum a value must expose to be rendered with cycle detection. */
export interface IIdentified {
  id: string;
}

/** How many nested renders are open. */
let depth = 0;

/** The value each level renders, outermost first. Only the first `depth` are open. */
const open: IIdentified[] = [];

/** The level each value was last rendered at, open or not. */
const levels = new WeakMap<IIdentified, number>();

/**
 * Whether `value` is being rendered: it is the value at the level it was last
 * rendered at, and that level is still open.
 */
const isOpen = (value: IIdentified): boolean => {
  const level = levels.get(value);
  return level !== undefined && level < depth && open[level] === value;
};

/**
 * Renders one nested value, substituting its id if it is already being rendered.
 *
 * @param value the nested value about to be rendered
 * @param render produces the full representation of `value`
 * @returns the rendered representation, or `value.id` when the graph cycles
 */
export function renderNested(
  value: IIdentified,
  render: () => string,
): string {
  if (isOpen(value)) {
    return value.id;
  }
  // With no level open, drop the values the last render went through.
  if (depth === 0) open.length = 0;
  open[depth] = value;
  levels.set(value, depth);
  depth += 1;
  try {
    return render();
  } finally {
    // No call here: this runs while a host stack overflow unwinds.
    depth -= 1;
  }
}
