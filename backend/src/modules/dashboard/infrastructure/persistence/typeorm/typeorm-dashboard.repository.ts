import { Injectable } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import { DataSource } from 'typeorm'
import type { DashboardRange, DashboardRepository } from '../../../domain/dashboard.repository'

@Injectable()
export class TypeOrmDashboardRepository implements DashboardRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async read(range: DashboardRange, branchId?: string): Promise<Record<string, unknown>> {
    const days = range === '30d' ? 30 : 7
    const branchFilter = branchId && branchId !== 'ALL' ? ' AND branch_id = $1::uuid' : ''
    const branchParams = branchId && branchId !== 'ALL' ? [branchId] : []

    // 1. Summary
    const summaryQuery = `
      SELECT
        COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'PAID'), 0) AS total_revenue,
        COALESCE(SUM(total_amount) FILTER (WHERE created_at::date = CURRENT_DATE AND payment_status = 'PAID'), 0) AS todays_revenue,
        COALESCE(SUM(total_amount) FILTER (WHERE payment_status IN ('PENDING', 'PROCESSING', 'WAITING_APPROVAL')), 0) AS expected_revenue,
        COUNT(*) AS total_orders,
        COUNT(*) FILTER (WHERE status = 'PENDING_PAYMENT' OR status = 'WAITING_APPROVAL') AS pending_orders,
        COUNT(*) FILTER (WHERE payment_status = 'PAID') AS paid_orders,
        COUNT(*) FILTER (WHERE status = 'DELIVERED') AS completed_orders,
        (SELECT COUNT(DISTINCT LOWER(email)) FROM orders WHERE email <> '' ${branchFilter}) AS total_customers,
        (SELECT COUNT(*) FROM products WHERE active = TRUE) AS total_products,
        (SELECT COUNT(*) FROM products WHERE quantity <= 5 AND active = TRUE) AS low_stock
      FROM orders
      WHERE 1=1 ${branchFilter}`

    // 2. Orders
    const ordersQuery = `
      SELECT o.id, o.customer_name AS customer, o.total_amount AS amount,
        o.status, o.created_at AS date, o.order_type AS "orderType", o.payment_status AS "paymentStatus",
        b.name AS "branchName", o.branch_id AS "branchId",
        COUNT(oi.id)::int AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN branches b ON b.id = o.branch_id
      WHERE 1=1 ${branchFilter.replace(/branch_id/g, 'o.branch_id')}
      GROUP BY o.id, o.customer_name, o.order_type, o.payment_status, b.name, o.branch_id
      ORDER BY o.created_at DESC
      LIMIT 100`

    // 3. Branch comparison table
    const branchComparisonQuery = `
      SELECT
        b.id AS "branchId",
        b.name AS "branchName",
        b.district,
        b.status,
        b.is_default AS "isDefault",
        COUNT(o.id)::int AS "totalOrders",
        COUNT(o.id) FILTER (WHERE o.status = 'PENDING_PAYMENT' OR o.status = 'WAITING_APPROVAL' OR o.status = 'RECEIVED' OR o.status = 'UNDER_NEGOTIATION')::int AS "unpaidOrders",
        COUNT(o.id) FILTER (WHERE o.status = 'PENDING' OR o.payment_status = 'PAID')::int AS "paidOrders",
        COUNT(o.id) FILTER (WHERE o.status = 'DELIVERED')::int AS "deliveredOrders",
        COUNT(o.id) FILTER (WHERE o.status = 'CANCELLED')::int AS "cancelledOrders",
        COALESCE(SUM(o.total_amount) FILTER (WHERE o.payment_status = 'PAID'), 0)::numeric AS "totalPaidRevenue"
      FROM branches b
      LEFT JOIN orders o ON o.branch_id = b.id AND o.deleted_at IS NULL
      GROUP BY b.id, b.name, b.district, b.status, b.is_default
      ORDER BY b.is_default DESC, b.name ASC`

    const [summary, orders, products, customers, inventory, revenue, orderPipeline,
      paymentBreakdown, categorySales, topProducts, inventoryHealth, ordersByType, ordersByTypeAndStatus, branchStats] = await Promise.all([
      this.dataSource.query(summaryQuery, branchParams),
      this.dataSource.query(ordersQuery, branchParams),
      this.dataSource.query(`SELECT id, name, brand, category, sku, price, quantity, active, image FROM products ORDER BY created_at DESC LIMIT 200`),
      this.dataSource.query(`
        SELECT
          (ARRAY_AGG(customer_name ORDER BY created_at DESC))[1] AS name,
          LOWER(email) AS email,
          COUNT(*)::int AS orders,
          COALESCE(SUM(total_amount), 0) AS total,
          MIN(created_at) AS joined
        FROM orders
        WHERE email <> '' ${branchFilter}
        GROUP BY LOWER(email)
        ORDER BY MIN(created_at) DESC
        LIMIT 100`, branchParams),
      this.dataSource.query(`SELECT id, name, sku, quantity FROM products ORDER BY quantity ASC, name ASC LIMIT 200`),
      range === '12m'
        ? this.dataSource.query(`
            SELECT TO_CHAR(periods.period_start::date, 'YYYY-MM-DD') AS date, COALESCE(SUM(o.total_amount), 0) AS amount
            FROM generate_series(date_trunc('month', CURRENT_DATE) - INTERVAL '11 months', date_trunc('month', CURRENT_DATE), INTERVAL '1 month') AS periods(period_start)
            LEFT JOIN orders o ON o.created_at >= periods.period_start AND o.created_at < periods.period_start + INTERVAL '1 month' AND o.payment_status = 'PAID' ${branchFilter.replace(/branch_id/g, 'o.branch_id')}
            GROUP BY periods.period_start ORDER BY periods.period_start`, branchParams)
        : this.dataSource.query(`
            SELECT TO_CHAR(periods.period_start::date, 'YYYY-MM-DD') AS date, COALESCE(SUM(o.total_amount), 0) AS amount
            FROM generate_series(CURRENT_DATE - (($1::int - 1) * INTERVAL '1 day'), CURRENT_DATE, INTERVAL '1 day') AS periods(period_start)
            LEFT JOIN orders o ON o.created_at >= periods.period_start AND o.created_at < periods.period_start + INTERVAL '1 day' AND o.payment_status = 'PAID' ${branchFilter ? ` AND o.branch_id = $2::uuid` : ''}
            GROUP BY periods.period_start ORDER BY periods.period_start`, branchFilter ? [days, branchId] : [days]),
      this.dataSource.query(`SELECT status AS label, COUNT(*)::int AS value FROM orders WHERE 1=1 ${branchFilter} GROUP BY status ORDER BY COUNT(*) DESC`, branchParams),
      this.dataSource.query(`SELECT payment_status AS label, COUNT(*)::int AS value, COALESCE(SUM(total_amount), 0) AS amount FROM orders WHERE 1=1 ${branchFilter} GROUP BY payment_status ORDER BY COUNT(*) DESC`, branchParams),
      this.dataSource.query(`
        SELECT COALESCE(NULLIF(oi.category, ''), 'Uncategorized') AS label,
          SUM(oi.quantity)::int AS value, COALESCE(SUM(oi.line_total), 0) AS amount
        FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.payment_status = 'PAID' ${branchFilter.replace(/branch_id/g, 'o.branch_id')}
        GROUP BY COALESCE(NULLIF(oi.category, ''), 'Uncategorized') ORDER BY amount DESC LIMIT 6`, branchParams),
      this.dataSource.query(`
        SELECT COALESCE(NULLIF(oi.product_name, ''), 'Unknown product') AS label,
          SUM(oi.quantity)::int AS value, COALESCE(SUM(oi.line_total), 0) AS amount
        FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.payment_status = 'PAID' ${branchFilter.replace(/branch_id/g, 'o.branch_id')}
        GROUP BY COALESCE(NULLIF(oi.product_name, ''), 'Unknown product') ORDER BY value DESC, amount DESC LIMIT 5`, branchParams),
      this.dataSource.query(`
        SELECT health.label, health.sort_order, COUNT(p.id)::int AS value
        FROM (VALUES ('Out of stock', 1), ('Low stock', 2), ('Healthy', 3), ('Inactive', 4)) AS health(label, sort_order)
        LEFT JOIN products p ON CASE WHEN NOT p.active THEN 'Inactive' WHEN p.quantity = 0 THEN 'Out of stock'
          WHEN p.quantity <= 5 THEN 'Low stock' ELSE 'Healthy' END = health.label
        GROUP BY health.label, health.sort_order ORDER BY health.sort_order`),
      this.dataSource.query(`
        SELECT
          LOWER(COALESCE(NULLIF(order_type, ''), 'shopping')) AS "orderType",
          COUNT(*)::int AS total
        FROM orders
        WHERE 1=1 ${branchFilter}
        GROUP BY LOWER(COALESCE(NULLIF(order_type, ''), 'shopping'))`, branchParams),
      this.dataSource.query(`
        SELECT
          LOWER(COALESCE(NULLIF(order_type, ''), 'shopping')) AS "orderType",
          status,
          COUNT(*)::int AS total
        FROM orders
        WHERE 1=1 ${branchFilter}
        GROUP BY LOWER(COALESCE(NULLIF(order_type, ''), 'shopping')), status`, branchParams),
      this.dataSource.query(branchComparisonQuery),
    ])
    return { summary, orders, products, customers, inventory, revenue, orderPipeline, paymentBreakdown, categorySales, topProducts, inventoryHealth, ordersByType, ordersByTypeAndStatus, branchStats }
  }
}
