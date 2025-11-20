CREATE TYPE "public"."aggregate_type" AS ENUM('ORDER', 'SYNC_RECORD', 'RECONCILIATION');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('ORDER_RECEIVED_FROM_ERP', 'ORDER_VALIDATED', 'ORDER_QUEUED_FOR_WMS', 'ORDER_SENT_TO_WMS', 'ORDER_ACKNOWLEDGED_BY_WMS', 'ORDER_FAILED_WMS_PUSH', 'WMS_STATUS_UPDATED', 'RECONCILIATION_DISCREPANCY_DETECTED');--> statement-breakpoint
CREATE TYPE "public"."issue_status" AS ENUM('NO_ISSUE', 'UNRESOLVED', 'RESOLVED');--> statement-breakpoint
CREATE TYPE "public"."sync_state" AS ENUM('PENDING_SYNC', 'SENT_TO_WMS', 'ACKNOWLEDGED_BY_WMS', 'FAILED');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "event_type" NOT NULL,
	"aggregate_id" text NOT NULL,
	"aggregate_type" "aggregate_type" NOT NULL,
	"payload" jsonb NOT NULL,
	"metadata" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mabang_order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"mabang_sku" text,
	"quantity" integer NOT NULL,
	"platform_sku" text,
	"erp_order_item_id" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mabang_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"platform_order_id" text,
	"shop_id" text NOT NULL,
	"order_status" text,
	"track_number" text,
	"country_code" text,
	"issue_status" "issue_status" DEFAULT 'NO_ISSUE' NOT NULL,
	"is_manual_hold" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "mabang_orders_platform_order_id_unique" UNIQUE("platform_order_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"erp_order_id" text NOT NULL,
	"organization_id" text NOT NULL,
	"channel_id" text NOT NULL,
	"delivery_address" jsonb NOT NULL,
	"lines" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "orders_erp_order_id_unique" UNIQUE("erp_order_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "reconciliation_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_at" timestamp DEFAULT now() NOT NULL,
	"summary" jsonb NOT NULL,
	"discrepancies" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sync_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ecomflow_order_id" uuid NOT NULL,
	"erp_order_id" text NOT NULL,
	"mabang_order_id" text,
	"state" "sync_state" DEFAULT 'PENDING_SYNC' NOT NULL,
	"last_error" text,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"last_sync_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "sync_records_erp_order_id_unique" UNIQUE("erp_order_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mabang_order_items" ADD CONSTRAINT "mabang_order_items_order_id_mabang_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."mabang_orders"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "sync_records" ADD CONSTRAINT "sync_records_ecomflow_order_id_orders_id_fk" FOREIGN KEY ("ecomflow_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
