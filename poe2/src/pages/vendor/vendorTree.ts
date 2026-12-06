import {GroupCondition, Settings, VendorNode} from "../../settings";

// The groups of a vendor profile are combined in a tree: a leaf is the index of a group in
// vendorGroups, and a node combines its children with AND or OR.

export type TreePath = number[];

const other = (op: GroupCondition) => op === GroupCondition.AND ? GroupCondition.OR : GroupCondition.AND;

export function getTree(settings: Settings["vendor"]): VendorNode {
  return settings.vendorTree ?? {
    op: GroupCondition.AND,
    children: settings.vendorGroups.map((_, i) => i),
  };
}

export function pathOf(node: VendorNode, leaf: number): TreePath | null {
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child === leaf) return [i];
    if (typeof child !== "number") {
      const sub = pathOf(child, leaf);
      if (sub) return [i, ...sub];
    }
  }
  return null;
}

function updateAt(node: VendorNode, path: TreePath, update: (n: VendorNode) => VendorNode): VendorNode {
  if (path.length === 0) return update(node);
  const [head, ...rest] = path;
  return {
    ...node,
    children: node.children.map((child, i) =>
      i === head && typeof child !== "number" ? updateAt(child, rest, update) : child),
  };
}

export function toggleOp(tree: VendorNode, path: TreePath): VendorNode {
  return updateAt(tree, path, (n) => ({...n, op: other(n.op)}));
}

// Adds the new group next to the leaf, in the same node.
export function addSibling(tree: VendorNode, leaf: number, added: number): VendorNode {
  const path = pathOf(tree, leaf);
  if (!path) return {...tree, children: [...tree.children, added]};
  return updateAt(tree, path.slice(0, -1), (n) => {
    const children = [...n.children];
    children.splice(path[path.length - 1] + 1, 0, added);
    return {...n, children};
  });
}

// Replaces the leaf with a new node holding it and the new group, with the opposite operator.
export function nestWith(tree: VendorNode, leaf: number, added: number): VendorNode {
  const path = pathOf(tree, leaf);
  if (!path) return {...tree, children: [...tree.children, added]};
  return updateAt(tree, path.slice(0, -1), (n) => ({
    ...n,
    children: n.children.map((child) => child === leaf ? {op: other(n.op), children: [leaf, added]} : child),
  }));
}

// Removes the leaf and renumbers the ones after it. A node left empty goes too, and a node left
// with one child is replaced by it.
export function removeLeaf(tree: VendorNode, leaf: number): VendorNode {
  const prune = (node: VendorNode): VendorNode | number | null => {
    const children = node.children.flatMap((child) => {
      if (typeof child === "number") return child === leaf ? [] : [child > leaf ? child - 1 : child];
      const pruned = prune(child);
      return pruned === null ? [] : [pruned];
    });
    if (children.length === 0) return null;
    if (children.length === 1) return children[0];
    return {...node, children};
  };
  const result = prune(tree);
  if (result === null) return {op: tree.op, children: []};
  return typeof result === "number" ? {op: tree.op, children: [result]} : result;
}
