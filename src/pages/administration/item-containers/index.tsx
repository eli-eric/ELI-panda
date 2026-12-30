import type { NextPage } from 'next'
import dynamic from 'next/dynamic'
import Head from 'next/head'
import { Fragment } from 'react'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'

const ItemContainersContainer = dynamic(
    () =>
        import('@/modules/administration/item-containers/ItemContainers.cont').then(
            mod => mod.ItemContainersContainer,
        ),
    { ssr: false },
)

const ItemContainersPage: NextPage = () => {
    const { formatMessage: fm } = useIntl()

    return (
        <Fragment>
            <Head>
                <title>{fm({ id: message.itemContainersPage.head })}</title>
            </Head>
            <ItemContainersContainer />
        </Fragment>
    )
}

export default ItemContainersPage
