import type { NextPage } from 'next'
import Head from 'next/head'
import { Fragment } from 'react'
import { FormattedMessage } from 'react-intl'

import { DashboardHeader } from '@/components/header/DashboardHeader'
import { message } from '@/i18n/src/messages'
import { DashboardContainer } from '@/modules/dashboard/Dashboard.cont'

const DashboardPage: NextPage = (): JSX.Element => (
    <Fragment>
        <Head>
            <title>
                <FormattedMessage id={message.common.pages.dashboard} />
            </title>
            <meta name="description" content="...." />
        </Head>
        <main className="flex-1 min-h-0 w-full">
            <DashboardHeader showSearch={true} />
            <DashboardContainer />
        </main>
    </Fragment>
)

export default DashboardPage
