import type { MigrationInterface, QueryRunner } from 'typeorm'

export class FreightBatches20261127020000 implements MigrationInterface {
  name = 'FreightBatches20261127020000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create freight_batches table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS freight_batches (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        batch_id text NOT NULL UNIQUE,
        freight_type text NOT NULL CHECK (freight_type IN ('Sea', 'Air')),
        status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED', 'IN_TRANSIT', 'ARRIVED', 'COMPLETED')),
        opened_at timestamptz NOT NULL DEFAULT now(),
        closed_at timestamptz,
        completed_at timestamptz,
        notes text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `)

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS freight_batches_type_status_idx
      ON freight_batches (freight_type, status)
    `)

    // 2. Add batch_id to orders
    await queryRunner.query(`
      ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS batch_id uuid REFERENCES freight_batches(id) ON DELETE SET NULL
    `)

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS orders_batch_id_idx ON orders (batch_id)
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS orders_batch_id_idx')
    await queryRunner.query('ALTER TABLE orders DROP COLUMN IF EXISTS batch_id')
    await queryRunner.query('DROP INDEX IF EXISTS freight_batches_type_status_idx')
    await queryRunner.query('DROP TABLE IF EXISTS freight_batches')
  }
}
