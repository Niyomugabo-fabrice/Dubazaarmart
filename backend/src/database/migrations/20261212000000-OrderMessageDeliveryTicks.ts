import type { MigrationInterface, QueryRunner } from 'typeorm'

export class OrderMessageDeliveryTicks20261212000000 implements MigrationInterface {
  name = 'OrderMessageDeliveryTicks20261212000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE order_messages
      ADD COLUMN IF NOT EXISTS delivered_at timestamptz DEFAULT now(),
      ADD COLUMN IF NOT EXISTS read_at timestamptz
    `)

    await queryRunner.query(`
      UPDATE order_messages
      SET delivered_at = created_at
      WHERE delivered_at IS NULL
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE order_messages
      DROP COLUMN IF EXISTS read_at,
      DROP COLUMN IF EXISTS delivered_at
    `)
  }
}
