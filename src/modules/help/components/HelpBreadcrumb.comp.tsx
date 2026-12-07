import Link from 'next/link'
import { type FC, Fragment } from 'react'

import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

import type { HelpNavItem } from '../utils/helpNav'

interface Props {
    items: HelpNavItem[]
}

export const HelpBreadcrumb: FC<Props> = ({ items }) => (
    <Breadcrumb data-testid="help-breadcrumb" className="min-w-0">
        <BreadcrumbList className="flex-nowrap sm:flex-wrap">
            {items.map((item, index) => {
                const isLast = index === items.length - 1
                return (
                    <Fragment key={item.href}>
                        {index > 0 && <BreadcrumbSeparator />}
                        <BreadcrumbItem className="min-w-0">
                            {isLast ? (
                                <BreadcrumbPage className="truncate">{item.title}</BreadcrumbPage>
                            ) : (
                                <BreadcrumbLink asChild className="truncate">
                                    <Link href={item.href}>{item.title}</Link>
                                </BreadcrumbLink>
                            )}
                        </BreadcrumbItem>
                    </Fragment>
                )
            })}
        </BreadcrumbList>
    </Breadcrumb>
)
