import type { CODEBOOK } from '@/types/constants/codebook'

import { makeQuery } from './formatters'

export interface EndpointProps {
    uid?: string | null
    path?: string | null
    itemUid?: string | null
    query?: Record<string, string | number | boolean | null> | null
    codebook?: CODEBOOK | null | string
}

export const getEndpoints = ({
    uid = '',
    path = '',
    itemUid = '',
    query: q,
    codebook,
}: EndpointProps) => {
    const sanitizedQueryObj = q
        ? Object.fromEntries(
              Object.entries(q).filter(([, v]) => v !== null && v !== undefined && v !== ''),
          )
        : null
    const query = sanitizedQueryObj ? makeQuery(sanitizedQueryObj) : ''
    const uidPart = uid ? '/' + uid : ''
    const endpoints = {
        catalogueCategories: `/catalogue/categories${path}`,
        catalogueCategoryImage: `/catalogue/category/${uid}/image`,
        catalogueItems: `/catalogue/items${query}`,
        catalogueItem: `/catalogue/item${uidPart}`,
        catalogueItemStatistics: `/catalogue/item/${uid}/statistics`,
        catalogueItemsStatistics: `/catalogue/items/statistics`,
        catalogueItemImage: `/catalogue/item/${uid}/image`,
        catalogueCategoryEdit: `/catalogue/category${uidPart}`,
        catalogueCategoryProperties: `/catalogue/category/${uid}/properties${query}`,
        cataloguePhysicalItemProperties: `/catalogue/category/${uid}/physical-item-properties`,
        catalogueCategoryGroup: `/catalogue/category/${uid}/group`,
        catalogueCategoryGroupItem: `/catalogue/category/${uid}/group/${itemUid}`,
        catalogueCategoryGroupProperty: `/catalogue/category/${uid}/group/${itemUid}/property`,
        catalogueCategoryPropertyItem: `/catalogue/category/${uid}/property/${itemUid}`,
        catalogueCategoryPhysicalProperty: `/catalogue/category/${uid}/physical-property`,
        catalogueCategoryPhysicalPropertyItem: `/catalogue/category/${uid}/physical-property/${itemUid}`,
        catalogueOrders: `/catalogue/${uid}/orders`,
        globalSearch: `/global-search${query}`,
        system: `/system${uidPart}`,
        systemCodeGenerate: `/system/systemCode${query}`,
        systemImage: `/system/${uid}/image`,
        systemDetail: uid ? `/system/${uid}` : null,
        systemCanEdit: uid ? `/system/${uid}/can-edit` : null,
        systemPhysicalItem: uid ? `/system/${uid}/physical-item` : null,
        systemSpareParts: uid ? `/system/${uid}/spare-parts` : null,
        systemCodeSave: uid ? `/system/${uid}/system-code` : null,
        // path = relationship type, itemUid = the other (END) system; uid is the START system
        systemRelationshipRemove:
            uid && path && itemUid ? `/system/${uid}/relationships/${path}/${itemUid}` : null,
        physicalItemCatalogueProperties: uid ? `/physical-item/${uid}/catalogue-properties` : null,
        physicalItemOrders: uid ? `/physical-item/${uid}/orders` : null,
        systemItemAdd: `/system/${uid}/item`,
        systemsDetails: `/systems${uidPart}`,
        systemRelationships: `/system/${uid}/relationships`,
        systemRelationship: `/system/relationship${uidPart}`,
        systemsForRelationship: `/systems/for-relationship${query}`,
        systemSubsystemsForRelationship: `/system/${uid}/subsystems/for-relationship`,
        systemSubsystems: uid ? `/system/${uid}/subsystems` : null,
        systemCreate: '/systems',
        systemsList: `/systems${query}`,
        systemCode: `/system/systemCode${query}`,
        orders: `/orders${query}`,
        ordersMinMaxPrice: `/orders/order-lines/min-max-prices`,
        order: `/order${uidPart}`,
        orderLineDelivery: `/order/${uid}/orderline/${itemUid}/delivery`,
        orderLinesDeliverAll: `/order/${uid}/orderlines/delivery`,
        serviceLineDelivery: `/order/${uid}/serviceline/${itemUid}/delivery`,
        serviceLinesDeliverAll: `/order/${uid}/servicelines/delivery`,
        eunforPrint: `/orders/eun-for-print/${uid}${query}`,
        codebook: `/codebook/${path}${query}`,
        codebooks: `/codebooks${query}`,
        links: `/files/links/${uid}`,
        link: `/files/link/${uid}`,
        history: `/system/${uid}/history`,
        systemTypeGroupTypes: `/system/system-type-group/${uid}/system-types`,
        systemTypeGroups: `/system/system-type-groups`,
        systemTypeGroup: `/system/system-type-group${uidPart}`,
        systemTypeGroupsTree: `/system/system-type-groups/tree${query}`,
        codebookTree: `/codebook/${codebook}/tree${query}`,
        codebookExport: `/codebook/${codebook}/export`,
        generalGraph: `/general/${uid}/graph`,
        recalculateSpareParts: '/systems/recalculate-spare-parts',
        systemsReload: '/systems/reload',
        physicalItemMove: `/physical-item/move`,
        physicalItemReplace: `/physical-item/replace`,
        // item placement (Stock/Trash containers + single placement command)
        facilityDefaultSystems: '/facility/default-systems',
        physicalItems: `/physical-items${query}`,
        physicalItemPlacement: uid ? `/physical-item/${uid}/placement${query}` : null,
        systemFilesCopy: `/api/system/images/copy`,
        systemsMove: `/systems/move`,
        systemsCopy: '/systems/copy',
        publication: `/publication${uidPart}`,
        publications: `/publications${query}`,
        researcher: `/researcher${uidPart}`,
        researchers: `/researchers${query}`,
        researchersExport: `/researchers/export${query}`,
        grant: `/grant${uidPart}`,
        grants: `/grants${query}`,
        grantsExport: `/grants/export${query}`,
        generateUUID: '/uuid/v4',
        serviceType: `/catalogue/service/type${uidPart}`,
        serviceTypeList: `/catalogue/service/types${query}`,
        sparePartUse: `/system/${uid}/assign-spare`,
        catalogueNumberUniqueCheck: `/catalogue/item/catalogue-number/unique${query}`,
        systemCodes: `/systems/system-codes${query}`,
        systemCodesCreate: `/systems/system-codes`,
        systemCodesPreview: `/systems/system-codes/preview${query}`,
        systemsHierarchy: `/systems/hierarchy`,
        systemLeaves: uid ? `/system/${uid}/leaves${query}` : null,
        systemLeavesCount: uid ? `/system/${uid}/leaves/count${query}` : null,
        systemGraph: `/system/${uid}/graph${query}`,
        systemRelationshipsBatch: '/system/relationships/batch',
        publicationsExport: `/publications/export${query}`,
        rivValidate: `/publications/export/riv/validate${query}`,
        rivExport: `/publications/export/riv${query}`,
        systemsExportCsv: `/systems/export-to-csv${query}`,
        zone: `/zones${uidPart}`,
        zones: `/zones${query}`,
        zonesImport: '/zones/import',
        teams: `/teams${query}`,
        teamDetail: `/teams${uidPart}`,
        teamMembers: uid ? `/teams/${uid}/members` : null,
        teamMember: uid && itemUid ? `/teams/${uid}/members/${itemUid}` : null,
        teamAssignableUsers: `/teams/assignable-users${query}`,
        cronHistory: '/cron/history',
        cronSyncEmployees: '/cron/sync-employees',
    }
    return endpoints
}
