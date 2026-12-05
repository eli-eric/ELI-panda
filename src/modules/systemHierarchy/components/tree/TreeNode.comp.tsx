import { ChevronDown, ChevronRight, Folder, FolderOpen } from 'lucide-react'
import type { FC } from 'react'
import { useCallback } from 'react'
import { useIntl } from 'react-intl'

import { Tooltip } from '@/components/Tooltip'
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { message } from '@/i18n/src/messages'
import { cn } from '@/lib/utils'
import { ContainerBadge } from '@/modules/shared/system/item-placement/components/ContainerBadge.comp'
import { canCreateUnder } from '@/modules/shared/system/system-create/utils/systemLevelRules'
import type { SystemLevel } from '@/types/constants/systemLevel'
import { highlightText } from '@/utils'
import { getFontBySystemLevel } from '@/utils/systemLevel'

import { useSystemLeavesCount } from '../../hooks/queries/useSystemLeavesCount'
import type { HierarchyNode } from '../../types'

interface TreeNodeProps {
    node: HierarchyNode
    depth: number
    isExpanded: boolean
    isSelected: boolean
    onToggle: (uid: string) => void
    onSelect: (uid: string) => void
    children?: React.ReactNode
    search?: string
    copiedSystemUid?: string | null
    canEdit?: boolean
    onCopySystem?: (uid: string) => void
    onPasteSystem?: (uid: string) => void
    onCreateSubsystem?: (parentUid: string, parentName: string, parentLevel: SystemLevel) => void
    onDeleteSystem?: (uid: string, name: string) => void
    onConvertToLeaf?: (uid: string, name: string) => void
    /** from the unfiltered tree: not a root and no subsystems */
    canConvertToLeaf?: boolean
}

export const TreeNode: FC<TreeNodeProps> = ({
    node,
    depth,
    isExpanded,
    isSelected,
    onToggle,
    onSelect,
    children,
    search,
    copiedSystemUid,
    canEdit = true,
    onCopySystem,
    onPasteSystem,
    onCreateSubsystem,
    onDeleteSystem,
    onConvertToLeaf,
    canConvertToLeaf = false,
}) => {
    const { formatMessage: fm } = useIntl()
    const hasChildren = node.children.length > 0
    const ChevronIcon = isExpanded ? ChevronDown : ChevronRight
    const FolderIcon = isExpanded ? FolderOpen : Folder
    const { count, isLoading: isLeavesCountLoading } = useSystemLeavesCount(node.uid)

    const handleToggle = useCallback(
        (e: React.MouseEvent) => {
            e.stopPropagation()
            onToggle(node.uid)
        },
        [node.uid, onToggle],
    )

    const handleSelect = useCallback(() => {
        onSelect(node.uid)
    }, [node.uid, onSelect])

    const canPaste = !!copiedSystemUid && copiedSystemUid !== node.uid
    const canCreate = canCreateUnder(node.systemLevel)
    const hasContextMenu =
        !!onCopySystem ||
        !!onPasteSystem ||
        !!onCreateSubsystem ||
        !!onDeleteSystem ||
        !!onConvertToLeaf

    const nodeContent = (
        <div
            className={cn(
                'flex items-center gap-1 py-1 px-2 cursor-pointer rounded-md text-sm transition-colors',
                'hover:bg-accent/50',
                isSelected && 'bg-primary/10 text-primary font-medium',
            )}
            style={{ paddingLeft: `${depth * 16 + 8}px` }}
            onClick={handleSelect}
        >
            {hasChildren ? (
                <button
                    className="shrink-0 p-0.5 rounded hover:bg-accent"
                    onClick={handleToggle}
                    aria-label={isExpanded ? 'Collapse' : 'Expand'}
                >
                    <ChevronIcon className="size-3.5 text-muted-foreground" />
                </button>
            ) : (
                <span className="w-4.5 shrink-0" />
            )}
            <FolderIcon className={cn('size-4 shrink-0', getFontBySystemLevel(node.systemLevel))} />
            <span className="truncate flex-1">
                {search ? highlightText(node.name, search) : node.name}
            </span>
            <ContainerBadge kind={node.isContainer} />
            {/* End systems never appear in the tree, so without this marker there is no
                way to tell which node hides some directly beneath it. Purely an
                indicator — the row already handles clicks. */}
            {node.hasLeafChildren && (
                <Tooltip
                    content={fm({ id: message.systemHierarchy.tree.hasDirectLeaves })}
                    sideOffset={8}
                >
                    {/* The tooltip is hover-only, so without an accessible name the marker
                        would be invisible to screen readers — exactly the users who can
                        least afford to miss the one cue that end systems are hiding here.
                        The padding is the hover target: a bare 6px dot is far too small to
                        hold a pointer on, and the negative margin gives the padding back to
                        the layout so the row looks unchanged. */}
                    <span
                        role="img"
                        aria-label={fm({ id: message.systemHierarchy.tree.hasDirectLeaves })}
                        className="flex shrink-0 items-center justify-center p-1 -m-1"
                        data-testid={`tree-node-direct-leaves-${node.uid}`}
                    >
                        <span aria-hidden className="size-1.5 rounded-full bg-primary/60" />
                    </span>
                </Tooltip>
            )}
            <code className="text-[10px] text-muted-foreground shrink-0 rounded bg-muted px-1 py-0.5">
                {isLeavesCountLoading ? '…' : count}
            </code>
        </div>
    )

    return (
        <div data-testid={`tree-node-${node.uid}`}>
            {hasContextMenu ? (
                <ContextMenu>
                    <ContextMenuTrigger asChild>{nodeContent}</ContextMenuTrigger>
                    <ContextMenuContent>
                        {onCreateSubsystem && (
                            <ContextMenuItem
                                onSelect={() =>
                                    onCreateSubsystem(node.uid, node.name, node.systemLevel)
                                }
                                disabled={!canEdit || !canCreate}
                                data-testid="context-create-system"
                            >
                                {fm({ id: message.systemHierarchy.create.menuItem })}
                            </ContextMenuItem>
                        )}
                        {onCopySystem && (
                            <ContextMenuItem
                                onSelect={() => onCopySystem(node.uid)}
                                disabled={!canEdit}
                                data-testid="context-copy-system"
                            >
                                {fm({ id: message.systemHierarchy.copy.copySystem })}
                            </ContextMenuItem>
                        )}
                        {onPasteSystem && (
                            <ContextMenuItem
                                onSelect={() => onPasteSystem(node.uid)}
                                disabled={!canEdit || !canPaste}
                                data-testid="context-paste-system"
                            >
                                {fm({ id: message.systemHierarchy.copy.pasteSystem })}
                            </ContextMenuItem>
                        )}
                        {onConvertToLeaf && (
                            <ContextMenuItem
                                onSelect={() => onConvertToLeaf(node.uid, node.name)}
                                disabled={!canEdit || !canConvertToLeaf}
                                title={
                                    !canConvertToLeaf
                                        ? fm({
                                              id: message.systemHierarchy.treeNode
                                                  .convertToLeafDisabled,
                                          })
                                        : undefined
                                }
                                data-testid="context-convert-to-leaf"
                            >
                                {fm({ id: message.systemHierarchy.treeNode.convertToLeaf })}
                            </ContextMenuItem>
                        )}
                        {onDeleteSystem && (
                            <>
                                <ContextMenuSeparator />
                                <ContextMenuItem
                                    onSelect={() => onDeleteSystem(node.uid, node.name)}
                                    disabled={!canEdit}
                                    className="text-destructive focus:text-destructive"
                                    data-testid="context-delete-system"
                                >
                                    {fm({ id: message.systemHierarchy.delete.menuItem })}
                                </ContextMenuItem>
                            </>
                        )}
                    </ContextMenuContent>
                </ContextMenu>
            ) : (
                nodeContent
            )}
            {isExpanded && children}
        </div>
    )
}
