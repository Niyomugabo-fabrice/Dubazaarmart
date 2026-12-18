import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CustomerAccountsAndNotifications20261127030000 implements MigrationInterface {
  name = 'CustomerAccountsAndNotifications20261127030000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create customers table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        email text NOT NULL,
        phone text NOT NULL DEFAULT '',
        password_hash text NOT NULL,
        saved_addresses jsonb NOT NULL DEFAULT '[]'::jsonb,
        notification_preferences jsonb NOT NULL DEFAULT '{"orderUpdates":true,"quotations":true,"promotions":false}'::jsonb,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz
      )
    `)

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS customers_email_idx ON customers (LOWER(email)) WHERE deleted_at IS NULL
    `)

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS customers_phone_idx ON customers (phone)
    `)

    // 2. Add customer_id to orders
    await queryRunner.query(`
      ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES customers(id) ON DELETE SET NULL
    `)

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS orders_customer_id_idx ON orders (customer_id)
    `)

    // 3. Add estimated_arrival_at to freight_batches if not exists
    await queryRunner.query(`
      ALTER TABLE freight_batches
      ADD COLUMN IF NOT EXISTS estimated_arrival_at timestamptz
    `)

    // 4. Create notifications table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
        title text NOT NULL,
        message text NOT NULL,
        type text NOT NULL DEFAULT 'ORDER',
        link text,
        read boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `)

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS notifications_customer_id_created_idx
      ON notifications (customer_id, created_at DESC)
    `)

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS notifications_customer_unread_idx
      ON notifications (customer_id, read)
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS notifications')
    await queryRunner.query('ALTER TABLE freight_batches DROP COLUMN IF EXISTS estimated_arrival_at')
    await queryRunner.query('DROP INDEX IF EXISTS orders_customer_id_idx')
    await queryRunner.query('ALTER TABLE orders DROP COLUMN IF EXISTS customer_id')
    await queryRunner.query('DROP TABLE IF EXISTS customers')
  }
}
