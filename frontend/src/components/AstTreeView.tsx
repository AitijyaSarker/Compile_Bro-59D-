import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ASTNodeData } from "../types/compiler";

interface AstTreeNodeProps {
  node: ASTNodeData;
  label?: string;
  depth?: number;
}

function formatNodeSummary(node: ASTNodeData): string {
  const parts: string[] = [node.kind];
  if (node.declType) parts.push(`${node.declType}`);
  if (node.name) parts.push(node.name);
  if (node.op) parts.push(`'${node.op}'`);
  if (node.value !== undefined) parts.push(String(node.value));
  return parts.join(" ");
}

function getChildren(node: ASTNodeData): Array<{ label?: string; child: ASTNodeData }> {
  const children: Array<{ label?: string; child: ASTNodeData }> = [];
  if (node.statements) {
    for (const stmt of node.statements) {
      children.push({ child: stmt });
    }
  }
  if (node.cond) children.push({ label: "cond", child: node.cond });
  if (node.then) children.push({ label: "then", child: node.then });
  if (node.else) children.push({ label: "else", child: node.else });
  if (node.body) children.push({ label: "body", child: node.body });
  if (node.left) children.push({ label: "left", child: node.left });
  if (node.right) children.push({ label: "right", child: node.right });
  if (node.expr) children.push({ label: "expr", child: node.expr });
  return children;
}

function AstTreeNode({ node, label, depth = 0 }: AstTreeNodeProps) {
  const [expanded, setExpanded] = useState(depth < 4);
  const children = getChildren(node);
  const hasChildren = children.length > 0;

  return (
    <div className="select-text">
      <div
        className="flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs hover:bg-[#1f242c]"
        style={{ paddingLeft: `${depth * 14 + 4}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[#8b949e] hover:text-[#e6edf3]"
            aria-label={expanded ? "Collapse node" : "Expand node"}
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <span className="inline-block w-3.5" />
        )}
        {label && <span className="text-[#8b949e]">{label}:</span>}
        <span className="font-mono font-medium text-[#79c0ff]">{formatNodeSummary(node)}</span>
        {node.type && node.type !== "void" && (
          <span className="rounded bg-[#21262d] px-1.5 py-0.2 font-mono text-[10px] text-[#7ee787]">
            {node.type}
          </span>
        )}
        <span className="ml-auto font-mono text-[10px] text-[#6e7681]">L{node.line}</span>
      </div>
      {hasChildren && expanded && (
        <div>
          {children.map((c, idx) => (
            <AstTreeNode
              key={`${c.child.kind}-${c.child.line}-${idx}`}
              node={c.child}
              label={c.label}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function AstTreeView({ tree }: { tree: ASTNodeData }) {
  return (
    <div className="rounded-md border border-[#30363d] bg-[#0d1117] p-2">
      <AstTreeNode node={tree} />
    </div>
  );
}
