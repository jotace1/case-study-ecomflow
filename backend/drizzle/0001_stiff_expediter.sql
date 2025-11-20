ALTER TYPE "public"."event_type" ADD VALUE 'SYNC_PERMANENTLY_FAILED' BEFORE 'WMS_STATUS_UPDATED';--> statement-breakpoint
ALTER TYPE "public"."event_type" ADD VALUE 'SYNC_RETRY_SUCCESS' BEFORE 'WMS_STATUS_UPDATED';--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "failed_syncs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"erp_order_id" text NOT NULL,
	"job_id" text NOT NULL,
	"queue" text NOT NULL,
	"failure_reason" text NOT NULL,
	"attempts_made" integer NOT NULL,
	"failed_at" timestamp DEFAULT now() NOT NULL,
	"order_data" jsonb NOT NULL,
	CONSTRAINT "failed_syncs_erp_order_id_unique" UNIQUE("erp_order_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "failed_syncs" ADD CONSTRAINT "failed_syncs_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
