import React, { useState, useMemo } from 'react';
import {
  ChevronRight,
  ChevronDown,
  FolderTree,
  Layers,
  Plus,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Package,
} from 'lucide-react';
import type { Category, CategoryHierarchyNode } from '../../types';
import Badge from '../../components/common/Badge';

interface CategoryHierarchyViewProps {
  categories: Category[];
  onViewDetails: (category: Category) => void;
  onEdit: (category: Category) => void;
  onAddSubcategory: (parentCategory: Category) => void;
  onToggleStatus: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export const CategoryHierarchyView: React.FC<CategoryHierarchyViewProps> = ({
  categories,
  onViewDetails,
  onEdit,
  onAddSubcategory,
  onToggleStatus,
  onDelete,
}) => {
  // Build tree from flat list
  const tree = useMemo(() => {
    const map = new Map<number, CategoryHierarchyNode>();
    const roots: CategoryHierarchyNode[] = [];

    // Initialize map
    categories.forEach((cat) => {
      map.set(cat.id, { ...cat, children: [] });
    });

    // Populate children or root list
    categories.forEach((cat) => {
      const node = map.get(cat.id);
      if (!node) return;

      if (cat.parentId && map.has(cat.parentId)) {
        map.get(cat.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  }, [categories]);

  // Expanded nodes state
  const [expandedNodes, setExpandedNodes] = useState<Set<number>>(() => {
    // Default: expand all roots
    return new Set(categories.map((c) => c.id));
  });

  const toggleExpand = (id: number) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedNodes(new Set(categories.map((c) => c.id)));
  };

  const handleCollapseAll = () => {
    setExpandedNodes(new Set());
  };

  // Render node recursively
  const renderNode = (node: CategoryHierarchyNode, depth: number = 0) => {
    const isExpanded = expandedNodes.has(node.id);
    const hasChildren = node.children.length > 0;
    const isRoot = depth === 0;

    return (
      <div key={node.id} className="relative group">
        <div
          className={`flex items-center justify-between p-3.5 my-1.5 rounded-xl border transition-all duration-150 ${
            isRoot
              ? 'bg-white border-slate-200/90 hover:border-indigo-200 hover:shadow-xs'
              : 'bg-slate-50/70 border-slate-200/60 hover:bg-white hover:border-slate-300'
          }`}
          style={{ marginLeft: `${depth * 28}px` }}
        >
          {/* Left section: expand chevron, icon, name, badges */}
          <div className="flex items-center gap-3 min-w-0">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(node.id)}
                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition"
                aria-label={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-indigo-600" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                )}
              </button>
            ) : (
              <div className="w-6 h-6 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
              </div>
            )}

            <div
              className={`p-2 rounded-lg shrink-0 ${
                isRoot
                  ? 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                  : 'bg-sky-50 text-sky-600 border border-sky-100'
              }`}
            >
              {isRoot ? <FolderTree className="w-4 h-4" /> : <Layers className="w-3.5 h-3.5" />}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900 text-sm truncate">{node.name}</span>
                {isRoot && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60 uppercase">
                    Root
                  </span>
                )}
                <Badge variant={node.active ? 'success' : 'neutral'} size="sm">
                  {node.active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              {node.description && (
                <p className="text-xs text-slate-500 truncate max-w-md mt-0.5">
                  {node.description}
                </p>
              )}
            </div>
          </div>

          {/* Right section: metadata counters & actions */}
          <div className="flex items-center gap-4 shrink-0">
            {hasChildren && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-500 font-medium bg-slate-100/80 px-2.5 py-1 rounded-full">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                {node.children.length} {node.children.length === 1 ? 'sub-category' : 'sub-categories'}
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-semibold bg-slate-100 px-2.5 py-1 rounded-full">
              <Package className="w-3.5 h-3.5 text-emerald-600" />
              {node.productCount ?? 0} items
            </span>

            {/* Quick Actions Bar */}
            <div className="flex items-center gap-1 border-l border-slate-200/80 pl-3">
              <button
                type="button"
                onClick={() => onViewDetails(node)}
                title="View Details"
                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
              >
                <Eye className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onAddSubcategory(node)}
                title="Add Subcategory under this"
                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
              >
                <Plus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onEdit(node)}
                title="Edit Category"
                className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
              >
                <Edit2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onToggleStatus(node)}
                title={node.active ? 'Deactivate Category' : 'Activate Category'}
                className={`p-1.5 rounded-lg transition ${
                  node.active
                    ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                    : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                }`}
              >
                {node.active ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <XCircle className="w-4 h-4 text-slate-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onDelete(node)}
                title="Deactivate / Delete"
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Recursive Children */}
        {hasChildren && isExpanded && (
          <div className="relative border-l-2 border-indigo-100 ml-4 pl-1">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Controls: expand/collapse all */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>
          Showing <strong>{tree.length}</strong> top-level category hierarchies ({categories.length} total categories)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExpandAll}
            className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline transition"
          >
            Expand All
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={handleCollapseAll}
            className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline transition"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Tree container */}
      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200/80">
        {tree.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            No categories available to display hierarchy.
          </div>
        ) : (
          tree.map((rootNode) => renderNode(rootNode, 0))
        )}
      </div>
    </div>
  );
};

export default CategoryHierarchyView;
