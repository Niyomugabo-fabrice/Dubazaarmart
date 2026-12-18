import type { TypeOrmModuleOptions } from '@nestjs/typeorm'
import { databaseEntities } from './entities'
import { InitialStoreSchema20261117000000 } from './migrations/20261117000000-InitialStoreSchema'
import { AdminRefreshTokens20261117000001 } from './migrations/20261117000001-AdminRefreshTokens'
import { CustomerPasswordHash20261118000002 } from './migrations/20261118000002-CustomerPasswordHash'
import { SoftDeleteBusinessRecords20261118000003 } from './migrations/20261118000003-SoftDeleteBusinessRecords'
import { ManagerStaffAuthentication20261118000004 } from './migrations/20261118000004-ManagerStaffAuthentication'
import { RemoveCustomerAccounts20261119000001 } from './migrations/20261119000001-RemoveCustomerAccounts'
import { ProductSlugs20261119000002 } from './migrations/20261119000002-ProductSlugs'
import { AnnouncementsManagement20261119000000 } from './migrations/20261119000000-AnnouncementsManagement'
import { OrderAdminNotes20261119213000 } from './migrations/20261119213000-OrderAdminNotes'
import { TestimonialsManagement20261119232000 } from './migrations/20261119232000-TestimonialsManagement'
import { CategoryImages20261119234000 } from './migrations/20261119234000-CategoryImages'
import { HeroSlidesManagement20261120010000 } from './migrations/20261120010000-HeroSlidesManagement'
import { CompanyOrderProductReferences20261120020000 } from './migrations/20261120020000-CompanyOrderProductReferences'
import { WorkerRolesAndPermissions20261126210000 } from './migrations/20261126210000-WorkerRolesAndPermissions'
import { ActivityLogEnhancements20261126220000 } from './migrations/20261126220000-ActivityLogEnhancements'
import { ProductMoqAndListingType20261126224000 } from './migrations/20261126224000-ProductMoqAndListingType'
import { ProductWholesalePrice20261126230000 } from './migrations/20261126230000-ProductWholesalePrice'
import { OrderMtnPaymentAndApproval20261126234000 } from './migrations/20261126234000-OrderMtnPaymentAndApproval'
import { SourcingShippingNegotiation20261127003000 } from './migrations/20261127003000-SourcingShippingNegotiation'
import { FreightBatches20261127020000 } from './migrations/20261127020000-FreightBatches'
import { CustomerAccountsAndNotifications20261127030000 } from './migrations/20261127030000-CustomerAccountsAndNotifications'
import { BranchesAndBranchOfficers20261128000000 } from './migrations/20261128000000-BranchesAndBranchOfficers'
import { OrderMessageDeliveryTicks20261212000000 } from './migrations/20261212000000-OrderMessageDeliveryTicks'

export function databaseOptions(databaseUrl: string): TypeOrmModuleOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: databaseEntities,
    migrations: [
      InitialStoreSchema20261117000000,
      AdminRefreshTokens20261117000001,
      CustomerPasswordHash20261118000002,
      SoftDeleteBusinessRecords20261118000003,
      ManagerStaffAuthentication20261118000004,
      AnnouncementsManagement20261119000000,
      RemoveCustomerAccounts20261119000001,
      ProductSlugs20261119000002,
      OrderAdminNotes20261119213000,
      TestimonialsManagement20261119232000,
      CategoryImages20261119234000,
      HeroSlidesManagement20261120010000,
      CompanyOrderProductReferences20261120020000,
      WorkerRolesAndPermissions20261126210000,
      ActivityLogEnhancements20261126220000,
      ProductMoqAndListingType20261126224000,
      ProductWholesalePrice20261126230000,
      OrderMtnPaymentAndApproval20261126234000,
      SourcingShippingNegotiation20261127003000,
      FreightBatches20261127020000,
      CustomerAccountsAndNotifications20261127030000,
      BranchesAndBranchOfficers20261128000000,
      OrderMessageDeliveryTicks20261212000000,
    ],
    migrationsTableName: 'typeorm_migrations',
    synchronize: false,
    migrationsRun: false,
    dropSchema: false,
    logging: false,
    extra: {
      max: 10,
      application_name: 'dubazaarmart-backend',
      keepAlive: true,
      keepAliveInitialDelayMillis: 5000,
      connectionTimeoutMillis: 30000,
      idleTimeoutMillis: 15000,
    },
  }
}
