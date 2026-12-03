import { fireEvent, render, screen } from '@testing-library/react'
import { ReactFlowProvider } from '@xyflow/react'
import React from 'react'
import { IntlProvider } from 'react-intl'

import { SystemNode } from '../SystemNode.comp'

// ReactFlow node props minimal mock
const defaultProps = {
    id: 'n1',
    type: 'systemNode' as const,
    selected: false,
    isConnectable: true,
    zIndex: 0,
    positionAbsoluteX: 0,
    positionAbsoluteY: 0,
    data: {
        name: 'Pump A',
        systemCode: 'SYS-001',
        systemLevel: 'KEY_SYSTEMS',
        systemType: 'Pump',
        nodeClasses: 'border-orange-600 bg-orange-50 text-orange-900',
    },
}

const renderNode = (props = defaultProps) =>
    render(
        <IntlProvider
            locale="en"
            messages={{
                'systemHierarchy.graph.selection.source': 'Source',
                'systemHierarchy.graph.selection.target': 'Target',
                'systemHierarchy.graph.actions.expand': 'Expand',
                'systemHierarchy.graph.actions.viewDetail': 'View Detail',
                'systemHierarchy.graph.actions.loadMore': 'Load 10 More',
                'systemHierarchy.copy.copySystem': 'Copy System',
                'systemHierarchy.copy.pasteSystem': 'Paste System',
                'systemHierarchy.delete.menuItem': 'Delete System',
                'systemHierarchy.graph.actions.edit': 'Edit System',
                'systemHierarchy.graph.actions.hierarchyUnknown': 'Tree still loading',
                'systemHierarchy.treeNode.createSubsystem': 'Create subsystem',
                'systemHierarchy.treeNode.convertToFolder': 'Convert to folder',
                'systemHierarchy.treeNode.convertToLeaf': 'Convert to leaf',
                'systemHierarchy.treeNode.convertToLeafDisabled': 'Only an empty folder',
            }}
        >
            <ReactFlowProvider>
                <SystemNode {...(props as any)} />
            </ReactFlowProvider>
        </IntlProvider>,
    )

describe('SystemNode', () => {
    it('renders node name', () => {
        renderNode()
        expect(screen.getByText('Pump A')).toBeInTheDocument()
    })

    it('renders system code badge', () => {
        renderNode()
        expect(screen.getByText('SYS-001')).toBeInTheDocument()
    })

    it('renders system type', () => {
        renderNode()
        expect(screen.getByText('Pump')).toBeInTheDocument()
    })

    it('renders selection badge when selected', () => {
        const props = {
            ...defaultProps,
            data: {
                ...defaultProps.data,
                selected: true,
                selectionIndex: 0,
            },
        }
        renderNode(props)
        expect(screen.getByText('Source')).toBeInTheDocument()
    })

    it('has testid', () => {
        renderNode()
        expect(screen.getByTestId('system-node')).toBeInTheDocument()
    })

    it('shows context menu on right-click with Expand and View Detail', () => {
        renderNode()
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        expect(screen.getByText('Expand')).toBeInTheDocument()
        expect(screen.getByText('View Detail')).toBeInTheDocument()
    })

    it('shows load more action when node has hidden relationships', () => {
        const props = {
            ...defaultProps,
            data: {
                ...defaultProps.data,
                hiddenRelationshipsCount: 5,
                onLoadMore: jest.fn(),
            },
        }

        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))

        expect(screen.getByText('Load 10 More')).toBeInTheDocument()
    })

    it('calls onLoadMore with node id when load more is clicked', () => {
        const onLoadMore = jest.fn()
        const props = {
            ...defaultProps,
            data: {
                ...defaultProps.data,
                hiddenRelationshipsCount: 5,
                onLoadMore,
            },
        }

        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        fireEvent.click(screen.getByText('Load 10 More'))

        expect(onLoadMore).toHaveBeenCalledWith('n1')
    })

    it('renders hidden relationship badge', () => {
        const props = {
            ...defaultProps,
            data: {
                ...defaultProps.data,
                hiddenRelationshipsCount: 5,
            },
        }

        renderNode(props)

        expect(screen.getByTestId('system-node-hidden-badge')).toBeInTheDocument()
        expect(screen.getByText('+5')).toBeInTheDocument()
    })

    it('calls onExpand with node id when Expand is clicked', () => {
        const onExpand = jest.fn()
        const props = {
            ...defaultProps,
            data: { ...defaultProps.data, onExpand },
        }
        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        fireEvent.click(screen.getByText('Expand'))
        expect(onExpand).toHaveBeenCalledWith('n1')
    })

    it('calls onViewDetail with node id when View Detail is clicked', () => {
        const onViewDetail = jest.fn()
        const props = {
            ...defaultProps,
            data: { ...defaultProps.data, onViewDetail },
        }
        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        fireEvent.click(screen.getByText('View Detail'))
        expect(onViewDetail).toHaveBeenCalledWith('n1')
    })

    it('shows Copy System in context menu when onCopySystem provided', () => {
        const props = {
            ...defaultProps,
            data: { ...defaultProps.data, onCopySystem: jest.fn() },
        }
        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        expect(screen.getByText('Copy System')).toBeInTheDocument()
    })

    it('calls onCopySystem with node id when Copy System clicked', () => {
        const onCopySystem = jest.fn()
        const props = {
            ...defaultProps,
            data: { ...defaultProps.data, onCopySystem },
        }
        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        fireEvent.click(screen.getByText('Copy System'))
        expect(onCopySystem).toHaveBeenCalledWith('n1')
    })

    it('shows disabled Paste System when copiedSystemUid equals node id', () => {
        const props = {
            ...defaultProps,
            data: {
                ...defaultProps.data,
                onPasteSystem: jest.fn(),
                copiedSystemUid: 'n1',
            },
        }
        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        const pasteItem = screen.getByTestId('context-paste-system')
        expect(pasteItem).toHaveAttribute('data-disabled')
    })

    it('shows enabled Paste System when copiedSystemUid differs from node id', () => {
        const props = {
            ...defaultProps,
            data: {
                ...defaultProps.data,
                onPasteSystem: jest.fn(),
                copiedSystemUid: 'other-node',
            },
        }
        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        const pasteItem = screen.getByTestId('context-paste-system')
        expect(pasteItem).not.toHaveAttribute('data-disabled')
    })

    it('omits Delete System when onDeleteSystem is not provided', () => {
        renderNode()
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        expect(screen.queryByTestId('context-delete-system')).not.toBeInTheDocument()
    })

    it('calls onDeleteSystem with node id and name when Delete System clicked', () => {
        const onDeleteSystem = jest.fn()
        const props = {
            ...defaultProps,
            data: { ...defaultProps.data, onDeleteSystem },
        }
        renderNode(props)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        fireEvent.click(screen.getByText('Delete System'))
        expect(onDeleteSystem).toHaveBeenCalledWith('n1', 'Pump A')
    })

    it('calls onEdit with node id when Edit System is clicked', () => {
        const onEdit = jest.fn()
        renderNode({ ...defaultProps, data: { ...defaultProps.data, onEdit } } as any)
        fireEvent.contextMenu(screen.getByTestId('system-node'))
        fireEvent.click(screen.getByText('Edit System'))
        expect(onEdit).toHaveBeenCalledWith('n1')
    })

    describe('hierarchy actions', () => {
        const menu = (overrides: Record<string, unknown> = {}) => ({
            canEdit: true,
            canCreate: true,
            isFlagKnown: true,
            canConvertToFolder: true,
            canConvertToLeaf: false,
            onCreateSubsystem: jest.fn(),
            onConvertToFolder: jest.fn(),
            onConvertToLeaf: jest.fn(),
            ...overrides,
        })
        const renderWithMenu = (hierarchyMenu: ReturnType<typeof menu>) => {
            renderNode({ ...defaultProps, data: { ...defaultProps.data, hierarchyMenu } } as any)
            fireEvent.contextMenu(screen.getByTestId('system-node'))
        }

        it('omits the actions when no hierarchy menu is given', () => {
            renderNode()
            fireEvent.contextMenu(screen.getByTestId('system-node'))
            expect(screen.queryByTestId('context-create-system')).not.toBeInTheDocument()
            expect(screen.queryByTestId('context-convert-to-folder')).not.toBeInTheDocument()
        })

        it('creates a subsystem and converts to folder through the bound handlers', () => {
            const hierarchyMenu = menu()
            renderWithMenu(hierarchyMenu)

            fireEvent.click(screen.getByTestId('context-create-system'))
            expect(hierarchyMenu.onCreateSubsystem).toHaveBeenCalled()
        })

        it('enables only the allowed conversion', () => {
            renderWithMenu(menu())
            expect(screen.getByTestId('context-convert-to-folder')).not.toHaveAttribute(
                'data-disabled',
            )
            expect(screen.getByTestId('context-convert-to-leaf')).toHaveAttribute('data-disabled')
            expect(screen.getByTestId('context-convert-to-leaf')).toHaveAttribute(
                'title',
                'Only an empty folder',
            )
        })

        it('converts to leaf when allowed', () => {
            const hierarchyMenu = menu({ canConvertToFolder: false, canConvertToLeaf: true })
            renderWithMenu(hierarchyMenu)
            fireEvent.click(screen.getByTestId('context-convert-to-leaf'))
            expect(hierarchyMenu.onConvertToLeaf).toHaveBeenCalled()
        })

        it('disables create when the level allows no children', () => {
            renderWithMenu(menu({ canCreate: false }))
            expect(screen.getByTestId('context-create-system')).toHaveAttribute('data-disabled')
        })

        it('disables everything without edit rights', () => {
            renderWithMenu(menu({ canEdit: false, canConvertToLeaf: true }))
            expect(screen.getByTestId('context-create-system')).toHaveAttribute('data-disabled')
            expect(screen.getByTestId('context-convert-to-folder')).toHaveAttribute('data-disabled')
            expect(screen.getByTestId('context-convert-to-leaf')).toHaveAttribute('data-disabled')
        })

        it('explains disabled conversions while the tree is still loading', () => {
            renderWithMenu(
                menu({ isFlagKnown: false, canConvertToFolder: false, canConvertToLeaf: false }),
            )
            expect(screen.getByTestId('context-convert-to-folder')).toHaveAttribute(
                'title',
                'Tree still loading',
            )
        })
    })
})
