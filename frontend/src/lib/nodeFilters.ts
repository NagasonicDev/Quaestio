import type { CourseNode } from "../api/types.ts";

/**
 * Return the literal hierarchy picks that exist in the tree, in pre-order.
 * The query layer ANDs these ids, each matching a question classified
 * anywhere in that node's subtree, so ancestor picks are harmless:
 * AND-subtree(child) already implies AND-subtree(ancestor).
 */
export function effectiveNodeFilterIds(nodes: CourseNode[], selectedIds: Iterable<string>): string[] {
  const selected = new Set(selectedIds);
  const effective: string[] = [];

  function visit(node: CourseNode) {
    if (selected.has(node.node_id)) effective.push(node.node_id);
    node.children.forEach(visit);
  }

  nodes.forEach(visit);
  return effective;
}

/**
 * Restore saved filters written as expanded id lists: those include every
 * descendant, which would show whole branches ticked under subtree matching.
 * Keep only the topmost picks that still cover the same set.
 */
export function collapseSelectedNodeIds(nodes: CourseNode[], ids: Iterable<string>): string[] {
  const selected = new Set(ids);
  const out: string[] = [];

  function allSelected(node: CourseNode): boolean {
    return selected.has(node.node_id) && node.children.every(allSelected);
  }

  function visit(node: CourseNode) {
    if (selected.has(node.node_id)) {
      out.push(node.node_id);
      if (allSelected(node)) return;
    }
    node.children.forEach(visit);
  }

  nodes.forEach(visit);
  return out;
}
