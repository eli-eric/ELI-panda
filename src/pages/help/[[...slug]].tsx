import type { GetStaticPaths, GetStaticProps, NextPage } from 'next'
import Head from 'next/head'
import { Fragment } from 'react'
import { useIntl } from 'react-intl'

import { message } from '@/i18n/src/messages'
import type { HelpPageProps } from '@/modules/help/components/HelpPage.comp'
import { HelpPage } from '@/modules/help/components/HelpPage.comp'
import { listHelpDocs, loadHelpPage } from '@/modules/help/server/helpDocs'

type Params = { slug?: string[] }

/** One static page per `docs/user-guide/**.md` (except `_template`), rendered at build time. */
export const getStaticPaths: GetStaticPaths<Params> = async () => ({
    paths: listHelpDocs().map(doc => ({ params: { slug: doc.slug } })),
    fallback: false,
})

export const getStaticProps: GetStaticProps<HelpPageProps, Params> = async ({ params }) => {
    const page = loadHelpPage(params?.slug ?? [])
    return page ? { props: page } : { notFound: true }
}

const HelpRoutePage: NextPage<HelpPageProps> = props => {
    const { formatMessage: fm } = useIntl()
    const pageTitle = props.breadcrumb.at(-1)?.title

    return (
        <Fragment>
            <Head>
                <title>
                    {pageTitle
                        ? `${pageTitle} | ${fm({ id: message.helpPage.title })}`
                        : fm({ id: message.helpPage.head })}
                </title>
            </Head>
            <HelpPage {...props} />
        </Fragment>
    )
}

export default HelpRoutePage
