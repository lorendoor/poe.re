import {GroupCondition} from "../../settings";
import {addSibling, nestWith, removeLeaf, toggleOp} from "./vendorTree";

const AND = GroupCondition.AND;
const OR = GroupCondition.OR;

describe("vendorTree", () => {
  test("addSibling adds next to the leaf, inside its node", () => {
    const tree = {op: AND, children: [0, {op: OR, children: [1, 2]}]};
    expect(addSibling(tree, 1, 3)).toEqual({op: AND, children: [0, {op: OR, children: [1, 3, 2]}]});
  });

  test("nestWith wraps the leaf and the new group in a node of the opposite operator", () => {
    const tree = {op: AND, children: [0, 1]};
    expect(nestWith(tree, 1, 2)).toEqual({op: AND, children: [0, {op: OR, children: [1, 2]}]});
  });

  test("toggleOp flips the node at the path", () => {
    const tree = {op: AND, children: [0, {op: OR, children: [1, 2]}]};
    expect(toggleOp(tree, [1])).toEqual({op: AND, children: [0, {op: AND, children: [1, 2]}]});
    expect(toggleOp(tree, []).op).toBe(OR);
  });

  test("removeLeaf renumbers later leaves and collapses a node left with one child", () => {
    const tree = {op: AND, children: [0, {op: OR, children: [1, 2]}]};
    expect(removeLeaf(tree, 1)).toEqual({op: AND, children: [0, 1]});
    expect(removeLeaf(tree, 0)).toEqual({op: OR, children: [0, 1]});
  });

  test("removeLeaf keeps a root node when one leaf is left", () => {
    expect(removeLeaf({op: OR, children: [0, 1]}, 0)).toEqual({op: OR, children: [0]});
  });
});
