CREATE TABLE "subscription" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"amount_minor" integer NOT NULL,
	"category" text NOT NULL,
	"every" text NOT NULL,
	"anchor_day" integer NOT NULL,
	"next_on" text NOT NULL,
	"auto" boolean DEFAULT true NOT NULL,
	"paused" boolean DEFAULT false NOT NULL,
	"group_id" text,
	"asked_on" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscription_amount_positive" CHECK ("subscription"."amount_minor" > 0),
	CONSTRAINT "subscription_anchor_day" CHECK ("subscription"."anchor_day" between 1 and 31),
	CONSTRAINT "subscription_every" CHECK ("subscription"."every" in ('month', 'year')),
	CONSTRAINT "subscription_name_length" CHECK (char_length("subscription"."name") between 1 and 60)
);
--> statement-breakpoint
CREATE TABLE "wishlist_item" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"price_minor" integer,
	"link" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wishlist_item_price_positive" CHECK ("wishlist_item"."price_minor" > 0)
);
--> statement-breakpoint
ALTER TABLE "notification" DROP CONSTRAINT "notification_actor_not_recipient";--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "label" text;--> statement-breakpoint
ALTER TABLE "settlement" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_item" ADD CONSTRAINT "wishlist_item_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "subscription_user_idx" ON "subscription" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "wishlist_item_user_idx" ON "wishlist_item" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_actor_not_recipient" CHECK ("notification"."user_id" <> "notification"."actor_id" or "notification"."kind" in ('renewed', 'due'));--> statement-breakpoint
ALTER TABLE "settlement" ADD CONSTRAINT "settlement_note_length" CHECK (char_length("settlement"."note") <= 80);