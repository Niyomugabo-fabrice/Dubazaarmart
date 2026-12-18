import type { MigrationInterface, QueryRunner } from 'typeorm'

export class BranchesAndBranchOfficers20261128000000 implements MigrationInterface {
  name = 'BranchesAndBranchOfficers20261128000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create branches table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS branches (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        district text NOT NULL DEFAULT '',
        address text NOT NULL DEFAULT '',
        phone text NOT NULL DEFAULT '',
        status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
        is_default boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `)

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS branches_status_idx ON branches (status)
    `)

    // 2. Insert default "Head Office" branch if not present
    await queryRunner.query(`
      INSERT INTO branches (name, district, address, phone, status, is_default)
      SELECT 'Head Office', 'Gasabo', 'KN 3 Ave, Kigali', '+250 788 888 888', 'ACTIVE', true
      WHERE NOT EXISTS (
        SELECT 1 FROM branches WHERE name = 'Head Office' OR is_default = true
      )
    `)

    // 3. Add branch_id to users
    await queryRunner.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES branches(id) ON DELETE SET NULL
    `)
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS users_branch_id_idx ON users (branch_id)
    `)

    // 4. Add branch_id to customers
    await queryRunner.query(`
      ALTER TABLE customers
      ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES branches(id) ON DELETE SET NULL
    `)
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS customers_branch_id_idx ON customers (branch_id)
    `)

    // 5. Add branch_id to orders
    await queryRunner.query(`
      ALTER TABLE orders
      ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES branches(id) ON DELETE SET NULL
    `)
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS orders_branch_id_idx ON orders (branch_id)
    `)

    // 6. Backfill existing orders with default Head Office branch (Approved by user)
    await queryRunner.query(`
      UPDATE orders
      SET branch_id = (
        SELECT id FROM branches WHERE is_default = true OR name = 'Head Office' LIMIT 1
      )
      WHERE branch_id IS NULL
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS orders_branch_id_idx')
    await queryRunner.query('ALTER TABLE orders DROP COLUMN IF EXISTS branch_id')

    await queryRunner.query('DROP INDEX IF EXISTS customers_branch_id_idx')
    await queryRunner.query('ALTER TABLE customers DROP COLUMN IF EXISTS branch_id')

    await queryRunner.query('DROP INDEX IF EXISTS users_branch_id_idx')
    await queryRunner.query('ALTER TABLE users DROP COLUMN IF EXISTS branch_id')

    await queryRunner.query('DROP INDEX IF EXISTS branches_status_idx')
    await queryRunner.query('DROP TABLE IF EXISTS branches')
  }
}
